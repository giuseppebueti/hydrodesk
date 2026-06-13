import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ServiceRequestResponse, ServiceRequestStatus, ServiceRequestType } from '../requests/request-api.service';

export interface ScheduleRequest {
  technicianIds: number[];
  scheduledStart: string;
  scheduledEnd: string;
}

export interface TechnicianAssignment {
  id: number;
  name: string;
  seniority: 'JUNIOR' | 'SENIOR' | 'EXPERT' | 'PRINCIPAL';
}

export interface CalendarJob {
  id: number;
  serviceRequestId: number;
  customerId: number;
  customerName: string;
  installationId: number | null;
  requestType: ServiceRequestType;
  technicians: TechnicianAssignment[];
  scheduledStart: string | null;
  scheduledEnd: string | null;
  status: ServiceRequestStatus;
}

@Injectable({ providedIn: 'root' })
export class CalendarApiService {
  constructor(private readonly http: HttpClient) {}

  unscheduled(): Observable<ServiceRequestResponse[]> {
    return this.http.get<ServiceRequestResponse[]>(`${environment.apiUrl}/requests/unscheduled`);
  }

  schedule(requestId: number, request: ScheduleRequest): Observable<CalendarJob> {
    return this.http.post<CalendarJob>(`${environment.apiUrl}/requests/${requestId}/schedule`, request);
  }
}
