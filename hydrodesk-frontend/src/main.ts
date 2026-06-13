import { bootstrapApplication } from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { provideNativeDateAdapter } from '@angular/material/core';
import { inject, isDevMode, provideAppInitializer } from '@angular/core';
import { provideServiceWorker } from '@angular/service-worker';
import { AppShellComponent } from './app/layout/app-shell.component';
import { routes } from './app/app.routes';
import { AuthApiService } from './app/core/auth/auth-api.service';
import { provideCoreHttp } from './app/core/http/core-http.providers';

bootstrapApplication(AppShellComponent, {
  providers: [
    provideRouter(routes),
    provideAnimations(),
    provideNativeDateAdapter(),
    provideCoreHttp(),
    provideAppInitializer(() => inject(AuthApiService).initialize()),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000'
    })
  ]
}).catch((error) => console.error(error));
