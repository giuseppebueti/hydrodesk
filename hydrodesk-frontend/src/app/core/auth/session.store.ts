import { Injectable, computed, signal } from '@angular/core';

export interface Session {
  username: string;
  roles: string[];
  displayName: string;
}

const STORAGE_KEY = 'hydrodesk.session';

@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly sessionSignal = signal<Session | null>(this.read());

  readonly session = this.sessionSignal.asReadonly();
  readonly isAuthenticated = computed(() => this.sessionSignal() !== null);

  set(session: Session): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    this.sessionSignal.set(session);
  }

  clear(): void {
    localStorage.removeItem(STORAGE_KEY);
    this.sessionSignal.set(null);
  }

  updateDisplayName(displayName: string): void {
    const current = this.sessionSignal();
    if (!current) {
      return;
    }
    this.set({ ...current, displayName });
  }

  hasRole(role: string): boolean {
    return this.sessionSignal()?.roles.includes(role) ?? false;
  }

  private read(): Session | null {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) as Session : null;
  }
}
