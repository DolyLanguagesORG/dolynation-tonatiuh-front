/**
 * El sincronizador: vacia la cola de operaciones pendientes cuando vuelve
 * la red.
 *
 * Reglas:
 *
 *   - **En orden**: si una operacion falla, se para la cola. Encolar "responder"
 *     y "guardar en el glosario" y subirlos en desorden seria raro.
 *   - **Con la clave de idempotencia**: cada operacion lleva su `id`, que
 *     viaja al servidor como cabecera `idempotency-key`.
 *   - **Sin prisa**: si no hay red, no se intenta nada.
 */

import { notifyOfflineStoreChanged } from "@/lib/offline/mappers";
import {
  listPendingOperations,
  markOperationAttempt,
  removeOperation,
} from "@/lib/offline/store";
import type { OutboxItem } from "@/lib/offline/types";

/** El resultado de un intento de sincronizacion. */
export interface SyncResult<T = unknown> {
  /** Cuantas operaciones se subieron. */
  synced: number;
  /** Cuantas se quedaron pendientes. */
  pending: number;
  /** Resultados devueltos por el servidor para cada operacion subida. */
  outcomes: Array<{ item: OutboxItem; result: T }>;
  /** El primer error (si lo hubo). */
  error?: string;
}

/** Como se envia cada tipo de operacion. */
type Sender<T = unknown> = (item: OutboxItem) => Promise<T>;

/**
 * Vacia la cola.
 *
 * `send` es la funcion que hace la peticion (la inyecta quien llama, para
 * que esta capa no dependa de la API ni de como se autentica).
 */
export async function syncPendingOperations<T = unknown>(params: {
  send: Sender<T>;
  userId?: number | string;
}): Promise<SyncResult<T>> {
  const pendientes = await listPendingOperations(params.userId);
  if (pendientes.length === 0) {
    return { synced: 0, pending: 0, outcomes: [] };
  }

  let synced = 0;
  const outcomes: Array<{ item: OutboxItem; result: T }> = [];
  let firstError: string | undefined;

  for (const item of pendientes) {
    try {
      const result = await params.send(item);
      await removeOperation(item.id);
      outcomes.push({ item, result });
      synced += 1;
    } catch (error) {
      const mensaje = error instanceof Error ? error.message : String(error);
      await markOperationAttempt(item, mensaje);
      firstError ??= mensaje;
      // Se para la cola: el orden importa.
      break;
    }
  }

  if (synced > 0) {
    notifyOfflineStoreChanged();
  }

  const restantes = (await listPendingOperations(params.userId)).length;
  return { synced, pending: restantes, outcomes, error: firstError };
}
