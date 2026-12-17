import { HttpErrorResponse } from '@angular/common/http';

interface ApiErrorBody {
  message?: string | string[];
  errors?: { path: string; message: string }[]; // zod validation failures
}

/** Turns any API error into one human-readable sentence. */
export function apiErrorMessage(err: HttpErrorResponse): string {
  if (err.status === 0) return 'Serveur injoignable.';
  if (err.status === 401) return 'Session expirée ou identifiants invalides.';
  const body = err.error as ApiErrorBody | null;
  if (body?.errors?.length)
    return body.errors.map((e) => (e.path ? `${e.path} : ${e.message}` : e.message)).join(' · ');
  if (Array.isArray(body?.message)) return body.message.join(' · ');
  return body?.message ?? 'Une erreur est survenue.';
}
