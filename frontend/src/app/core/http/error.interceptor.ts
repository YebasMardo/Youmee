import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { EMPTY, catchError, throwError } from 'rxjs';
import { ToastService } from '../notifications/toast.service';
import { apiErrorMessage } from './api-error';

/** The refresh call fails silently when there is simply no session yet. */
const SILENT = /\/auth\/refresh$/;

/**
 * Outermost interceptor: any API failure becomes a toast and the stream ends
 * empty, so pages and stores need no error handling of their own.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);
  return next(req).pipe(
    catchError((err: unknown) => {
      if (!(err instanceof HttpErrorResponse) || SILENT.test(req.url)) return throwError(() => err);
      toast.error(apiErrorMessage(err));
      return EMPTY;
    }),
  );
};
