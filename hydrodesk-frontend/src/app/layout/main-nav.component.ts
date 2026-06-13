import { NgIf } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { SessionStore } from '../core/auth/session.store';

@Component({
  selector: 'hd-main-nav',
  standalone: true,
  imports: [NgIf, RouterLink, RouterLinkActive],
  template: `
    <nav class="nav-shell" *ngIf="session.isAuthenticated()" aria-label="Navigazione principale">
      <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Cruscotto</a>
      <a routerLink="/customers" routerLinkActive="active" *ngIf="canUseRegistry()">Clienti</a>
      <a routerLink="/jobs/latest" routerLinkActive="active" *ngIf="canUseRegistry()">Ultimi lavori</a>
      <a routerLink="/requests" routerLinkActive="active" *ngIf="canUseRequests()">Richieste</a>
      <a routerLink="/calendar" routerLinkActive="active" *ngIf="canUseRequests()">Dispatch</a>
      <a routerLink="/admin/notifications" routerLinkActive="active" *ngIf="canUseRequests()">Notifiche</a>
      <a routerLink="/inventory" routerLinkActive="active" *ngIf="canUseRequests()">Magazzino</a>
      <a routerLink="/reports" routerLinkActive="active" *ngIf="canUseRegistry()">Report</a>
      <a routerLink="/technician/my-jobs" routerLinkActive="active" *ngIf="canUseTechnicianArea()">I miei lavori</a>
    </nav>
  `,
  styles: [`
    :host {
      display: flex;
      justify-content: center;
      padding: 10px 16px 12px;
      background: #f8fbff;
      border-bottom: 1px solid #c6d6e8;
      box-shadow: 0 8px 18px rgba(19, 48, 82, 0.08);
    }

    .nav-shell {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 6px;
      max-width: 1120px;
      overflow-x: auto;
      padding: 6px;
      border: 1px solid #d4e1ef;
      border-radius: 999px;
      background: #ffffff;
      box-shadow: 0 2px 8px rgba(60, 64, 67, 0.12);
      scrollbar-width: thin;
    }

    a {
      flex: 0 0 auto;
      padding: 10px 16px;
      border-radius: 999px;
      color: #3c4043;
      font-size: .92rem;
      font-weight: 500;
      line-height: 1;
      text-decoration: none;
      transition: background .16s ease, color .16s ease, box-shadow .16s ease;
    }

    a:hover {
      background: #f1f3f4;
    }

    a.active {
      background: #d3e3fd;
      color: #0b57d0;
      box-shadow: inset 0 0 0 1px #aecbfa;
    }

    @media (max-width: 760px) {
      :host { justify-content: flex-start; padding-inline: 12px; }
      .nav-shell { justify-content: flex-start; width: 100%; border-radius: 22px; }
    }
  `]
})
export class MainNavComponent {
  constructor(readonly session: SessionStore) {}

  canUseRegistry(): boolean {
    return this.session.hasRole('ADMINISTRATOR') || this.session.hasRole('DISPATCHER') || this.session.hasRole('ACCOUNTANT');
  }

  canUseRequests(): boolean {
    return this.session.hasRole('ADMINISTRATOR') || this.session.hasRole('DISPATCHER');
  }

  canUseTechnicianArea(): boolean {
    return this.session.hasRole('TECHNICIAN');
  }
}
