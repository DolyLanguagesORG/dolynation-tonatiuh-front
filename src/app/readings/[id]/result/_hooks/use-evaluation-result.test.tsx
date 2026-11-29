import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import type { ReactNode } from "react";

const mockGetOfflineReading = jest.fn(
  async (...args: unknown[]): Promise<unknown> => {
    void args;
    return null;
  },
);
const mockUpdateOfflineReadingData = jest.fn(async (...args: unknown[]) => {
  void args;
  return true;
});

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
    getOfflineReading: (...args: unknown[]) => mockGetOfflineReading(...args),
    updateOfflineReadingData: (...args: unknown[]) =>
      mockUpdateOfflineReadingData(...args),
  };
});

import { useEvaluationResult } from "@/app/readings/[id]/result/_hooks/use-evaluation-result";
import { LocaleProvider } from "@/i18n";
import { ApiClientError, ErrorCode, type ReadingDto, readingsService } from "@/lib";

function Wrapper({ children }: { children: ReactNode }) {
  return <LocaleProvider initialLocale="es">{children}</LocaleProvider>;
}

const COMPLETED_READING: ReadingDto = {
  id: 88,
  userId: 1,
  title: "Solar Microgrids in Coastal Towns",
  description: "Energy resilience analysis.",
  content: "Coastal towns deploy distributed solar microgrids to withstand storms and stabilize clean power.",
  category: "science",
  difficulty: "medium",
  language: "en",
  wordCount: 14,
  status: "completed",
  score: 91,
  feedback: "Clear explanation highlighting resilience.",
  userResponse: "Coastal towns use solar microgrids for resilience.",
  passed: true,
  createdAt: "2026-11-20T00:00:00.000Z",
  updatedAt: "2026-11-21T00:00:00.000Z",
  deletedAt: null,
};

describe("useEvaluationResult offline support", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("loads completed reading result from IndexedDB when offline without showing an error", async () => {
    jest.spyOn(readingsService, "getById").mockRejectedValueOnce(
      new ApiClientError({
        status: 0,
        code: ErrorCode.NETWORK_ERROR,
        message: "Offline",
      }),
    );
    mockGetOfflineReading.mockResolvedValueOnce({
      id: 88,
      userId: 1,
      reading: COMPLETED_READING,
      explanations: [],
      savedAt: "2026-11-21T00:00:00.000Z",
    });

    const { result } = renderHook(() => useEvaluationResult("88"), {
      wrapper: Wrapper,
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(mockGetOfflineReading).toHaveBeenCalledWith(88, 1);
    expect(result.current.errorMessage).toBeNull();
    expect(result.current.isOffline).toBe(true);
    expect(result.current.isEvaluated).toBe(true);
    expect(result.current.score).toBe(91);
    expect(result.current.reading?.feedback).toBe(
      "Clear explanation highlighting resilience.",
    );
  });

  it("refreshes the offline cached reading when loading a completed result online", async () => {
    jest.spyOn(readingsService, "getById").mockResolvedValueOnce({
      message: "OK",
      data: COMPLETED_READING,
    });

    const { result } = renderHook(() => useEvaluationResult("88"), {
      wrapper: Wrapper,
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.isOffline).toBe(false);
    expect(mockUpdateOfflineReadingData).toHaveBeenCalledWith({
      reading: COMPLETED_READING,
      userId: 1,
    });
  });
});
