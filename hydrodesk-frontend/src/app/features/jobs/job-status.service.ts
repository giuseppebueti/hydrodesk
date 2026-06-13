import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CalendarJob } from '../calendar/calendar-api.service';

export interface JobLifecycleTransitionRequest {
  targetStatus: CalendarJob['status'];
  override: boolean;
  completionNotes: string | null;
}

export interface JobLifecycleResponse {
  id: number;
  previousStatus: CalendarJob['status'];
  currentStatus: CalendarJob['status'];
  startedAt: string | null;
  completedAt: string | null;
  completionNotes: string | null;
}

@Injectable({ providedIn: 'root' })
export class JobStatusService {
  constructor(private readonly http: HttpClient) {}

  transition(jobId: number, request: JobLifecycleTransitionRequest): Observable<JobLifecycleResponse> {
    return this.http.post<JobLifecycleResponse>(`${environment.apiUrl}/jobs/${jobId}/status`, request);
  }
}
