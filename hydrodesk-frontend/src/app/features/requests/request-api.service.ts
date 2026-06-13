import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PagedResponse } from '../../core/api/paged-response.model';

export type ServiceRequestType = 'MAINTENANCE' | 'REPAIR' | 'INSTALLATION' | 'RENOVATION' | 'EMERGENCY';
export type ServiceRequestPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'EMERGENCY';
export type ServiceRequestSourceChannel = 'PHONE' | 'OFFICE' | 'WEB' | 'WHATSAPP';
export type ServiceRequestStatus =
  | 'RECEIVED'
  | 'SURVEY_DONE'
  | 'QUOTE_SENT'
  | 'QUOTE_ACCEPTED'
  | 'TO_SCHEDULE'
  | 'IN_PROGRESS'
  | 'SCHEDULED'
  | 'COMPLETED'
  | 'PARTIALLY_PAID'
  | 'PAID'
  | 'REFUSED_BY_CLIENT'
  | 'REFUSED_BY_US'
  | 'CLOSED'
  | 'ON_HOLD'
  | 'CANCELLED';

export interface ServiceRequestCreate {
  customerId: number;
  installationId: number | null;
  location: string;
  type: ServiceRequestType;
  description: string;
  priority: ServiceRequestPriority | null;
  sourceChannel: ServiceRequestSourceChannel;
  preferredAppointmentAt: string | null;
}

export interface ServiceRequestResponse {
  id: number;
  customerId: number;
  customerName: string;
  installationId: number | null;
  location: string;
  type: ServiceRequestType;
  description: string;
  priority: ServiceRequestPriority;
  sourceChannel: ServiceRequestSourceChannel;
  preferredAppointmentAt: string | null;
  status: ServiceRequestStatus;
  createdAt: string | null;
  updatedAt: string | null;
}

@Injectable({ providedIn: 'root' })
export class RequestApiService {
  constructor(private readonly http: HttpClient) {}

  list(page: number, size: number, customerId?: number): Observable<PagedResponse<ServiceRequestResponse>> {
    let params = new HttpParams()
      .set('page', page)
      .set('size', size);
    if (customerId) {
      params = params.set('customerId', customerId);
    }
    return this.http.get<PagedResponse<ServiceRequestResponse>>(`${environment.apiUrl}/requests`, { params });
  }

  create(request: ServiceRequestCreate): Observable<ServiceRequestResponse> {
    return this.http.post<ServiceRequestResponse>(`${environment.apiUrl}/requests`, request);
  }

  detail(id: number): Observable<ServiceRequestResponse> {
    return this.http.get<ServiceRequestResponse>(`${environment.apiUrl}/requests/${id}`);
  }

  updateStatus(id: number, status: ServiceRequestStatus): Observable<ServiceRequestResponse> {
    return this.http.patch<ServiceRequestResponse>(`${environment.apiUrl}/requests/${id}/status`, { status });
  }
}
