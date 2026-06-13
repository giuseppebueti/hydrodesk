import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { CalendarApiService, CalendarJob } from './calendar-api.service';
import { RequestApiService, ServiceRequestPriority, ServiceRequestResponse, ServiceRequestStatus } from '../requests/request-api.service';
import { JobApiService, TechnicianSummary } from '../jobs/job-api.service';

type RequestSortKey = 'customerName' | 'type' | 'priority' | 'status' | 'location';
type JobSortKey = 'customerName' | 'scheduledStart' | 'scheduledEnd' | 'status';
type JobContext = { job: CalendarJob; request: ServiceRequestResponse; x: number; y: number } | null;

@Component({
  selector: 'hd-dispatch-calendar',
  standalone: true,
  imports: [DatePipe, NgFor, NgIf, ReactiveFormsModule, MatButtonModule, MatCardModule, MatDatepickerModule, MatInputModule],
  template: `
    <section class="page">
      <header>
        <h1>Pianificazione interventi</h1>
        <button mat-mini-fab color="primary" type="button" (click)="openScheduleModal()" [disabled]="!unscheduled().length" aria-label="Pianifica richiesta">
          <span class="plus">+</span>
        </button>
      </header>

      <div class="grid">
        <mat-card>
          <h2>Richieste non pianificate</h2>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th><button type="button" class="sort" (click)="sortRequestsBy('customerName')">Cliente {{ requestSortMarker('customerName') }}</button></th>
                  <th><button type="button" class="sort" (click)="sortRequestsBy('type')">Tipo {{ requestSortMarker('type') }}</button></th>
                  <th><button type="button" class="sort" (click)="sortRequestsBy('priority')">Priorita {{ requestSortMarker('priority') }}</button></th>
                  <th><button type="button" class="sort" (click)="sortRequestsBy('status')">Stato {{ requestSortMarker('status') }}</button></th>
                  <th><button type="button" class="sort" (click)="sortRequestsBy('location')">Indirizzo {{ requestSortMarker('location') }}</button></th>
                </tr>
                <tr class="filters">
                  <th><input matInput [formControl]="requestCustomerFilter" placeholder="Cerca cliente"></th>
                  <th><input matInput [formControl]="requestTypeFilter" placeholder="Cerca tipo"></th>
                  <th><input matInput [formControl]="requestPriorityFilter" placeholder="Cerca priorita"></th>
                  <th><input matInput [formControl]="unscheduledStatusFilter" placeholder="Cerca stato"></th>
                  <th><input matInput [formControl]="requestLocationFilter" placeholder="Cerca indirizzo"></th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let request of sortedUnscheduled()" (click)="openRequestDetail(request)" (contextmenu)="openScheduleForRequest($event, request)">
                  <td>{{ request.customerName }}</td>
                  <td>{{ request.type }}</td>
                  <td><span class="priority {{ priorityClass(request.priority) }}">{{ request.priority }}</span></td>
                  <td>{{ request.status }}</td>
                  <td>{{ request.location }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p *ngIf="unscheduled().length === 0" class="muted">Nessuna richiesta da pianificare.</p>
        </mat-card>

        <mat-card>
          <h2>Lavori pianificati</h2>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th><button type="button" class="sort" (click)="sortJobsBy('customerName')">Cliente {{ jobSortMarker('customerName') }}</button></th>
                  <th><button type="button" class="sort" (click)="sortJobsBy('scheduledStart')">Inizio {{ jobSortMarker('scheduledStart') }}</button></th>
                  <th><button type="button" class="sort" (click)="sortJobsBy('scheduledEnd')">Fine {{ jobSortMarker('scheduledEnd') }}</button></th>
                  <th>Tecnici</th>
                  <th><button type="button" class="sort" (click)="sortJobsBy('status')">Stato {{ jobSortMarker('status') }}</button></th>
                </tr>
                <tr class="filters">
                  <th><input matInput [formControl]="jobCustomerFilter" placeholder="Cerca cliente"></th>
                  <th>
                    <input matInput [matDatepicker]="jobStartPicker" [formControl]="jobStartFilter" placeholder="Da" (click)="jobStartPicker.open()">
                    <mat-datepicker #jobStartPicker></mat-datepicker>
                  </th>
                  <th>
                    <input matInput [matDatepicker]="jobEndPicker" [formControl]="jobEndFilter" placeholder="A" (click)="jobEndPicker.open()">
                    <mat-datepicker #jobEndPicker></mat-datepicker>
                  </th>
                  <th><input matInput [formControl]="jobTechnicianFilter" placeholder="Cerca tecnico"></th>
                  <th><input matInput [formControl]="jobStatusFilter" placeholder="Cerca stato"></th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let job of sortedJobs()" (click)="openJobDetail(job)" (contextmenu)="openJobContextMenu($event, job)">
                  <td>{{ job.customerName }}</td>
                  <td>{{ job.scheduledStart ? (job.scheduledStart | date:'dd/MM/yyyy HH:mm') : 'Da pianificare' }}</td>
                  <td>{{ job.scheduledEnd ? (job.scheduledEnd | date:'dd/MM/yyyy HH:mm') : '-' }}</td>
                  <td>{{ techniciansLabel(job) }}</td>
                  <td><span class="request-status" [class.paid]="job.status === 'PAID'" [class.partial]="job.status === 'PARTIALLY_PAID'">{{ job.status }}</span></td>
                </tr>
              </tbody>
            </table>
          </div>
          <p *ngIf="jobs().length === 0" class="muted">Nessun lavoro pianificato.</p>
        </mat-card>
      </div>

      <div class="context-menu" *ngIf="jobContext() as ctx" [style.left.px]="ctx.x" [style.top.px]="ctx.y">
        <button type="button" *ngIf="ctx.request.status === 'SCHEDULED'" (click)="updateRequestStatus(ctx.job, 'COMPLETED')">Chiudi richiesta come completata</button>
        <button type="button" *ngIf="ctx.request.status === 'COMPLETED'" (click)="updateRequestStatus(ctx.job, 'PARTIALLY_PAID')">Segna pagata parzialmente</button>
        <button type="button" *ngIf="ctx.request.status === 'COMPLETED' || ctx.request.status === 'PARTIALLY_PAID'" (click)="updateRequestStatus(ctx.job, 'PAID')">Segna pagata</button>
        <button type="button" *ngIf="ctx.request.status !== 'SCHEDULED' && ctx.request.status !== 'COMPLETED' && ctx.request.status !== 'PARTIALLY_PAID'" disabled>Nessuna azione disponibile</button>
      </div>
    </section>
  `,
  styles: [`
    .page { display: grid; gap: 16px; }
    header { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    h1, h2 { margin: 0 0 10px; }
    .grid { display: grid; grid-template-columns: 1fr; gap: 16px; align-items: start; }
    mat-card { padding: 18px; border: 1px solid #d7e3f4; box-shadow: 0 10px 24px rgba(16, 56, 96, 0.08); }
    .table-wrap { overflow: auto; border: 1px solid #d7e3f1; border-radius: 10px; }
    table { width: 100%; border-collapse: collapse; background: #ffffff; }
    th, td { border-bottom: 1px solid #bccbe0; padding: 12px; text-align: left; vertical-align: top; }
    th { font-weight: 600; color: #ffffff; background: #325e90; }
    .sort { width: 100%; border: 0; background: transparent; color: inherit; font: inherit; font-weight: 700; text-align: left; cursor: pointer; }
    .filters th { padding: 8px; background: #f4f9ff; }
    .filters input { width: 100%; border: 1px solid #c8d8ee; border-radius: 14px; padding: 7px 10px; background: #ffffff; color: #243447; font: inherit; }
    tbody tr:nth-child(even) { background: #f1f6fd; }
    tbody tr:hover { background: #dbe9f9; cursor: pointer; }
    .priority { display: inline-block; min-width: 88px; padding: 4px 9px; border-radius: 999px; font-size: .78rem; font-weight: 800; text-align: center; }
    .priority-low { background: #e8f8ef; color: #17643a; }
    .priority-normal { background: #edf5ff; color: #1f4f85; }
    .priority-high { background: #fff2cc; color: #8a5a00; }
    .priority-emergency { background: #ffe1df; color: #b42318; }
    .request-status { display: inline-block; padding: 4px 9px; border-radius: 999px; background: #edf5ff; color: #1f4f85; font-size: .78rem; font-weight: 800; }
    .request-status.paid { background: #e8f8ef; color: #17643a; }
    .request-status.partial { background: #fff2cc; color: #8a5a00; }
    .context-menu { position: fixed; z-index: 2000; display: grid; min-width: 250px; border: 2px solid #476f9d; border-radius: 10px; background: #ffffff; box-shadow: 0 16px 32px rgba(12, 36, 66, 0.24); overflow: hidden; }
    .context-menu button { border: 0; background: #ffffff; padding: 11px 12px; text-align: left; cursor: pointer; font: inherit; }
    .context-menu button:hover:not(:disabled) { background: #dbe9f9; }
    .context-menu button:disabled { color: #7a8795; cursor: default; }
    .muted { color: #5f6b7a; }
    .plus { font-size: 1.4rem; line-height: 1; font-weight: 600; }
  `]
})
export class DispatchCalendarComponent implements OnInit {
  private readonly calendarApi = inject(CalendarApiService);
  private readonly jobsApi = inject(JobApiService);
  private readonly requestsApi = inject(RequestApiService);
  private readonly dialog = inject(MatDialog);
  private readonly fb = inject(FormBuilder);

  readonly unscheduled = signal<ServiceRequestResponse[]>([]);
  readonly technicians = signal<TechnicianSummary[]>([]);
  readonly jobs = signal<CalendarJob[]>([]);
  readonly requestSortKey = signal<RequestSortKey>('customerName');
  readonly requestSortDirection = signal<'asc' | 'desc'>('asc');
  readonly jobSortKey = signal<JobSortKey>('scheduledStart');
  readonly jobSortDirection = signal<'asc' | 'desc'>('asc');
  readonly jobContext = signal<JobContext>(null);
  readonly requestCustomerFilter = this.fb.nonNullable.control('');
  readonly requestTypeFilter = this.fb.nonNullable.control('');
  readonly requestPriorityFilter = this.fb.nonNullable.control('');
  readonly unscheduledStatusFilter = this.fb.nonNullable.control('');
  readonly requestLocationFilter = this.fb.nonNullable.control('');
  readonly jobCustomerFilter = this.fb.nonNullable.control('');
  readonly jobStartFilter = this.fb.control<Date | null>(null);
  readonly jobEndFilter = this.fb.control<Date | null>(null);
  readonly jobTechnicianFilter = this.fb.nonNullable.control('');
  readonly jobStatusFilter = this.fb.nonNullable.control('');
  readonly filterVersion = signal(0);
  readonly sortedUnscheduled = computed(() => {
    this.filterVersion();
    return [...this.unscheduled()]
      .filter((request) => this.matchesRequestFilters(request))
      .sort((a, b) => this.compareRequests(a, b));
  });
  readonly sortedJobs = computed(() => {
    this.filterVersion();
    return [...this.jobs()]
      .filter((job) => this.matchesJobFilters(job))
      .sort((a, b) => this.compareJobs(a, b));
  });

  ngOnInit(): void {
    const filterControls: Array<{ valueChanges: { subscribe: (callback: () => void) => unknown } }> = [
      this.requestCustomerFilter,
      this.requestTypeFilter,
      this.requestPriorityFilter,
      this.unscheduledStatusFilter,
      this.requestLocationFilter,
      this.jobCustomerFilter,
      this.jobStartFilter,
      this.jobEndFilter,
      this.jobTechnicianFilter,
      this.jobStatusFilter
    ];
    filterControls.forEach((control) => control.valueChanges.subscribe(() => this.filterVersion.update((value) => value + 1)));
    this.load();
    this.jobsApi.technicians().subscribe((technicians) => this.technicians.set(technicians));
  }

  load(): void {
    this.calendarApi.unscheduled().subscribe((requests) => this.unscheduled.set(requests));
    this.jobsApi.list().subscribe((jobs) => this.jobs.set(jobs));
  }

  @HostListener('document:click')
  closeContextMenus(): void {
    this.jobContext.set(null);
  }

  openScheduleModal(): void {
    this.openScheduleDialog();
  }

  openScheduleForRequest(event: MouseEvent, request: ServiceRequestResponse): void {
    event.preventDefault();
    event.stopPropagation();
    this.openScheduleDialog(request.id);
  }

  private openScheduleDialog(initialRequestId: number | null = null): void {
    const dialogRef = this.dialog.open(ScheduleDialogComponent, {
      width: '680px',
      maxWidth: '96vw',
      data: { requests: this.unscheduled(), technicians: this.technicians(), initialRequestId }
    });
    dialogRef.afterClosed().subscribe((created) => {
      if (created) {
        this.load();
      }
    });
  }

  openRequestDetail(request: ServiceRequestResponse): void {
    this.dialog.open(RequestDetailDialogComponent, {
      width: '620px',
      maxWidth: '96vw',
      data: request
    });
  }

  openJobDetail(job: CalendarJob): void {
    this.dialog.open(JobDetailDialogComponent, {
      width: '680px',
      maxWidth: '96vw',
      data: job
    });
  }

  techniciansLabel(job: CalendarJob): string {
    if (!job.technicians.length) {
      return '-';
    }
    return job.technicians.map((technician) => `${technician.name} (${technician.seniority})`).join(', ');
  }

  sortRequestsBy(key: RequestSortKey): void {
    if (this.requestSortKey() === key) {
      this.requestSortDirection.update((direction) => direction === 'asc' ? 'desc' : 'asc');
      return;
    }
    this.requestSortKey.set(key);
    this.requestSortDirection.set('asc');
  }

  sortJobsBy(key: JobSortKey): void {
    if (this.jobSortKey() === key) {
      this.jobSortDirection.update((direction) => direction === 'asc' ? 'desc' : 'asc');
      return;
    }
    this.jobSortKey.set(key);
    this.jobSortDirection.set('asc');
  }

  requestSortMarker(key: RequestSortKey): string {
    return this.requestSortKey() === key ? (this.requestSortDirection() === 'asc' ? '▲' : '▼') : '';
  }

  jobSortMarker(key: JobSortKey): string {
    return this.jobSortKey() === key ? (this.jobSortDirection() === 'asc' ? '▲' : '▼') : '';
  }

  priorityClass(priority: ServiceRequestPriority): string {
    return `priority-${priority.toLowerCase().replace('_', '-')}`;
  }

  openJobContextMenu(event: MouseEvent, job: CalendarJob): void {
    event.preventDefault();
    event.stopPropagation();
    this.requestsApi.detail(job.serviceRequestId).subscribe((request) => {
      this.jobContext.set({ job, request, x: event.clientX, y: event.clientY });
    });
  }

  updateRequestStatus(job: CalendarJob, status: ServiceRequestStatus): void {
    this.jobContext.set(null);
    this.requestsApi.updateStatus(job.serviceRequestId, status).subscribe(() => this.load());
  }

  private compareRequests(a: ServiceRequestResponse, b: ServiceRequestResponse): number {
    const key = this.requestSortKey();
    const priorityOrder: Record<ServiceRequestPriority, number> = { LOW: 1, NORMAL: 2, HIGH: 3, EMERGENCY: 4 };
    const left = key === 'priority' ? priorityOrder[a.priority] : (a[key] ?? '');
    const right = key === 'priority' ? priorityOrder[b.priority] : (b[key] ?? '');
    const result = typeof left === 'number' && typeof right === 'number' ? left - right : String(left).localeCompare(String(right));
    return this.requestSortDirection() === 'asc' ? result : -result;
  }

  private compareJobs(a: CalendarJob, b: CalendarJob): number {
    const key = this.jobSortKey();
    const result = String(a[key] ?? '').localeCompare(String(b[key] ?? ''));
    return this.jobSortDirection() === 'asc' ? result : -result;
  }

  private matchesRequestFilters(request: ServiceRequestResponse): boolean {
    return this.includes(request.customerName, this.requestCustomerFilter.value)
      && this.includes(request.type, this.requestTypeFilter.value)
      && this.includes(request.priority, this.requestPriorityFilter.value)
      && this.includes(request.status, this.unscheduledStatusFilter.value)
      && this.includes(request.location, this.requestLocationFilter.value);
  }

  private matchesJobFilters(job: CalendarJob): boolean {
    const start = this.startOfDay(this.jobStartFilter.value);
    const end = this.endOfDay(this.jobEndFilter.value);
    const jobStart = this.timestamp(job.scheduledStart);
    const jobEnd = this.timestamp(job.scheduledEnd ?? job.scheduledStart);
    return this.includes(job.customerName, this.jobCustomerFilter.value)
      && (!start || (jobStart != null && jobStart >= start))
      && (!end || (jobEnd != null && jobEnd <= end))
      && this.includes(this.techniciansLabel(job), this.jobTechnicianFilter.value)
      && this.includes(job.status, this.jobStatusFilter.value);
  }

  private includes(value: string, filter: string): boolean {
    const needle = filter.trim().toLowerCase();
    return !needle || value.toLowerCase().includes(needle);
  }

  private timestamp(value: string | null | undefined): number | null {
    return value ? new Date(value).getTime() : null;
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

@Component({
  selector: 'hd-schedule-dialog',
  standalone: true,
  imports: [NgFor, NgIf, ReactiveFormsModule, MatButtonModule, MatDatepickerModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <h2 mat-dialog-title>Pianifica richiesta</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form">
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Tipo</th>
                <th>Priorita</th>
                <th>Indirizzo</th>
              </tr>
              <tr class="filters">
                <th><input matInput formControlName="customerFilter" placeholder="Cerca cliente"></th>
                <th></th>
                <th></th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let request of filteredRequests()"
                  (click)="selectRequest(request.id)"
                  [class.selected]="form.controls.requestId.value === request.id">
                <td>{{ request.customerName }}</td>
                <td>{{ request.type }}</td>
                <td>{{ request.priority }}</td>
                <td>{{ request.location }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <mat-form-field appearance="outline">
          <mat-label>Tecnici</mat-label>
          <mat-select formControlName="technicianIds" multiple>
            <mat-option *ngFor="let technician of data.technicians" [value]="technician.id">
              {{ technician.name }} ({{ technician.seniority }})
            </mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Data inizio</mat-label>
          <input matInput [matDatepicker]="startDatePicker" formControlName="scheduledStartDate">
          <mat-datepicker-toggle matIconSuffix [for]="startDatePicker"></mat-datepicker-toggle>
          <mat-datepicker #startDatePicker></mat-datepicker>
        </mat-form-field>
        <div class="time-row">
          <mat-form-field appearance="outline">
            <mat-label>Ora inizio</mat-label>
            <input matInput type="number" min="0" max="23" formControlName="scheduledStartHour">
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Minuti inizio</mat-label>
            <input matInput type="number" min="0" max="59" formControlName="scheduledStartMinute">
          </mat-form-field>
        </div>
        <mat-form-field appearance="outline">
          <mat-label>Data fine</mat-label>
          <input matInput [matDatepicker]="endDatePicker" formControlName="scheduledEndDate">
          <mat-datepicker-toggle matIconSuffix [for]="endDatePicker"></mat-datepicker-toggle>
          <mat-datepicker #endDatePicker></mat-datepicker>
        </mat-form-field>
        <div class="time-row">
          <mat-form-field appearance="outline">
            <mat-label>Ora fine</mat-label>
            <input matInput type="number" min="0" max="23" formControlName="scheduledEndHour">
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Minuti fine</mat-label>
            <input matInput type="number" min="0" max="59" formControlName="scheduledEndMinute">
          </mat-form-field>
        </div>
        <p class="error" *ngIf="error()">{{ error() }}</p>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" (click)="close()">Annulla</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="form.invalid || loading()">Pianifica</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .form { display: grid; gap: 10px; padding-top: 8px; }
    .time-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .table-wrap { overflow: auto; border: 1px solid #d7e3f1; border-radius: 10px; }
    table { width: 100%; border-collapse: collapse; background: #ffffff; }
    th, td { border-bottom: 1px solid #bccbe0; padding: 10px; text-align: left; vertical-align: top; }
    th { font-weight: 600; color: #ffffff; background: #325e90; }
    tbody tr:nth-child(even) { background: #f1f6fd; }
    tbody tr:hover { background: #dbe9f9; cursor: pointer; }
    tbody tr.selected { background: #cfe1f6; }
    .filters th { padding: 8px; background: #274f7d; }
    .filters input { width: 100%; border: 1px solid #aac2df; border-radius: 14px; padding: 7px 10px; font: inherit; color: #10243b; background: #ffffff; }
    .error { color: #b00020; margin: 0; }
  `]
})
export class ScheduleDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(CalendarApiService);
  private readonly dialogRef = inject(MatDialogRef<ScheduleDialogComponent, boolean>);
  readonly data = inject(MAT_DIALOG_DATA) as { requests: ServiceRequestResponse[]; technicians: TechnicianSummary[]; initialRequestId: number | null };
  readonly loading = signal(false);
  readonly error = signal('');

  readonly form = this.fb.group({
    requestId: this.fb.control<number | null>(null, Validators.required),
    customerFilter: this.fb.nonNullable.control(''),
    technicianIds: this.fb.nonNullable.control<number[]>([], Validators.required),
    scheduledStartDate: this.fb.control<Date | null>(null, Validators.required),
    scheduledStartHour: this.fb.nonNullable.control(9),
    scheduledStartMinute: this.fb.nonNullable.control(0),
    scheduledEndDate: this.fb.control<Date | null>(null, Validators.required),
    scheduledEndHour: this.fb.nonNullable.control(17),
    scheduledEndMinute: this.fb.nonNullable.control(0)
  });

  constructor() {
    if (this.data.initialRequestId !== null) {
      this.form.controls.requestId.setValue(this.data.initialRequestId);
    }
  }

  filteredRequests(): ServiceRequestResponse[] {
    const query = (this.form.controls.customerFilter.value ?? '').trim().toLowerCase();
    if (!query) {
      return this.data.requests;
    }
    return this.data.requests.filter((request) => request.customerName.toLowerCase().includes(query));
  }

  selectRequest(id: number): void {
    this.form.controls.requestId.setValue(id);
  }

  close(): void {
    this.dialogRef.close(false);
  }

  save(): void {
    if (this.form.invalid) {
      return;
    }
    const raw = this.form.getRawValue();
    if (!raw.technicianIds.length) {
      this.error.set('Seleziona almeno un tecnico.');
      return;
    }
    this.loading.set(true);
    this.error.set('');
    this.api.schedule(raw.requestId as number, {
      technicianIds: raw.technicianIds,
      scheduledStart: this.datetimeIso(raw.scheduledStartDate, raw.scheduledStartHour, raw.scheduledStartMinute) as string,
      scheduledEnd: this.datetimeIso(raw.scheduledEndDate, raw.scheduledEndHour, raw.scheduledEndMinute) as string
    }).subscribe({
      next: () => this.dialogRef.close(true),
      error: () => {
        this.error.set('Pianificazione fallita. Verifica orari e tecnici selezionati.');
        this.loading.set(false);
      }
    });
  }

  private datetimeIso(date: Date | string | null | undefined, hour: number, minute: number): string | null {
    if (!date) {
      return null;
    }
    const value = typeof date === 'string' ? new Date(date) : new Date(date);
    value.setHours(Math.max(0, Math.min(23, Number(hour) || 0)), Math.max(0, Math.min(59, Number(minute) || 0)), 0, 0);
    return value.toISOString();
  }
}

@Component({
  selector: 'hd-request-detail-dialog',
  standalone: true,
  imports: [DatePipe, MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>Dettaglio richiesta #{{ data.id }}</h2>
    <mat-dialog-content class="content">
      <p><strong>Cliente:</strong> {{ data.customerName }}</p>
      <p><strong>Tipo:</strong> {{ data.type }}</p>
      <p><strong>Priorita:</strong> {{ data.priority }}</p>
      <p><strong>Stato:</strong> {{ data.status }}</p>
      <p><strong>Canale:</strong> {{ data.sourceChannel }}</p>
      <p><strong>Indirizzo:</strong> {{ data.location }}</p>
      <p><strong>Descrizione:</strong> {{ data.description }}</p>
      <p><strong>Preferenza:</strong> {{ data.preferredAppointmentAt ? (data.preferredAppointmentAt | date:'dd/MM/yyyy HH:mm') : '-' }}</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Chiudi</button>
    </mat-dialog-actions>
  `,
  styles: ['.content p { margin: 0 0 8px; }']
})
export class RequestDetailDialogComponent {
  readonly data = inject(MAT_DIALOG_DATA) as ServiceRequestResponse;
}

@Component({
  selector: 'hd-job-detail-dialog',
  standalone: true,
  imports: [DatePipe, MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>Dettaglio lavoro #{{ data.id }}</h2>
    <mat-dialog-content class="content">
      <p><strong>Cliente:</strong> {{ data.customerName }}</p>
      <p><strong>Inizio:</strong> {{ data.scheduledStart ? (data.scheduledStart | date:'dd/MM/yyyy HH:mm') : 'Da pianificare' }}</p>
      <p><strong>Fine:</strong> {{ data.scheduledEnd ? (data.scheduledEnd | date:'dd/MM/yyyy HH:mm') : '-' }}</p>
      <p><strong>Stato:</strong> {{ data.status }}</p>
      <p><strong>Tecnici:</strong> {{ technicians() }}</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Chiudi</button>
    </mat-dialog-actions>
  `,
  styles: ['.content p { margin: 0 0 8px; }']
})
export class JobDetailDialogComponent {
  readonly data = inject(MAT_DIALOG_DATA) as CalendarJob;

  technicians(): string {
    if (!this.data.technicians.length) {
      return '-';
    }
    return this.data.technicians.map((technician) => `${technician.name} (${technician.seniority})`).join(', ');
  }
}
