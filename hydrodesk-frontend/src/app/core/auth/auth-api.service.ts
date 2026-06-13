import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import Keycloak from 'keycloak-js';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Session, SessionStore } from './session.store';

@Injectable({ providedIn: 'root' })
export class AuthApiService {
  private readonly keycloak = new Keycloak({
    url: environment.keycloak.url,
    realm: environment.keycloak.realm,
    clientId: environment.keycloak.clientId
  });

  private initialized = false;

  constructor(private readonly http: HttpClient, private readonly sessionStore: SessionStore) {}

  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    const authenticated = await this.keycloak.init({
      onLoad: 'check-sso',
      pkceMethod: 'S256',
      checkLoginIframe: false,
      silentCheckSsoRedirectUri: `${window.location.origin}/assets/silent-check-sso.html`
    });

    this.initialized = true;

    if (!authenticated) {
      this.sessionStore.clear();
      return;
    }

    await this.refreshSession();
  }

  async login(redirectUri?: string): Promise<void> {
    await this.keycloak.login({
      redirectUri: redirectUri ?? `${window.location.origin}/`
    });
  }

  async logout(redirectUri?: string): Promise<void> {
    this.sessionStore.clear();
    await this.keycloak.logout({
      redirectUri: redirectUri ?? `${window.location.origin}/login`
    });
  }

  async getAccessToken(): Promise<string | null> {
    if (!this.keycloak.authenticated) {
      return null;
    }

    try {
      await this.keycloak.updateToken(30);
      return this.keycloak.token ?? null;
    } catch {
      this.sessionStore.clear();
      return null;
    }
  }

  async refreshSession(): Promise<Session> {
    const session = await firstValueFrom(this.http.get<Session>(`${environment.apiUrl}/auth/session`));
    this.sessionStore.set(session);
    return session;
  }
}
