import { Observable, defaultIfEmpty, lastValueFrom, map } from 'rxjs';

/**
 * Resolves to true when the request succeeded, false when it failed
 * (the error interceptor already toasted it and ended the stream empty).
 */
export function succeeded(request$: Observable<unknown>): Promise<boolean> {
  return lastValueFrom(
    request$.pipe(
      map(() => true),
      defaultIfEmpty(false),
    ),
  );
}
