import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CalendarJob } from '../calendar/calendar-api.service';

export interface AssignTechniciansRequest {
  technicianIds: number[];
}

export interface TechnicianSummary {
  id: number;
  userId: number;
  name: string;
  seniority: 'JUNIOR' | 'SENIOR' | 'EXPERT' | 'PRINCIPAL';
  active: boolean;
}

@Injectable({ providedIn: 'root' })
export class JobApiService {
  constructor(private readonly http: HttpClient) {}

  list(status?: string): Observable<CalendarJob[]> {
    const params = status ? new HttpParams().set('status', status) : undefined;
    return this.http.get<CalendarJob[]>(`${environment.apiUrl}/jobs`, { params });
  }

  detail(id: number): Observable<CalendarJob> {
    return this.http.get<CalendarJob>(`${environment.apiUrl}/jobs/${id}`);
  }

  technicians(): Observable<TechnicianSummary[]> {
    return this.http.get<TechnicianSummary[]>(`${environment.apiUrl}/jobs/technicians`);
  }

  assign(id: number, request: AssignTechniciansRequest): Observable<CalendarJob> {
    return this.http.post<CalendarJob>(`${environment.apiUrl}/jobs/${id}/assign`, request);
  }
}
