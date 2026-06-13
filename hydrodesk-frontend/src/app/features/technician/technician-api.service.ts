import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ServiceRequestStatus, ServiceRequestType } from '../requests/request-api.service';

export type TechnicianJobStatus =
  | 'RECEIVED'
  | 'TO_SCHEDULE'
  | 'SCHEDULED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'INVOICED'
  | 'PARTIALLY_PAID'
  | 'PAID'
  | 'REFUSED_BY_CLIENT'
  | 'REFUSED_BY_US'
  | 'CLOSED'
  | 'CANCELLED'
  | 'ON_HOLD';

export interface TechnicianJobSummary {
  id: number;
  serviceRequestId: number;
  customerId: number;
  customerName: string;
  location: string;
  requestType: ServiceRequestType;
  scheduledStart: string | null;
  scheduledEnd: string | null;
  status: TechnicianJobStatus;
  startedAt: string | null;
  completedAt: string | null;
}

export interface TechnicianAttachment {
  id: number;
  jobId: number;
  installationId: number | null;
  type: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  storageKey: string;
  uploadedBy: number;
  uploadedAt: string;
}

export interface TechnicianSignature {
  id: number;
  jobId: number;
  signerName: string;
  capturedAt: string;
  storageKey: string;
}

export interface TechnicianJobDetail {
  id: number;
  serviceRequestId: number;
  customerId: number;
  customerName: string;
  installationId: number | null;
  location: string;
  requestType: ServiceRequestType;
  scheduledStart: string | null;
  scheduledEnd: string | null;
  status: TechnicianJobStatus;
  startedAt: string | null;
  completedAt: string | null;
  internalNotes: string | null;
  completionNotes: string | null;
  attachments: TechnicianAttachment[];
  signature: TechnicianSignature | null;
}

export interface DocumentationRequest {
  technicalNotes: string | null;
  materialsUsed: string | null;
}

export interface AttachmentCreateRequest {
  type: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  storageKey: string;
}

export interface SignatureCreateRequest {
  signerName: string;
  storageKey: string;
  capturedAt?: string | null;
}

export interface CompleteJobRequest {
  completionNotes: string;
}

@Injectable({ providedIn: 'root' })
export class TechnicianApiService {
  constructor(private readonly http: HttpClient) {}

  myJobs(): Observable<TechnicianJobSummary[]> {
    return this.http.get<TechnicianJobSummary[]>(`${environment.apiUrl}/technician/my-jobs`);
  }

  detail(jobId: number): Observable<TechnicianJobDetail> {
    return this.http.get<TechnicianJobDetail>(`${environment.apiUrl}/technician/jobs/${jobId}`);
  }

  start(jobId: number): Observable<TechnicianJobDetail> {
    return this.http.post<TechnicianJobDetail>(`${environment.apiUrl}/technician/jobs/${jobId}/start`, {});
  }

  document(jobId: number, request: DocumentationRequest): Observable<TechnicianJobDetail> {
    return this.http.post<TechnicianJobDetail>(`${environment.apiUrl}/technician/jobs/${jobId}/documentation`, request);
  }

  addAttachment(jobId: number, request: AttachmentCreateRequest): Observable<TechnicianAttachment> {
    return this.http.post<TechnicianAttachment>(`${environment.apiUrl}/technician/jobs/${jobId}/attachments`, request);
  }

  addSignature(jobId: number, request: SignatureCreateRequest): Observable<TechnicianSignature> {
    return this.http.post<TechnicianSignature>(`${environment.apiUrl}/technician/jobs/${jobId}/signature`, request);
  }

  complete(jobId: number, request: CompleteJobRequest): Observable<TechnicianJobDetail> {
    return this.http.post<TechnicianJobDetail>(`${environment.apiUrl}/technician/jobs/${jobId}/complete`, request);
  }
}
