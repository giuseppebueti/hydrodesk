import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { SessionStore } from './session.store';

export const roleGuard: CanActivateFn = (route) => {
  const session = inject(SessionStore);
  const router = inject(Router);
  const requiredRoles = route.data['roles'] as string[] | undefined;

  if (!session.isAuthenticated()) {
    return router.parseUrl('/login');
  }

  if (requiredRoles?.length && !requiredRoles.some((role) => session.hasRole(role))) {
    return router.parseUrl('/');
  }

  return true;
};
