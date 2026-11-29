import { readingsService } from "@/lib";
import type { OutboxItem, SyncedOperationOutcome } from "@/lib/offline/types";

/**
 * Envia una operacion de la cola al backend y devuelve la respuesta para
 * actualizar el almacenamiento local y notificar al usuario.
 *
 * El `id` de la operacion viaja como **clave de idempotencia** (`idempotency-key`).
 */
export async function sendOfflineOperation(
  item: OutboxItem,
): Promise<SyncedOperationOutcome> {
  const idempotencyKey = { headers: { "idempotency-key": item.id } };

  switch (item.type) {
    case "evaluate": {
      const response = await readingsService.evaluate(
        item.readingId,
        { userResponse: String(item.payload.userResponse ?? "") },
        idempotencyKey,
      );
      return {
        item,
        type: "evaluate",
        evaluation: response.data ?? null,
      };
    }
    case "explanation": {
      const response = await readingsService.explain(
        item.readingId,
        {
          word: String(item.payload.word ?? ""),
          context: item.payload.context
            ? String(item.payload.context)
            : undefined,
        },
        idempotencyKey,
      );
      return {
        item,
        type: "explanation",
        explanation: response.data ?? null,
      };
    }
    case "glossary": {
      const response = await readingsService.toggleGlossarySave(
        Number(item.payload.explanationId ?? 0),
        { isSaved: Boolean(item.payload.isSaved) },
        idempotencyKey,
      );
      return {
        item,
        type: "glossary",
        entry: response.data ?? null,
      };
    }
    default: {
      throw new Error(`Operacion offline de tipo desconocido: ${item.type}`);
    }
  }
}
