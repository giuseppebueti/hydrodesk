import { Component, computed } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatToolbarModule } from '@angular/material/toolbar';
import { AuthApiService } from '../core/auth/auth-api.service';
import { SessionStore } from '../core/auth/session.store';
import { MainNavComponent } from './main-nav.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    NgFor,
    NgIf,
    RouterOutlet,
    RouterLink,
    MatButtonModule,
    MatMenuModule,
    MatToolbarModule,
    MainNavComponent
  ],
  template: `
    <mat-toolbar class="topbar">
      <a class="brand" routerLink="/">HydroDesk</a>
      <span class="spacer"></span>
      <button class="profile-button" type="button" [matMenuTriggerFor]="accountMenu" *ngIf="session.isAuthenticated()" aria-label="Account utente">
        <span class="avatar">{{ accountInitials() }}</span>
      </button>
      <mat-menu #accountMenu="matMenu" panelClass="account-menu-panel">
        <div class="account-card">
          <span class="avatar large">{{ accountInitials() }}</span>
          <div>
            <div class="account-name">{{ session.session()?.displayName }}</div>
            <div class="account-role">{{ accountRoleLabel() }}</div>
          </div>
        </div>
        <a mat-menu-item *ngFor="let item of accountMenuItems()" [routerLink]="item.path"><span>{{ item.label }}</span></a>
        <button mat-menu-item type="button" (click)="logout()"><span>Esci</span></button>
      </mat-menu>
      <a mat-flat-button color="primary" routerLink="/login" *ngIf="!session.isAuthenticated()">Accedi</a>
    </mat-toolbar>
    <hd-main-nav />
    <main>
      <router-outlet />
    </main>
  `,
  styles: [`
    .topbar {
      position: sticky;
      top: 0;
      z-index: 10;
      min-height: 64px;
      gap: 18px;
      background: #f8fbff;
      border-bottom: 1px solid #d4e1ef;
      box-shadow: 0 2px 8px rgba(60, 64, 67, 0.12);
    }
    .brand { flex: 0 0 auto; color: #12395b; font-weight: 800; text-decoration: none; letter-spacing: .01em; }
    .spacer { flex: 1; }
    .profile-button {
      display: inline-grid;
      place-items: center;
      width: 42px;
      height: 42px;
      flex: 0 0 auto;
      border: 0;
      border-radius: 999px;
      background: transparent;
      cursor: pointer;
      padding: 0;
    }
    .avatar {
      display: inline-grid;
      place-items: center;
      width: 36px;
      height: 36px;
      border: 0;
      border-radius: 999px;
      background: #0b57d0;
      color: #ffffff;
      font-size: .8rem;
      font-weight: 600;
      letter-spacing: .04em;
      box-shadow: 0 2px 6px rgba(60, 64, 67, .24);
    }
    .avatar.large { width: 44px; height: 44px; font-size: .92rem; }
    .account-card {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 260px;
      padding: 14px 16px 12px;
      border-bottom: 1px solid #eef1f4;
      font-family: 'Google Sans', Roboto, Arial, sans-serif;
    }
    .account-name { color: #202124; font-size: .98rem; font-weight: 600; line-height: 1.25; }
    .account-role { margin-top: 3px; color: #5f6368; font-size: .8rem; font-weight: 400; }
    main { padding: 24px; max-width: 1440px; margin: 0 auto; }
    @media (max-width: 900px) {
      .topbar { min-height: 60px; padding: 0 12px; }
      .spacer { flex: 1 1 auto; }
      main { padding: 16px; }
    }
  `]
})
export class AppShellComponent {
  constructor(
    readonly session: SessionStore,
    private readonly router: Router,
    private readonly auth: AuthApiService
  ) {}

  readonly accountMenuItems = computed(() => [
    { label: 'Modifica profilo', path: '/account', roles: [] },
    { label: 'Utenti', path: '/admin/users', roles: ['ADMINISTRATOR', 'ACCOUNTANT'] },
    { label: 'Notifiche', path: '/admin/notifications', roles: ['ADMINISTRATOR', 'DISPATCHER'] }
  ].filter((item) => item.roles.length === 0 || item.roles.some((role) => this.session.hasRole(role))));

  canUseRegistry(): boolean {
    return this.session.hasRole('ADMINISTRATOR') || this.session.hasRole('DISPATCHER') || this.session.hasRole('ACCOUNTANT');
  }

  canUseRequests(): boolean {
    return this.session.hasRole('ADMINISTRATOR') || this.session.hasRole('DISPATCHER');
  }

  canUseTechnicianArea(): boolean {
    return this.session.hasRole('TECHNICIAN');
  }

  canUseUserAdmin(): boolean {
    return this.session.hasRole('ADMINISTRATOR') || this.session.hasRole('ACCOUNTANT');
  }

  accountRoleLabel(): string {
    const roles = this.session.session()?.roles ?? [];
    if (!roles.length) {
      return 'Account';
    }
    return roles.join(', ');
  }

  accountInitials(): string {
    const session = this.session.session();
    const source = session?.displayName || 'UT';
    const parts = source.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }

  async logout(): Promise<void> {
    await this.auth.logout(`${window.location.origin}/login`);
    void this.router.navigateByUrl('/login');
  }
}
