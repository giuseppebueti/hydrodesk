import { Component, inject, signal } from '@angular/core';
import { NgIf } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { AuthApiService } from '../../core/auth/auth-api.service';

@Component({
  selector: 'hd-login',
  standalone: true,
  imports: [NgIf, MatButtonModule, MatCardModule],
  template: `
    <mat-card>
      <h1>Accedi</h1>
      <p>HydroDesk usa Keycloak per l'autenticazione. Le credenziali non sono piu gestite dall'applicazione.</p>
      <p class="error" *ngIf="error()">{{ error() }}</p>
      <button mat-flat-button color="primary" type="button" (click)="submit()" [disabled]="loading()">Continua con Keycloak</button>
    </mat-card>
  `,
  styles: [`
    mat-card { max-width: 360px; margin: 48px auto; padding: 24px; }
    mat-card { display: grid; gap: 12px; }
    h1 { margin-top: 0; font-size: 1.5rem; }
    p { margin: 0; }
    .error { color: #b00020; margin: 0; }
  `]
})
export class LoginComponent {
  private readonly auth = inject(AuthApiService);

  readonly loading = signal(false);
  readonly error = signal('');

  async submit(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      await this.auth.login(window.location.origin);
    } catch {
      this.error.set('Accesso a Keycloak non riuscito.');
      this.loading.set(false);
    }
  }
}
