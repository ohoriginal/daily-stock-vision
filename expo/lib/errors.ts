import { ApiError } from "@/lib/api.gen";
import { BackendUnavailableError } from "@/lib/lovable-api";

/** A sentence for the person: the backend's own explanation for a refused action, otherwise `fallback`. */
export function apiMessage(error: unknown, fallback: string): string {
  if (error instanceof BackendUnavailableError) return "Os dados da conta não estão disponíveis nesta prévia.";
  if (error instanceof ApiError && [404, 409, 422].includes(error.status)) {
    const body = error.body;
    if (body && typeof body === "object" && "error" in body && typeof body.error === "string") return body.error;
  }
  return fallback;
}
