/**
 * La memoria del recorrido: qué tours ya se vieron y cómo se terminaron.
 *
 * Vive en `localStorage` y **no** en el backend, a propósito:
 *
 * 1. El estado del tour no es dato del usuario: no tiene nada que ver con su
 *    cuenta, su plan ni su historial. Meterlo en la base de datos obligaría a
 *    una migración (que en este proyecto es SQL escrito a mano) por algo que
 *    es de un solo dispositivo.
 * 2. El recorrido tiene que funcionar **sin red**: es justo el caso de la
 *    PWA (leer en el avión). `localStorage` está en el dispositivo.
 * 3. No lleva datos personales: solo el id del tour y un estado.
 *
 * La **versión** es lo que permite que el contenido cambie: si el recorrido
 * se reescribe (versión 2), vuelve a ofrecerse, porque el texto nuevo merece
 * otra vuelta.
 */

/** La clave en `localStorage`. El `v1` es la versión del **formato**. */
export const TOUR_STORAGE_KEY = "doly.tour.v1";

/** Cómo terminó un recorrido: entero o saltado. */
export type TourStatus = "completed" | "skipped";

export interface TourRecord {
  status: TourStatus;
  /** La versión del contenido que se vio. */
  version: number;
  /** ISO, para depurar. */
  updatedAt: string;
}

/** El estado completo: un registro por recorrido. */
export type TourState = Record<string, TourRecord>;

/**
 * El almacén: `localStorage` si existe y se puede escribir.
 *
 * En modo privado, o si el navegador lo bloquea, devuelve `null` y el tour
 * simplemente no recuerda nada: se puede hacer, pero se repetirá. Es mejor
 * que la app reviente.
 */
function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    const storage = window.localStorage;
    // Comprobación de escritura: algunos navegadores solo fallan al escribir.
    const probe = "__doly_tour_probe__";
    storage.setItem(probe, "1");
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}

/**
 * Lee el estado guardado. Un estado corrupto (a mano, de otra versión del
 * formato) se descarta en lugar de romper la app.
 */
export function readTourState(storage: Storage | null = getStorage()): TourState {
  if (!storage) return {};
  try {
    const raw = storage.getItem(TOUR_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return {};
    const state: TourState = {};
    for (const [tourId, record] of Object.entries(
      parsed as Record<string, unknown>,
    )) {
      if (
        typeof record === "object" &&
        record !== null &&
        "status" in record &&
        "version" in record &&
        ((record as TourRecord).status === "completed" ||
          (record as TourRecord).status === "skipped") &&
        typeof (record as TourRecord).version === "number"
      ) {
        state[tourId] = record as TourRecord;
      }
    }
    return state;
  } catch {
    return {};
  }
}

/** Guarda el estado completo (sobrescribe). */
export function writeTourState(
  state: TourState,
  storage: Storage | null = getStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(TOUR_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Sin espacio o sin permiso: se pierde la memoria, no la app.
  }
}

/**
 * Registra cómo terminó un recorrido.
 */
export function writeTourStatus(
  tourId: string,
  status: TourStatus,
  version: number,
  storage: Storage | null = getStorage(),
): void {
  const state = readTourState(storage);
  state[tourId] = { status, version, updatedAt: new Date().toISOString() };
  writeTourState(state, storage);
}

/**
 * El registro de un recorrido, **si** el contenido que viste es el actual.
 *
 * El contenido cambia cuando la versión **sube**: si el guion se reescribe
 * (versión 2 tras la 1), el recorrido vuelve a ofrecerse, porque el texto
 * nuevo merece otra vuelta. Si la versión baja (un uso atrás), lo que la
 * persona ya vio sigue siendo lo que hay, así que no se le ofrece otra vez.
 */
export function getTourRecord(
  tourId: string,
  version: number,
  storage: Storage | null = getStorage(),
): TourRecord | null {
  const record = readTourState(storage)[tourId];
  if (!record) return null;
  if (record.version < version) return null;
  return record;
}

/**
 * ¿Ya se ofreció este recorrido (y no cambió desde entonces)?
 *
 * "Saltado" también cuenta: si alguien lo salta, no se le vuelve a imponer.
 */
export function hasSeenTour(
  tourId: string,
  version: number,
  storage: Storage | null = getStorage(),
): boolean {
  return getTourRecord(tourId, version, storage) !== null;
}
