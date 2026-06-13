import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PagedResponse } from '../../core/api/paged-response.model';

export type InstallationType = 'PLUMBING' | 'HEATING' | 'COOLING' | 'WATER_HEATER' | 'OTHER';
export type InstallationStatus = 'ACTIVE' | 'INACTIVE' | 'DECOMMISSIONED';

export interface InstallationRequest {
  customerId: number;
  type: InstallationType;
  brand: string | null;
  model: string | null;
  serialNumber: string | null;
  installDate: string | null;
  nextServiceDate: string | null;
  location: string | null;
  notes: string | null;
  status: InstallationStatus;
}

export interface InstallationResponse extends InstallationRequest {
  id: number;
  customerName: string;
}

export interface ComplianceEvidenceResponse {
  installationId: number;
  installationLabel: string;
  nextServiceDate: string | null;
  jobs: ComplianceJobEvidence[];
}

export interface ComplianceJobEvidence {
  jobId: number;
  requestType: string;
  status: string;
  scheduledStart: string;
  completedAt: string | null;
  completionNotes: string | null;
  attachments: ComplianceAttachment[];
  signature: ComplianceSignature | null;
  materials: ComplianceMaterial[];
}

export interface ComplianceAttachment {
  id: number;
  type: string;
  fileName: string;
  contentType: string;
  storageKey: string;
  uploadedAt: string;
}

export interface ComplianceSignature {
  id: number;
  signerName: string;
  capturedAt: string;
  storageKey: string;
}

export interface ComplianceMaterial {
  id: number;
  partSku: string;
  partName: string;
  quantity: number;
  unitCostSnapshot: number;
  usedAt: string;
}

@Injectable({ providedIn: 'root' })
export class InstallationApiService {
  constructor(private readonly http: HttpClient) {}

  list(page: number, size: number, customerId?: number): Observable<PagedResponse<InstallationResponse>> {
    let params = new HttpParams()
      .set('page', page)
      .set('size', size);
    if (customerId) {
      params = params.set('customerId', customerId);
    }
    return this.http.get<PagedResponse<InstallationResponse>>(`${environment.apiUrl}/installations`, { params });
  }

  create(request: InstallationRequest): Observable<InstallationResponse> {
    return this.http.post<InstallationResponse>(`${environment.apiUrl}/installations`, request);
  }

  update(id: number, request: InstallationRequest): Observable<InstallationResponse> {
    return this.http.put<InstallationResponse>(`${environment.apiUrl}/installations/${id}`, request);
  }

  compliance(id: number): Observable<ComplianceEvidenceResponse> {
    return this.http.get<ComplianceEvidenceResponse>(`${environment.apiUrl}/installations/${id}/compliance`);
  }
}
