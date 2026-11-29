/**
 * La capa de datos local (la parte "offline-first" de la app).
 *
 * Lo que se **lee** se guarda en `readings` y `glossary`; lo que se **hace**
 * sin conexion se encola en `outbox` y se sube cuando vuelve la red.
 *
 * Nada de esto va a la caché HTTP: ahí se cachearían las respuestas del
 * servidor de otra persona.
 */

export {
  DB_NAME,
  DB_VERSION,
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
export {
  OFFLINE_CHANGED_EVENT,
  OFFLINE_SYNCED_EVENT,
  type OfflineSyncedEventDetail,
  explanationResultToGlossaryEntry,
  isOfflineConnectivityFailure,
  normalizeLookupWord,
  notifyOfflineStoreChanged,
  notifyOfflineSynced,
  warmOfflineWorkerPages,
} from "@/lib/offline/mappers";
export { sendOfflineOperation } from "@/lib/offline/send-operation";
export {
  clearAllOfflineData,
  clearOfflineData,
  clearOfflineGlossary,
  createOperationId,
  enqueueOperation,
  getOfflineReading,
  isOfflineGlossaryEnabled,
  listOfflineGlossary,
  listOfflineReadings,
  listPendingOperations,
  markOperationAttempt,
  removeOfflineReading,
  removeOperation,
  saveOfflineGlossary,
  saveOfflineReading,
  setOfflineGlossaryEnabled,
  updateOfflineReadingData,
  upsertOfflineReadingExplanation,
} from "@/lib/offline/store";
export { syncPendingOperations, type SyncResult } from "@/lib/offline/sync";
export type {
  OfflineGlossaryEntry,
  OfflineReading,
  OutboxItem,
  OutboxOperationType,
  SyncedOperationOutcome,
} from "@/lib/offline/types";
export { useOnlineStatus } from "@/lib/offline/use-online-status";
