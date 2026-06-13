import { CurrencyPipe, DatePipe, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ReportApiService, ProfitabilityResponse } from '../reports/report-api.service';

type ProfitSortKey = 'jobId' | 'customerName' | 'scheduledStart' | 'quotedAmount' | 'netMaterialCost' | 'laborCost' | 'totalCost' | 'margin' | 'teamName';

@Component({
  selector: 'hd-dashboard',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, NgFor, NgIf, ReactiveFormsModule, RouterLink, MatButtonModule, MatCardModule, MatDatepickerModule, MatFormFieldModule, MatInputModule],
  template: `
    <section class="dashboard">
      <header>
        <div>
          <h1>Marginalita lavori</h1>
          <p>{{ report()?.from }} - {{ report()?.to }}</p>
        </div>
        <a mat-stroked-button color="primary" routerLink="/reports">Apri report grafici</a>
      </header>

      <form [formGroup]="filters" (ngSubmit)="load()" class="filters">
        <mat-form-field appearance="outline">
          <mat-label>Da</mat-label>
          <input matInput [matDatepicker]="fromPicker" formControlName="from">
          <mat-datepicker-toggle matIconSuffix [for]="fromPicker"></mat-datepicker-toggle>
          <mat-datepicker #fromPicker></mat-datepicker>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>A</mat-label>
          <input matInput [matDatepicker]="toPicker" formControlName="to">
          <mat-datepicker-toggle matIconSuffix [for]="toPicker"></mat-datepicker-toggle>
          <mat-datepicker #toPicker></mat-datepicker>
        </mat-form-field>
        <button mat-flat-button color="primary" type="submit">Aggiorna</button>
      </form>

      <div class="stats" *ngIf="report() as data">
        <mat-card><span>Lavori analizzati</span><strong>{{ data.totalJobs }}</strong></mat-card>
        <mat-card><span>Lavori in perdita</span><strong>{{ data.lossMakingJobs }}</strong></mat-card>
        <mat-card><span>Margine totale</span><strong [class.negative]="data.totalMargin < 0">{{ data.totalMargin | currency:'EUR':'symbol':'1.2-2' }}</strong></mat-card>
      </div>

      <mat-card *ngIf="report() as data" class="table-card">
        <h2>Lavori con costi stimati vs preventivo</h2>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th><button type="button" class="sort" (click)="sortBy('jobId')">Lavoro {{ sortMarker('jobId') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('customerName')">Cliente {{ sortMarker('customerName') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('scheduledStart')">Data {{ sortMarker('scheduledStart') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('quotedAmount')">Preventivo {{ sortMarker('quotedAmount') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('netMaterialCost')">Materiali netti {{ sortMarker('netMaterialCost') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('laborCost')">Manodopera {{ sortMarker('laborCost') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('totalCost')">Costo totale {{ sortMarker('totalCost') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('margin')">Margine {{ sortMarker('margin') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('teamName')">Squadra {{ sortMarker('teamName') }}</button></th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let job of sortedJobs()" [class.loss]="job.loss">
                <td>#{{ job.jobId }}<br><span>{{ job.type }}</span></td>
                <td>{{ job.customerName }}</td>
                <td>{{ job.scheduledStart | date:'dd/MM/yyyy' }}</td>
                <td>{{ job.quotedAmount | currency:'EUR':'symbol':'1.2-2' }}</td>
                <td>
                  {{ job.netMaterialCost | currency:'EUR':'symbol':'1.2-2' }}
                  <small>resi {{ job.returnedMaterialCost | currency:'EUR':'symbol':'1.2-2' }}</small>
                </td>
                <td>{{ job.laborCost | currency:'EUR':'symbol':'1.2-2' }}</td>
                <td>{{ job.totalCost | currency:'EUR':'symbol':'1.2-2' }}</td>
                <td [class.negative]="job.loss">{{ job.margin | currency:'EUR':'symbol':'1.2-2' }}</td>
                <td>{{ job.teamName }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="muted" *ngIf="data.jobs.length === 0">Nessun lavoro nel periodo selezionato.</p>
      </mat-card>

      <p class="error" *ngIf="error()">{{ error() }}</p>
    </section>
  `,
  styles: [`
    .dashboard { display: grid; gap: 18px; }
    header, .filters { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .filters { justify-content: flex-start; align-items: start; flex-wrap: wrap; }
    h1, h2 { margin: 0; }
    p { margin: 4px 0 0; color: #526070; }
    .stats { display: grid; grid-template-columns: repeat(3, minmax(180px, 1fr)); gap: 14px; }
    mat-card { padding: 18px; border: 1px solid #d7e3f4; box-shadow: 0 10px 24px rgba(16, 56, 96, 0.08); }
    .stats span { color: #526070; font-size: .82rem; text-transform: uppercase; }
    .stats strong { display: block; font-size: 2rem; margin-top: 6px; }
    .table-wrap { overflow: auto; border: 1px solid #d7e3f1; border-radius: 10px; margin-top: 12px; }
    table { width: 100%; min-width: 1120px; border-collapse: collapse; background: #ffffff; }
    th, td { border-bottom: 1px solid #d7e3f1; padding: 10px 12px; text-align: left; vertical-align: top; }
    th { color: #ffffff; background: #325e90; font-weight: 600; }
    .sort { width: 100%; border: 0; background: transparent; color: inherit; font: inherit; font-weight: 700; text-align: left; cursor: pointer; }
    tbody tr.loss { background: #fff1f0; }
    td span, small { display: block; color: #5f6b7a; font-size: .82rem; }
    .negative { color: #b42318; }
    .muted { color: #5f6b7a; }
    .error { color: #b00020; }
    @media (max-width: 860px) {
      header { align-items: flex-start; flex-direction: column; }
      .stats { grid-template-columns: 1fr; }
    }
  `]
})
export class DashboardComponent implements OnInit {
  private readonly reports = inject(ReportApiService);
  private readonly fb = inject(FormBuilder);

  readonly report = signal<ProfitabilityResponse | null>(null);
  readonly sortedJobs = computed(() => [...(this.report()?.jobs ?? [])].sort((a, b) => this.compare(a, b)));
  readonly sortKey = signal<ProfitSortKey>('margin');
  readonly sortDirection = signal<'asc' | 'desc'>('asc');
  readonly error = signal('');
  readonly filters = this.fb.group({
    from: this.fb.control<Date | null>(new Date(2025, 0, 1)),
    to: this.fb.control<Date | null>(new Date(2025, 11, 31))
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    const raw = this.filters.getRawValue();
    this.error.set('');
    this.reports.profitability(this.formatDate(raw.from), this.formatDate(raw.to)).subscribe({
      next: (response) => this.report.set(response),
      error: () => this.error.set('Report marginalita non disponibile.')
    });
  }

  private formatDate(value: Date | string | null | undefined): string | null {
    if (!value) {
      return null;
    }
    if (typeof value === 'string') {
      return value;
    }
    const month = `${value.getMonth() + 1}`.padStart(2, '0');
    const day = `${value.getDate()}`.padStart(2, '0');
    return `${value.getFullYear()}-${month}-${day}`;
  }

  sortBy(key: ProfitSortKey): void {
    if (this.sortKey() === key) {
      this.sortDirection.update((direction) => direction === 'asc' ? 'desc' : 'asc');
      return;
    }
    this.sortKey.set(key);
    this.sortDirection.set('asc');
  }

  sortMarker(key: ProfitSortKey): string {
    return this.sortKey() === key ? (this.sortDirection() === 'asc' ? '▲' : '▼') : '';
  }

  private compare(a: ProfitabilityResponse['jobs'][number], b: ProfitabilityResponse['jobs'][number]): number {
    const key = this.sortKey();
    const left = a[key];
    const right = b[key];
    const result = typeof left === 'number' && typeof right === 'number'
      ? left - right
      : String(left).localeCompare(String(right));
    return this.sortDirection() === 'asc' ? result : -result;
  }
}
