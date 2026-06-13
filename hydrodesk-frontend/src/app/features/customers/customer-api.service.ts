import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PagedResponse } from '../../core/api/paged-response.model';
import { InstallationResponse } from '../installations/installation-api.service';

export type CustomerType = 'RESIDENTIAL' | 'BUSINESS';
export type CustomerStatus = 'ACTIVE' | 'INACTIVE';

export interface CustomerRequest {
  type: CustomerType;
  fullName: string | null;
  companyName: string | null;
  taxCode: string | null;
  vatNumber: string | null;
  phone: string;
  whatsappPhone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  status: CustomerStatus;
}

export interface CustomerSummary {
  id: number;
  type: CustomerType;
  fullName: string | null;
  companyName: string | null;
  phone: string;
  email: string | null;
  address: string | null;
  status: CustomerStatus;
  duplicateWarnings: string[];
}

export interface CustomerDetail extends CustomerSummary {
  taxCode: string | null;
  vatNumber: string | null;
  whatsappPhone: string | null;
  address: string | null;
  notes: string | null;
  installations: InstallationResponse[];
  serviceHistory: string[];
}

@Injectable({ providedIn: 'root' })
export class CustomerApiService {
  constructor(private readonly http: HttpClient) {}

  list(page: number, size: number, query = ''): Observable<PagedResponse<CustomerSummary>> {
    let params = new HttpParams()
      .set('page', page)
      .set('size', size);
    if (query.trim()) {
      params = params.set('q', query.trim());
    }
    return this.http.get<PagedResponse<CustomerSummary>>(`${environment.apiUrl}/customers`, { params });
  }

  detail(id: number): Observable<CustomerDetail> {
    return this.http.get<CustomerDetail>(`${environment.apiUrl}/customers/${id}`);
  }

  create(request: CustomerRequest): Observable<CustomerDetail> {
    return this.http.post<CustomerDetail>(`${environment.apiUrl}/customers`, request);
  }

  update(id: number, request: CustomerRequest): Observable<CustomerDetail> {
    return this.http.put<CustomerDetail>(`${environment.apiUrl}/customers/${id}`, request);
  }
}
