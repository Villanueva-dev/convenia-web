import { HttpErrorResponse } from '@angular/common/http';

/**
 * Extracts a human-readable message from a backend error response.
 *
 * <p>The backend follows RFC 7807 ProblemDetail:</p>
 * <pre>
 * { "detail": "...", "title": "...", "errors": { "fieldName": "msg" } }
 * </pre>
 *
 * <p>Priority:</p>
 * <ol>
 *   <li>Bean-Validation {@code errors} map (per-field errors) — joined as
 *       {@code "field: message · field: message"}.</li>
 *   <li>{@code detail} — the one-liner explanation.</li>
 *   <li>Legacy {@code message}.</li>
 *   <li>Fallback provided by the caller.</li>
 * </ol>
 *
 * @param err       The HttpErrorResponse thrown by the HttpClient.
 * @param fallback  Message to show when nothing else is available.
 */
export function extractErrorMessage(
  err: HttpErrorResponse | unknown,
  fallback = 'Ocurrió un error inesperado',
): string {
  const body: any = (err as HttpErrorResponse)?.error;
  if (!body) return fallback;

  if (body.errors && typeof body.errors === 'object') {
    const fields = Object.entries(body.errors as Record<string, string>)
      .map(([field, msg]) => `${field}: ${msg}`)
      .join(' · ');
    if (fields) return fields;
  }
  return body.detail ?? body.message ?? fallback;
}
