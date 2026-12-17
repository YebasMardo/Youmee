import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { API_URL } from '../config/api.config';
import { AuthService } from './auth.service';

/** Adds the access token, and on a 401 renews it once then replays the request. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);

  if (!req.url.startsWith(API_URL)) return next(req); // never send the token to another site

  const withToken = (r: HttpRequest<unknown>) =>
    r.clone({
      withCredentials: true,
      setHeaders: auth.token ? { Authorization: `Bearer ${auth.token}` } : {},
    });

  return next(withToken(req)).pipe(
    catchError((err: HttpErrorResponse) => {
      const isAuthRoute = /\/auth\/(login|refresh)$/.test(req.url);
      if (err.status !== 401 || isAuthRoute) return throwError(() => err);
      return auth.refresh().pipe(
        switchMap(() => next(withToken(req))),
        catchError((e) => {
          auth.expire();
          return throwError(() => e);
        }),
      );
    }),
  );
};
