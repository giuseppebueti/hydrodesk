import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PagedResponse } from '../../core/api/paged-response.model';

export type UserRole = 'ADMINISTRATOR' | 'DISPATCHER' | 'TECHNICIAN' | 'ACCOUNTANT';

export interface UserSummary {
  id: number;
  username: string;
  displayName: string;
  email: string;
  phone: string | null;
  active: boolean;
  roles: UserRole[];
}

export interface UserCreateRequest {
  username: string;
  displayName: string;
  email: string;
  phone: string | null;
  roles: UserRole[];
  active: boolean;
}

export interface UserUpdateRequest {
  username: string;
  displayName: string;
  email: string;
  phone: string | null;
  roles: UserRole[];
  active: boolean;
}

export interface UserProfileUpdate {
  displayName: string;
  email: string;
  phone: string | null;
}

@Injectable({ providedIn: 'root' })
export class UserApiService {
  constructor(private readonly http: HttpClient) {}

  list(page: number, size: number): Observable<PagedResponse<UserSummary>> {
    const params = new HttpParams()
      .set('page', page)
      .set('size', size);
    return this.http.get<PagedResponse<UserSummary>>(`${environment.apiUrl}/users`, { params });
  }

  create(request: UserCreateRequest): Observable<UserSummary> {
    return this.http.post<UserSummary>(`${environment.apiUrl}/users`, request);
  }

  update(id: number, request: UserUpdateRequest): Observable<UserSummary> {
    return this.http.put<UserSummary>(`${environment.apiUrl}/users/${id}`, request);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${environment.apiUrl}/users/${id}`);
  }

  me(): Observable<UserSummary> {
    return this.http.get<UserSummary>(`${environment.apiUrl}/users/me`);
  }

  updateMe(request: UserProfileUpdate): Observable<UserSummary> {
    return this.http.put<UserSummary>(`${environment.apiUrl}/users/me`, request);
  }
}
