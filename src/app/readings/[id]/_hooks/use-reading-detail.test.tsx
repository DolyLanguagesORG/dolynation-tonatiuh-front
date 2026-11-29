import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import type { ReactNode } from "react";

const mockEnqueueOperation = jest.fn();
const mockRemoveOperation = jest.fn().mockResolvedValue(true);
const mockListPendingOperations = jest.fn().mockResolvedValue([]);
const mockUpsertOfflineReadingExplanation = jest.fn().mockResolvedValue(undefined);

jest.mock("@/context", () => ({
  useAuth: () => ({
    user: { id: 1, email: "student@test.com" },
    isAuthenticated: true,
  }),
}));

jest.mock("@/lib/offline", () => {
  const actual = jest.requireActual<typeof import("@/lib/offline")>(
    "@/lib/offline",
  );
  return {
    ...actual,
    enqueueOperation: (...args: unknown[]) => mockEnqueueOperation(...args),
    removeOperation: (...args: unknown[]) => mockRemoveOperation(...args),
    listPendingOperations: (...args: unknown[]) =>
      mockListPendingOperations(...args),
    upsertOfflineReadingExplanation: (...args: unknown[]) =>
      mockUpsertOfflineReadingExplanation(...args),
  };
});

import { useReadingDetail } from "@/app/readings/[id]/_hooks/use-reading-detail";
import { LocaleProvider } from "@/i18n";
import {
  ApiClientError,
  ErrorCode,
  type ExplanationResultDto,
  iaService,
  type ReadingDto,
  readingsService,
} from "@/lib";

function Wrapper({ children }: { children: ReactNode }) {
  return <LocaleProvider initialLocale="es">{children}</LocaleProvider>;
}

const SAMPLE_READING: ReadingDto = {
  id: 21,
  userId: 1,
  title: "Principes essentiels",
  description: "Texte analytique",
  content: "L'observation attentive des procédés permet de saisir chaque étape.",
  category: "history",
  difficulty: "hard",
  language: "fr",
  wordCount: 10,
  status: "pending",
  score: null,
  feedback: null,
  userResponse: null,
  passed: null,
  createdAt: "2026-11-20T00:00:00.000Z",
  updatedAt: null,
  deletedAt: null,
};

const SAMPLE_EXPLANATION: ExplanationResultDto = {
  id: 5,
  word: "procédés",
  entryType: "word",
  language: "fr",
  difficulty: "hard",
  literalMeaning: null,
  explanation: "Méthodes employées.",
  wordBreakdown: [],
  otherWaysToSay: [],
  otherContexts: [],
  isSaved: false,
  cached: false,
  reading: SAMPLE_READING,
};

describe("useReadingDetail.requestDetailedExplanation", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest
      .spyOn(readingsService, "getById")
      .mockResolvedValue({ message: "OK", data: SAMPLE_READING });
    jest
      .spyOn(readingsService, "listExplanations")
      .mockResolvedValue({ message: "OK", data: [] });
    jest
      .spyOn(readingsService, "explain")
      .mockResolvedValue({ message: "OK", data: SAMPLE_EXPLANATION });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("uses the deep explanation endpoint instead of the open /ia/chat", async () => {
    const deepSpy = jest
      .spyOn(readingsService, "deepExplain")
      .mockResolvedValue({
        message: "Deep explanation",
        data: { text: "Explication approfondie." },
      });
    const chatSpy = jest.spyOn(iaService, "chat");

    const { result } = renderHook(() => useReadingDetail("21"), {
      wrapper: Wrapper,
    });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.selectWord(
        "procédés",
        "L'observation attentive des procédés.",
      );
    });
    await act(async () => {
      await result.current.requestDetailedExplanation();
    });

    expect(deepSpy).toHaveBeenCalledWith(21, {
      word: "procédés",
      context: "L'observation attentive des procédés.",
    });
    expect(chatSpy).not.toHaveBeenCalled();
    expect(result.current.deepExplanation).toBe("Explication approfondie.");
  });

  it("queues word lookups on connectivity failure and allows cancelling them", async () => {
    const queuedItem = {
      id: "op-word-1",
      seq: 1,
      type: "explanation" as const,
      readingId: 21,
      userId: 1,
      payload: {
        word: "attentive",
        context: "L'observation attentive des procédés.",
      },
      createdAt: "2026-11-29T00:00:00.000Z",
      attempts: 0,
    };
    jest.spyOn(readingsService, "explain").mockRejectedValueOnce(
      new ApiClientError({
        status: 0,
        code: ErrorCode.NETWORK_ERROR,
        message: "Offline",
      }),
    );
    mockEnqueueOperation.mockResolvedValueOnce(queuedItem);
    mockListPendingOperations
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([queuedItem])
      .mockResolvedValueOnce([]);

    const { result } = renderHook(() => useReadingDetail("21"), {
      wrapper: Wrapper,
    });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.selectWord(
        "attentive",
        "L'observation attentive des procédés.",
      );
    });

    expect(mockEnqueueOperation).toHaveBeenCalledWith({
      type: "explanation",
      readingId: 21,
      userId: 1,
      payload: {
        word: "attentive",
        context: "L'observation attentive des procédés.",
      },
    });
    expect(result.current.explainError).toBeNull();
    expect(result.current.isSelectedWordQueued).toBe(true);
    expect(result.current.queuedWords).toHaveLength(1);

    await act(async () => {
      await result.current.cancelQueuedWord("op-word-1");
    });

    expect(mockRemoveOperation).toHaveBeenCalledWith("op-word-1");
    expect(result.current.isSelectedWordQueued).toBe(false);
    expect(result.current.queuedWords).toHaveLength(0);
  });

  it("optimistically toggles glossary entry and enqueues sync on connectivity failure", async () => {
    jest.spyOn(readingsService, "listExplanations").mockResolvedValueOnce({
      message: "OK",
      data: [
        {
          id: 5,
          readingId: 21,
          readingTitle: SAMPLE_READING.title,
          readingAvailable: true,
          word: "procédés",
          normalizedWord: "procédés",
          entryType: "word",
          language: "fr",
          difficulty: "hard",
          context: "L'observation attentive des procédés.",
          literalMeaning: null,
          explanation: "Méthodes employées.",
          wordBreakdown: [],
          otherWaysToSay: [],
          otherContexts: [],
          isSaved: false,
          savedAt: null,
          createdAt: "2026-11-29T00:00:00.000Z",
          updatedAt: "2026-11-29T00:00:00.000Z",
        },
      ],
    });
    jest.spyOn(readingsService, "toggleGlossarySave").mockRejectedValueOnce(
      new ApiClientError({
        status: 0,
        code: ErrorCode.NETWORK_ERROR,
        message: "Offline",
      }),
    );

    const { result } = renderHook(() => useReadingDetail("21"), {
      wrapper: Wrapper,
    });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.toggleSaveEntry(result.current.consultedEntries[0]);
    });

    expect(result.current.consultedEntries[0].isSaved).toBe(true);
    expect(mockEnqueueOperation).toHaveBeenCalledWith({
      type: "glossary",
      readingId: 21,
      userId: 1,
      payload: { explanationId: 5, isSaved: true },
    });
  });
});
