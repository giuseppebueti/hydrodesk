import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { PagedResponse } from '../../core/api/paged-response.model';
import { environment } from '../../../environments/environment';

export type NotificationStatus = 'PENDING' | 'SENDING' | 'SENT' | 'FAILED';
export type NotificationEventType =
  | 'SCHEDULED_CONFIRMATION'
  | 'EMERGENCY_RECEIVED'
  | 'JOB_STARTED'
  | 'JOB_COMPLETED'
  | 'MAINTENANCE_REMINDER';

export interface NotificationLogResponse {
  id: number;
  jobId: number | null;
  customerId: number | null;
  channel: 'WHATSAPP';
  eventType: NotificationEventType;
  recipientPhone: string;
  payloadSummary: string | null;
  provider: string;
  providerMessageId: string | null;
  status: NotificationStatus;
  attemptCount: number;
  lastAttemptAt: string | null;
  errorMessage: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface MaintenanceReminderRunResponse {
  queued: number;
}

@Injectable({ providedIn: 'root' })
export class NotificationApiService {
  constructor(private readonly http: HttpClient) {}

  list(page: number, size: number, status?: NotificationStatus | null): Observable<PagedResponse<NotificationLogResponse>> {
    let params = new HttpParams()
      .set('page', page)
      .set('size', size);
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<PagedResponse<NotificationLogResponse>>(`${environment.apiUrl}/notifications`, { params });
  }

  retry(id: number): Observable<NotificationLogResponse> {
    return this.http.post<NotificationLogResponse>(`${environment.apiUrl}/notifications/${id}/retry`, {});
  }

  queueDueReminders(through?: string | null): Observable<MaintenanceReminderRunResponse> {
    let params = new HttpParams();
    if (through) {
      params = params.set('through', through);
    }
    return this.http.post<MaintenanceReminderRunResponse>(`${environment.apiUrl}/notifications/reminders/due`, {}, { params });
  }
}
