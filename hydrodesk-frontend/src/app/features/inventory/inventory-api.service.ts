import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PagedResponse } from '../../core/api/paged-response.model';

export interface PartResponse {
  id: number;
  sku: string;
  name: string;
  description: string | null;
  stockQuantity: number;
  minStockThreshold: number;
  unitCost: number;
  active: boolean;
  lowStock: boolean;
}

export interface PartCreateRequest {
  sku: string;
  name: string;
  description: string | null;
  stockQuantity: number;
  minStockThreshold: number;
  unitCost: number;
  active: boolean;
}

export interface MaterialUsageRequest {
  partId: number;
  quantity: number;
}

export interface JobMaterialResponse {
  id: number;
  jobId: number;
  partId: number;
  partSku: string;
  partName: string;
  quantity: number;
  unitCostSnapshot: number;
  createdBy: number;
  usedAt: string;
}

@Injectable({ providedIn: 'root' })
export class InventoryApiService {
  constructor(private readonly http: HttpClient) {}

  listParts(page: number, size: number, query?: string): Observable<PagedResponse<PartResponse>> {
    let params = new HttpParams()
      .set('page', page)
      .set('size', size);
    if (query?.trim()) {
      params = params.set('q', query.trim());
    }
    return this.http.get<PagedResponse<PartResponse>>(`${environment.apiUrl}/inventory/parts`, { params });
  }

  createPart(request: PartCreateRequest): Observable<PartResponse> {
    return this.http.post<PartResponse>(`${environment.apiUrl}/inventory/parts`, request);
  }

  lowStock(): Observable<PartResponse[]> {
    return this.http.get<PartResponse[]>(`${environment.apiUrl}/inventory/parts/low-stock`);
  }

  jobMaterials(jobId: number): Observable<JobMaterialResponse[]> {
    return this.http.get<JobMaterialResponse[]>(`${environment.apiUrl}/jobs/${jobId}/materials`);
  }

  addMaterial(jobId: number, request: MaterialUsageRequest): Observable<JobMaterialResponse> {
    return this.http.post<JobMaterialResponse>(`${environment.apiUrl}/jobs/${jobId}/materials`, request);
  }
}
