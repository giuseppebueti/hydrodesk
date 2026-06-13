import { EnvironmentProviders, inject, makeEnvironmentProviders } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn, provideHttpClient, withInterceptors } from '@angular/common/http';
import { from, switchMap } from 'rxjs';
import { AuthApiService } from '../auth/auth-api.service';
import { SessionStore } from '../auth/session.store';
import { catchError, throwError } from 'rxjs';

const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthApiService);
  const store = inject(SessionStore);
  return from(auth.getAccessToken()).pipe(
    switchMap((token) => next(token ? request.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    }) : request)),
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 || error.status === 403) {
        store.clear();
      }
      return throwError(() => error);
    })
  );
};

export function provideCoreHttp(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideHttpClient(withInterceptors([authInterceptor]))
  ]);
}
