import type { GlossaryEntryDto, ReadingDto } from "@/lib/api-contracts";
import {
  STORE_GLOSSARY,
  STORE_OUTBOX,
  STORE_READINGS,
  clearStore,
  closeDatabase,
  get,
  getAll,
  put,
  remove,
} from "@/lib/offline/db";
import {
  normalizeLookupWord,
  notifyOfflineStoreChanged,
} from "@/lib/offline/mappers";
import type {
  OfflineGlossaryEntry,
  OfflineReading,
  OutboxItem,
  OutboxOperationType,
} from "@/lib/offline/types";

const GLOSSARY_OPTIN_PREFIX = "doly.offline_glossary_enabled.";

/**
 * La capa de datos local: **guardar** lo que la persona estudia y **encolar** lo
 * que hace sin conexion.
 *
 * El reparto es deliberado:
 *
 *   - Lo que se **lee** (lecturas y su resultado) vive en `readings`.
 *   - El **glosario** personal descargado vive en `glossary`.
 *   - Lo que se **hace** (responder, consultar una palabra, guardar favorito)
 *     se encola en `outbox` y se sube cuando vuelve la red.
 *
 * Los datos **no** van a la caché HTTP: ahí se cachearían las respuestas
 * del servidor de otra persona. Aquí son de cada quien.
 */

function glossaryOptInKey(userId: number | string): string {
  return `${GLOSSARY_OPTIN_PREFIX}${String(userId)}`;
}

/** Indica si el usuario eligio conservar copia offline de su glosario en este dispositivo. */
export function isOfflineGlossaryEnabled(userId: number | string): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(glossaryOptInKey(userId)) === "1";
  } catch {
    return false;
  }
}

/** Marca o limpia la preferencia de copia local del glosario para el usuario. */
export function setOfflineGlossaryEnabled(
  userId: number | string,
  enabled: boolean,
): void {
  if (typeof window === "undefined") return;
  try {
    if (enabled) {
      window.localStorage.setItem(glossaryOptInKey(userId), "1");
    } else {
      window.localStorage.removeItem(glossaryOptInKey(userId));
    }
  } catch {
    // Sin impacto si localStorage no esta disponible.
  }
}

/** Guarda una lectura en el dispositivo (para poder leerla sin red). */
export async function saveOfflineReading(params: {
  reading: ReadingDto;
  explanations?: OfflineReading["explanations"];
  userId: number | string;
}): Promise<boolean> {
  const registro: OfflineReading = {
    id: params.reading.id,
    userId: params.userId,
    reading: params.reading,
    explanations: params.explanations ?? [],
    savedAt: new Date().toISOString(),
  };
  const ok = await put(STORE_READINGS, registro);
  if (ok) {
    notifyOfflineStoreChanged();
  }
  return ok;
}

/** Actualiza los datos/resultado de una lectura preservando sus explicaciones en caché. */
export async function updateOfflineReadingData(params: {
  reading: ReadingDto;
  userId: number | string;
}): Promise<boolean> {
  const existing = await get<OfflineReading>(STORE_READINGS, params.reading.id);
  const existingOwned =
    existing && String(existing.userId) === String(params.userId)
      ? existing
      : null;
  const registro: OfflineReading = {
    id: params.reading.id,
    userId: params.userId,
    reading: params.reading,
    explanations: existingOwned?.explanations ?? [],
    savedAt: new Date().toISOString(),
  };
  const ok = await put(STORE_READINGS, registro);
  if (ok) {
    notifyOfflineStoreChanged();
  }
  return ok;
}

/** Incorpora o actualiza una entrada de glosario dentro de la lectura y la copia local de glosario. */
export async function upsertOfflineReadingExplanation(params: {
  readingId: number;
  userId: number | string;
  entry: GlossaryEntryDto;
}): Promise<void> {
  let changed = false;

  const existingReading = await getOfflineReading(params.readingId, params.userId);
  if (existingReading) {
    const normalized = normalizeLookupWord(params.entry.word);
    const filtered = existingReading.explanations.filter(
      (item) =>
        item.id !== params.entry.id &&
        normalizeLookupWord(item.word) !== normalized,
    );
    const updatedReading: OfflineReading = {
      ...existingReading,
      explanations: [params.entry, ...filtered],
      savedAt: new Date().toISOString(),
    };
    if (await put(STORE_READINGS, updatedReading)) {
      changed = true;
    }
  }

  const existingGlossary = await get<OfflineGlossaryEntry>(
    STORE_GLOSSARY,
    params.entry.id,
  );
  const existingOwned =
    existingGlossary &&
    String(existingGlossary.userId) === String(params.userId);
  const shouldUpdateGlossaryStore =
    existingOwned ||
    isOfflineGlossaryEnabled(params.userId) ||
    (await listOfflineGlossary(params.userId)).length > 0;
  if (shouldUpdateGlossaryStore) {
    const ok = await put<OfflineGlossaryEntry>(STORE_GLOSSARY, {
      id: params.entry.id,
      userId: params.userId,
      entry: params.entry,
      savedAt: new Date().toISOString(),
    });
    if (ok) {
      changed = true;
    }
  }

  if (changed) {
    notifyOfflineStoreChanged();
  }
}

/** Lee una lectura guardada. `null` si no esta o no es de ese usuario. */
export async function getOfflineReading(
  readingId: number,
  userId: number | string,
): Promise<OfflineReading | null> {
  const registro = await get<OfflineReading>(STORE_READINGS, readingId);
  if (!registro) return null;
  // El filtro por usuario es lo que impide que una persona vea lo que otra
  // dejo en el mismo dispositivo.
  if (String(registro.userId) !== String(userId)) return null;
  return registro;
}

/** Todas las lecturas guardadas de una persona. */
export async function listOfflineReadings(
  userId: number | string,
): Promise<OfflineReading[]> {
  const todas = await getAll<OfflineReading>(STORE_READINGS);
  return todas.filter((r) => String(r.userId) === String(userId));
}

/** Elimina una lectura del almacenamiento local sin borrar la del servidor. */
export async function removeOfflineReading(
  readingId: number,
  userId: number | string,
): Promise<boolean> {
  const existing = await getOfflineReading(readingId, userId);
  if (!existing) {
    return false;
  }
  const ok = await remove(STORE_READINGS, readingId);
  if (ok) {
    notifyOfflineStoreChanged();
  }
  return ok;
}

/** Guarda la copia offline del glosario personal para estudiarlo sin conexion. */
export async function saveOfflineGlossary(params: {
  entries: GlossaryEntryDto[];
  userId: number | string;
  replace?: boolean;
}): Promise<boolean> {
  const now = new Date().toISOString();
  const nextIds = new Set(params.entries.map((entry) => entry.id));

  if (params.replace) {
    const existing = await getAll<OfflineGlossaryEntry>(STORE_GLOSSARY);
    for (const item of existing) {
      if (
        String(item.userId) === String(params.userId) &&
        !nextIds.has(item.id)
      ) {
        await remove(STORE_GLOSSARY, item.id);
      }
    }
    setOfflineGlossaryEnabled(params.userId, true);
  }

  let allOk = true;
  for (const entry of params.entries) {
    const ok = await put<OfflineGlossaryEntry>(STORE_GLOSSARY, {
      id: entry.id,
      userId: params.userId,
      entry,
      savedAt: now,
    });
    if (!ok) {
      allOk = false;
    }
  }

  notifyOfflineStoreChanged();
  return allOk;
}

/** Lista las entradas del glosario guardadas localmente para esa persona. */
export async function listOfflineGlossary(
  userId: number | string,
): Promise<GlossaryEntryDto[]> {
  const all = await getAll<OfflineGlossaryEntry>(STORE_GLOSSARY);
  return all
    .filter((item) => String(item.userId) === String(userId))
    .map((item) => item.entry)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
}

/** Elimina la copia offline del glosario personal en este dispositivo. */
export async function clearOfflineGlossary(
  userId: number | string,
): Promise<void> {
  const all = await getAll<OfflineGlossaryEntry>(STORE_GLOSSARY);
  for (const item of all) {
    if (String(item.userId) === String(userId)) {
      await remove(STORE_GLOSSARY, item.id);
    }
  }
  setOfflineGlossaryEnabled(userId, false);
  notifyOfflineStoreChanged();
}

/**
 * Encola una operacion para subirla cuando vuelva la red (deduplicando
 * reintentos de la misma accion sin perder el `seq` ni su `id` idempotente).
 */
export async function enqueueOperation(params: {
  type: OutboxOperationType;
  readingId: number;
  userId: number | string;
  payload: Record<string, unknown>;
  /** El id de la operacion (para poder reencolar la misma). */
  id?: string;
}): Promise<OutboxItem> {
  const existentes = await getAll<OutboxItem>(STORE_OUTBOX);
  const propias = existentes.filter(
    (item) => String(item.userId) === String(params.userId),
  );

  let duplicate: OutboxItem | undefined;
  if (params.type === "evaluate") {
    duplicate = propias.find(
      (item) =>
        item.type === "evaluate" && item.readingId === params.readingId,
    );
  } else if (params.type === "explanation") {
    const requestedWord = normalizeLookupWord(String(params.payload.word ?? ""));
    duplicate = propias.find(
      (item) =>
        item.type === "explanation" &&
        item.readingId === params.readingId &&
        normalizeLookupWord(String(item.payload.word ?? "")) === requestedWord,
    );
    if (duplicate) {
      return duplicate;
    }
  } else if (params.type === "glossary") {
    const requestedExplanationId = Number(params.payload.explanationId ?? 0);
    duplicate = propias.find(
      (item) =>
        item.type === "glossary" &&
        Number(item.payload.explanationId ?? 0) === requestedExplanationId,
    );
  }

  if (duplicate) {
    const updated: OutboxItem = {
      ...duplicate,
      payload: params.payload,
      createdAt: new Date().toISOString(),
    };
    await put(STORE_OUTBOX, updated);
    notifyOfflineStoreChanged();
    return updated;
  }

  // El numero de orden sale del ultimo de la cola: dos operaciones
  // encoladas en el mismo milisegundo tienen que quedar en orden
  // (primero la respuesta, despues el glosario).
  const seq =
    existentes.reduce((max, i) => Math.max(max, i.seq ?? 0), 0) + 1;

  const item: OutboxItem = {
    id: params.id ?? createOperationId(),
    seq,
    type: params.type,
    readingId: params.readingId,
    userId: params.userId,
    payload: params.payload,
    createdAt: new Date().toISOString(),
    attempts: 0,
  };
  await put(STORE_OUTBOX, item);
  notifyOfflineStoreChanged();
  return item;
}

/** Las operaciones pendientes, **en orden** (las primeras son las viejas). */
export async function listPendingOperations(
  userId?: number | string,
): Promise<OutboxItem[]> {
  const todas = await getAll<OutboxItem>(STORE_OUTBOX);
  const propias =
    userId === undefined
      ? todas
      : todas.filter((i) => String(i.userId) === String(userId));
  return propias.sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0));
}

/** Marca un intento fallido (con su error). */
export async function markOperationAttempt(
  item: OutboxItem,
  error: string,
): Promise<OutboxItem> {
  const actualizado: OutboxItem = {
    ...item,
    attempts: item.attempts + 1,
    lastError: error,
  };
  await put(STORE_OUTBOX, actualizado);
  return actualizado;
}

/** Saca una operacion de la cola (ya se subio, o ya no vale). */
export async function removeOperation(id: string): Promise<boolean> {
  const ok = await remove(STORE_OUTBOX, id);
  if (ok) {
    notifyOfflineStoreChanged();
  }
  return ok;
}

/**
 * Borra **todo** lo local de una persona.
 *
 * Se llama al **cerrar sesion**: en un dispositivo compartido, lo que deja
 * una persona no puede quedar para la siguiente.
 */
export async function clearOfflineData(
  userId: number | string,
): Promise<void> {
  const lecturas = await getAll<OfflineReading>(STORE_READINGS);
  for (const lectura of lecturas) {
    if (String(lectura.userId) === String(userId)) {
      await remove(STORE_READINGS, lectura.id);
    }
  }
  const glosario = await getAll<OfflineGlossaryEntry>(STORE_GLOSSARY);
  for (const entry of glosario) {
    if (String(entry.userId) === String(userId)) {
      await remove(STORE_GLOSSARY, entry.id);
    }
  }
  const operaciones = await getAll<OutboxItem>(STORE_OUTBOX);
  for (const operacion of operaciones) {
    if (String(operacion.userId) === String(userId)) {
      await remove(STORE_OUTBOX, operacion.id);
    }
  }
  setOfflineGlossaryEnabled(userId, false);
  notifyOfflineStoreChanged();
}

/** Borra la base entera (cambio de usuario, o "olvidar todo"). */
export async function clearAllOfflineData(): Promise<void> {
  await clearStore(STORE_READINGS);
  await clearStore(STORE_GLOSSARY);
  await clearStore(STORE_OUTBOX);
  await closeDatabase();
  notifyOfflineStoreChanged();
}

/**
 * Un identificador de operacion.
 *
 * Sirve de clave de idempotencia: el mismo `id` llega al servidor dos veces
 * si el envio se reintenta, y el servidor lo detecta.
 */
export function createOperationId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  // Respaldo para navegadores sin `randomUUID`.
  return `op-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
