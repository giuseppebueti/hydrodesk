import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface TechnicianWorkload {
  technicianId: number;
  technicianName: string;
  jobCount: number;
}

export interface InterventionTypeCount {
  type: string;
  count: number;
}

export interface KpiResponse {
  from: string;
  to: string;
  totalJobs: number;
  completedJobs: number;
  inProgressJobs: number;
  emergencyRequests: number;
  unpaidInvoices: number;
  invoiceTotal: number;
  materialCostTotal: number;
  technicianWorkloads: TechnicianWorkload[];
  interventionTypes: InterventionTypeCount[];
}

export interface TeamMember {
  technicianId: number;
  userId: number;
  name: string;
  seniority: 'JUNIOR' | 'SENIOR' | 'EXPERT' | 'PRINCIPAL';
  dailyCost: number;
}

export interface MaterialCostLine {
  partSku: string;
  partName: string;
  quantity: number;
  returnedQuantity: number;
  unitCostSnapshot: number;
  grossCost: number;
  returnedCost: number;
  netCost: number;
}

export interface JobProfitability {
  jobId: number;
  serviceRequestId: number;
  customerName: string;
  type: string;
  scheduledStart: string;
  completedAt: string | null;
  quotedAmount: number;
  materialCost: number;
  returnedMaterialCost: number;
  netMaterialCost: number;
  laborCost: number;
  totalCost: number;
  margin: number;
  loss: boolean;
  teamName: string;
  team: TeamMember[];
  materialLines: MaterialCostLine[];
}

export interface TeamPerformance {
  teamKey: string;
  teamName: string;
  jobCount: number;
  nearQuoteCount: number;
  lossCount: number;
  totalQuotedAmount: number;
  totalCost: number;
  totalMargin: number;
  averageCostRatio: number;
  team: TeamMember[];
}

export interface ProfitabilityResponse {
  from: string;
  to: string;
  totalJobs: number;
  lossMakingJobs: number;
  totalQuotedAmount: number;
  totalCost: number;
  totalMargin: number;
  teamPerformances: TeamPerformance[];
  jobs: JobProfitability[];
}

@Injectable({ providedIn: 'root' })
export class ReportApiService {
  constructor(private readonly http: HttpClient) {}

  kpis(from?: string | null, to?: string | null): Observable<KpiResponse> {
    return this.http.get<KpiResponse>(`${environment.apiUrl}/reports/kpi`, { params: this.params(from, to) });
  }

  profitability(from?: string | null, to?: string | null): Observable<ProfitabilityResponse> {
    return this.http.get<ProfitabilityResponse>(`${environment.apiUrl}/reports/profitability`, { params: this.params(from, to) });
  }

  private params(from?: string | null, to?: string | null): HttpParams {
    let params = new HttpParams();
    if (from) {
      params = params.set('from', from);
    }
    if (to) {
      params = params.set('to', to);
    }
    return params;
  }
}
