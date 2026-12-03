import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { Role } from './models';

// Protège une route : connexion obligatoire et rôle autorisé
export function roleGuard(roles: Role[]): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);

    if (!auth.estConnecte()) {
      return router.createUrlTree(['/login']);
    }
    const role = auth.role();
    return role !== null && roles.includes(role)
      ? true
      : router.createUrlTree([auth.pageAccueil(role)]);
  };
}