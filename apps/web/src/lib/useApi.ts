import { useEffect, useState } from "react";

type Result<T> =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; data: T };

export function useApi<T>(url: string | null, attempt: number): Result<T> {
  const [settled, setSettled] = useState<{
    url: string;
    attempt: number;
    result: Result<T>;
  }>();

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();

    async function load(endpoint: string) {
      let result: Result<T>;
      try {
        const response = await fetch(endpoint, { signal: controller.signal });
        if (!response.ok) {
          const body = await response.json().catch(() => null);
          throw new Error(
            response.status === 400 && typeof body?.message === "string"
              ? body.message
              : "Unable to load service data. Try again.",
          );
        }
        result = { status: "success", data: (await response.json()) as T };
      } catch (error) {
        result = {
          status: "error",
          message:
            error instanceof Error && error.name === "Error"
              ? error.message
              : "Unable to load service data. Try again.",
        };
      }
      if (!controller.signal.aborted)
        setSettled({ url: endpoint, attempt, result });
    }

    void load(url);
    return () => controller.abort();
  }, [url, attempt]);

  return settled && url === settled.url && attempt === settled.attempt
    ? settled.result
    : { status: "loading" };
}
