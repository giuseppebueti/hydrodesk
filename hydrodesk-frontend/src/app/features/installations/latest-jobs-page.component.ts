import { DatePipe, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { CalendarJob } from '../calendar/calendar-api.service';
import { JobApiService } from '../jobs/job-api.service';
import { ServiceRequestType } from '../requests/request-api.service';

@Component({
  selector: 'hd-latest-jobs-page',
  standalone: true,
  imports: [DatePipe, NgFor, NgIf, ReactiveFormsModule, MatButtonModule, MatCardModule, MatDatepickerModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <section class="page">
      <header>
        <h1>Ultimi lavori</h1>
      </header>

      <mat-card class="results-card">
          <div class="results-header">
            <div>
              <h2>Risultati</h2>
              <p>{{ filteredJobs().length }} lavori trovati</p>
            </div>
            <div class="results-actions">
              <button mat-button type="button" (click)="clearFilters()">Pulisci filtri</button>
              <mat-form-field appearance="outline" class="page-size">
                <mat-label>Elementi</mat-label>
                <mat-select [formControl]="pageSize">
                  <mat-option *ngFor="let size of pageSizes" [value]="size">{{ size }}</mat-option>
                </mat-select>
              </mat-form-field>
            </div>
          </div>

          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Cliente</th>
                  <th>Tipo</th>
                  <th>Inizio</th>
                  <th>Fine</th>
                  <th>Stato</th>
                  <th>Tecnici</th>
                </tr>
                <tr class="filters-row">
                  <th></th>
                  <th><input matInput [formControl]="nameFilter" placeholder="Cerca cliente"></th>
                  <th>
                    <select [formControl]="typeFilter">
                      <option [ngValue]="null">Tutti</option>
                      <option *ngFor="let type of types" [ngValue]="type">{{ type }}</option>
                    </select>
                  </th>
                  <th>
                    <input matInput [matDatepicker]="fromPicker" [formControl]="fromFilter" placeholder="Da" (click)="fromPicker.open()">
                    <mat-datepicker #fromPicker></mat-datepicker>
                  </th>
                  <th>
                    <input matInput [matDatepicker]="toPicker" [formControl]="toFilter" placeholder="A" (click)="toPicker.open()">
                    <mat-datepicker #toPicker></mat-datepicker>
                  </th>
                  <th></th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let job of pagedJobs()">
                  <td>#{{ job.id }}</td>
                  <td>{{ job.customerName }}</td>
                  <td>{{ job.requestType }}</td>
                  <td>{{ job.scheduledStart ? (job.scheduledStart | date:'dd/MM/yyyy HH:mm') : 'Da pianificare' }}</td>
                  <td>{{ job.scheduledEnd ? (job.scheduledEnd | date:'dd/MM/yyyy HH:mm') : '-' }}</td>
                  <td><span class="badge" [class.paid]="job.status === 'PAID'" [class.partial]="job.status === 'PARTIALLY_PAID'">{{ job.status }}</span></td>
                  <td>{{ technicians(job) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="muted" *ngIf="filteredJobs().length === 0">Nessun lavoro disponibile.</p>
          <div class="pager">
            <span>{{ filteredJobs().length ? pageStart() + 1 : 0 }}-{{ pageEnd() }} di {{ filteredJobs().length }}</span>
            <button mat-stroked-button type="button" (click)="previous()" [disabled]="page() === 0">Precedente</button>
            <button mat-stroked-button type="button" (click)="next()" [disabled]="pageEnd() >= filteredJobs().length">Successiva</button>
          </div>
        </mat-card>
    </section>
  `,
  styles: [`
    .page { display: grid; gap: 16px; }
    header { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
    h1 { margin: 0; }
    .results-card { min-width: 0; }
    .results-header { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 14px; }
    .results-header p { margin: 4px 0 0; color: #667085; }
    .results-header h2 { margin: 0; color: #1f2937; font-size: 1.1rem; }
    .results-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    mat-card { width: 100%; }
    .table-wrap { width: 100%; overflow: auto; }
    table { width: 100%; min-width: 1280px; table-layout: fixed; }
    th, td { vertical-align: top; }
    .filters-row th { padding: 8px; background: #f4f9ff; }
    .filters-row input, .filters-row select { width: 100%; border: 1px solid #c8d8ee; border-radius: 14px; padding: 7px 10px; background: #ffffff; font: inherit; color: #243447; box-sizing: border-box; }
    th:nth-child(1), td:nth-child(1) { width: 74px; }
    th:nth-child(2), td:nth-child(2) { width: 18%; }
    th:nth-child(3), td:nth-child(3) { width: 12%; }
    th:nth-child(4), td:nth-child(4),
    th:nth-child(5), td:nth-child(5) { width: 13%; }
    th:nth-child(6), td:nth-child(6) { width: 13%; }
    th:nth-child(7), td:nth-child(7) { width: auto; }
    .badge { display: inline-block; padding: 4px 9px; border-radius: 999px; background: #edf5ff; color: #1f4f85; font-size: .78rem; font-weight: 800; }
    .badge.work { background: #e8f1fb; color: #314f6f; }
    .badge.paid { background: #e8f8ef; color: #17643a; }
    .badge.partial { background: #fff2cc; color: #8a5a00; }
    .pager { display: flex; justify-content: flex-end; align-items: center; gap: 10px; margin-top: 14px; flex-wrap: wrap; }
    .page-size { width: 120px; }
    .muted { color: #5f6b7a; }
    @media (max-width: 640px) {
      .results-header { align-items: flex-start; flex-direction: column; }
      .pager { justify-content: flex-start; }
    }
  `]
})
export class LatestJobsPageComponent implements OnInit {
  private readonly api = inject(JobApiService);
  private readonly fb = inject(FormBuilder);

  readonly types: ServiceRequestType[] = ['MAINTENANCE', 'REPAIR', 'INSTALLATION', 'RENOVATION', 'EMERGENCY'];
  readonly pageSizes = [25, 50, 75];
  readonly jobs = signal<CalendarJob[]>([]);
  readonly page = signal(0);
  readonly pageSizeValue = signal(25);
  readonly nameFilterValue = signal('');
  readonly typeFilterValue = signal<ServiceRequestType | null>(null);
  readonly fromFilterValue = signal<Date | null>(null);
  readonly toFilterValue = signal<Date | null>(null);
  readonly nameFilter = this.fb.nonNullable.control('');
  readonly typeFilter = this.fb.control<ServiceRequestType | null>(null);
  readonly fromFilter = this.fb.control<Date | null>(null);
  readonly toFilter = this.fb.control<Date | null>(null);
  readonly pageSize = this.fb.nonNullable.control(25);
  readonly filteredJobs = computed(() => {
    const name = this.nameFilterValue().trim().toLowerCase();
    const type = this.typeFilterValue();
    const from = this.startOfDay(this.fromFilterValue());
    const to = this.endOfDay(this.toFilterValue());
    return [...this.jobs()]
      .filter((job) => !name || job.customerName.toLowerCase().includes(name))
      .filter((job) => !type || job.requestType === type)
      .filter((job) => this.isInDateRange(job, from, to))
      .sort((a, b) => this.jobTime(b.scheduledStart) - this.jobTime(a.scheduledStart));
  });
  readonly pagedJobs = computed(() => this.filteredJobs().slice(this.pageStart(), this.pageEnd()));

  ngOnInit(): void {
    this.api.list().subscribe((jobs) => this.jobs.set(jobs));
    this.nameFilter.valueChanges.subscribe((value) => {
      this.nameFilterValue.set(value);
      this.page.set(0);
    });
    this.typeFilter.valueChanges.subscribe((value) => {
      this.typeFilterValue.set(value);
      this.page.set(0);
    });
    this.fromFilter.valueChanges.subscribe((value) => {
      this.fromFilterValue.set(value);
      this.page.set(0);
    });
    this.toFilter.valueChanges.subscribe((value) => {
      this.toFilterValue.set(value);
      this.page.set(0);
    });
    this.pageSize.valueChanges.subscribe((size) => {
      this.pageSizeValue.set(size);
      this.page.set(0);
    });
  }

  clearFilters(): void {
    this.nameFilter.setValue('');
    this.typeFilter.setValue(null);
    this.fromFilter.setValue(null);
    this.toFilter.setValue(null);
    this.nameFilterValue.set('');
    this.typeFilterValue.set(null);
    this.fromFilterValue.set(null);
    this.toFilterValue.set(null);
    this.page.set(0);
  }

  previous(): void {
    if (this.page() > 0) {
      this.page.update((value) => value - 1);
    }
  }

  next(): void {
    if (this.pageEnd() < this.filteredJobs().length) {
      this.page.update((value) => value + 1);
    }
  }

  pageStart(): number {
    if (!this.filteredJobs().length) {
      return 0;
    }
    return Math.min(this.page() * this.pageSizeValue(), Math.max(this.filteredJobs().length - 1, 0));
  }

  pageEnd(): number {
    return Math.min(this.pageStart() + this.pageSizeValue(), this.filteredJobs().length);
  }

  technicians(job: CalendarJob): string {
    if (!job.technicians.length) {
      return '-';
    }
    return job.technicians.map((technician) => `${technician.name} (${technician.seniority})`).join(', ');
  }

  private jobTime(value: string | null): number {
    return value ? new Date(value).getTime() : Number.NEGATIVE_INFINITY;
  }

  private isInDateRange(job: CalendarJob, from: number | null, to: number | null): boolean {
    if (!from && !to) {
      return true;
    }
    const value = this.jobTime(job.scheduledStart);
    if (value === Number.NEGATIVE_INFINITY) {
      return false;
    }
    return (from == null || value >= from) && (to == null || value <= to);
  }

  private startOfDay(value: Date | null): number | null {
    if (!value) {
      return null;
    }
    const date = new Date(value);
    date.setHours(0, 0, 0, 0);
    return date.getTime();
  }

  private endOfDay(value: Date | null): number | null {
    if (!value) {
      return null;
    }
    const date = new Date(value);
    date.setHours(23, 59, 59, 999);
    return date.getTime();
  }
}
