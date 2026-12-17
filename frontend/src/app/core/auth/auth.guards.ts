import { inject } from '@angular/core';
import { CanActivateFn, CanMatchFn, Router } from '@angular/router';
import { Permission } from './auth.models';
import { ACCOUNT_HOME, ADMIN_HOME, ADMIN_LOGIN, CUSTOMER_LOGIN } from './auth.paths';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (_route, state) =>
  inject(AuthService).isLoggedIn() ||
  inject(Router).createUrlTree([ADMIN_LOGIN], { queryParams: { returnUrl: state.url } });

export const adminGuard: CanActivateFn = () =>
  inject(AuthService).isAdmin() || inject(Router).createUrlTree([ADMIN_LOGIN]);

/** Login page is pointless once signed in. */
export const guestGuard: CanActivateFn = () =>
  !inject(AuthService).isAdmin() || inject(Router).createUrlTree([ADMIN_HOME]);

export const permissionGuard =
  (permission: Permission): CanActivateFn =>
  () =>
    inject(AuthService).can(permission) || inject(Router).createUrlTree([ADMIN_HOME]);

/** Customer area: any signed-in user. */
export const accountGuard: CanActivateFn = (_route, state) =>
  inject(AuthService).isLoggedIn() ||
  inject(Router).createUrlTree([CUSTOMER_LOGIN], { queryParams: { returnUrl: state.url } });

/** Public login / register pages are pointless once signed in. */
export const visitorGuard: CanActivateFn = () =>
  !inject(AuthService).isLoggedIn() || inject(Router).createUrlTree([ACCOUNT_HOME]);

const AUTH_PAGES = ['login', 'register'];

/**
 * Route matcher for the standalone login / register screen. The route that mounts it has an
 * empty path, so without this it would also swallow "/" and show a blank page instead of home.
 */
export const authPagesOnly: CanMatchFn = (_route, segments) =>
  segments.length === 1 && AUTH_PAGES.includes(segments[0].path);
