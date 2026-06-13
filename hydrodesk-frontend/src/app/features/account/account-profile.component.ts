import { NgIf } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { SessionStore } from '../../core/auth/session.store';
import { UserApiService } from '../admin/user-api.service';

@Component({
  selector: 'hd-account-profile',
  standalone: true,
  imports: [NgIf, ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule],
  template: `
    <section class="page">
      <header><h1>Il mio account</h1></header>
      <mat-card>
        <form [formGroup]="form" (ngSubmit)="save()" class="form">
          <mat-form-field appearance="outline">
            <mat-label>Nome visualizzato</mat-label>
            <input matInput formControlName="displayName">
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Email</mat-label>
            <input matInput type="email" formControlName="email">
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Telefono</mat-label>
            <input matInput formControlName="phone">
          </mat-form-field>
          <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || saving()">Salva modifiche</button>
        </form>
        <p class="success" *ngIf="saved()">Profilo aggiornato.</p>
        <p class="error" *ngIf="error()">{{ error() }}</p>
      </mat-card>
    </section>
  `,
  styles: [`
    .page { display: grid; gap: 16px; }
    h1 { margin: 0; }
    .form { display: grid; gap: 12px; max-width: 520px; }
    .success { color: #1f7a47; }
    .error { color: #b00020; }
  `]
})
export class AccountProfileComponent implements OnInit {
  private readonly api = inject(UserApiService);
  private readonly fb = inject(FormBuilder);
  private readonly session = inject(SessionStore);

  readonly saving = signal(false);
  readonly saved = signal(false);
  readonly error = signal('');
  readonly form = this.fb.group({
    displayName: this.fb.nonNullable.control('', Validators.required),
    email: this.fb.nonNullable.control('', [Validators.required, Validators.email]),
    phone: this.fb.control<string | null>('')
  });

  ngOnInit(): void {
    this.api.me().subscribe({
      next: (user) => this.form.patchValue({ displayName: user.displayName, email: user.email, phone: user.phone }),
      error: () => this.error.set('Profilo non disponibile.')
    });
  }

  save(): void {
    if (this.form.invalid) {
      return;
    }
    const raw = this.form.getRawValue();
    this.saving.set(true);
    this.saved.set(false);
    this.error.set('');
    this.api.updateMe({
      displayName: raw.displayName.trim(),
      email: raw.email.trim(),
      phone: raw.phone?.trim() || null
    }).subscribe({
      next: (user) => {
        this.session.updateDisplayName(user.displayName);
        this.saved.set(true);
        this.saving.set(false);
      },
      error: () => {
        this.error.set('Aggiornamento profilo non riuscito. Verifica email e riprova.');
        this.saving.set(false);
      }
    });
  }
}
