import { TestBed } from '@angular/core/testing';
import { provideNativeDateAdapter } from '@angular/material/core';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { DashboardComponent } from './dashboard.component';
import { ReportApiService } from '../reports/report-api.service';

describe('DashboardComponent', () => {
  it('loads profitability report from reports API', () => {
    const reports = jasmine.createSpyObj<ReportApiService>('ReportApiService', ['profitability']);
    reports.profitability.and.returnValue(of({
      from: '2025-01-01',
      to: '2025-12-31',
      totalJobs: 24,
      lossMakingJobs: 6,
      totalQuotedAmount: 24000,
      totalCost: 22000,
      totalMargin: 2000,
      teamPerformances: [],
      jobs: []
    }));

    TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [provideNativeDateAdapter(), provideRouter([]), { provide: ReportApiService, useValue: reports }]
    });

    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.report()?.totalJobs).toBe(24);
    expect(fixture.componentInstance.report()?.lossMakingJobs).toBe(6);
  });
});
