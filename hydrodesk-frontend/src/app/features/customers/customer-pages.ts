import { Component, HostListener, OnInit, inject, signal } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { CustomerApiService, CustomerRequest, CustomerSummary } from './customer-api.service';
import { JobApiService } from '../jobs/job-api.service';
import { RequestApiService, ServiceRequestCreate, ServiceRequestPriority, ServiceRequestType } from '../requests/request-api.service';

type ContextState = {
  customer: CustomerSummary;
  x: number;
  y: number;
} | null;

@Component({
  selector: 'hd-customer-pages',
  standalone: true,
  imports: [
    NgFor,
    NgIf,
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatInputModule
  ],
  template: `
    <section class="page">
      <header>
        <h1>Clienti</h1>
        <button mat-mini-fab color="primary" type="button" (click)="openCreateModal()" aria-label="Nuovo cliente">
          <span class="plus">+</span>
        </button>
      </header>

      <mat-card>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nome</th>
                <th>Telefono</th>
                <th>Email</th>
                <th>Indirizzo</th>
                <th>Stato</th>
              </tr>
              <tr class="filters">
                <th><input matInput [formControl]="nameFilter" (input)="applyFilters()" placeholder="Cerca nome"></th>
                <th></th>
                <th><input matInput [formControl]="emailFilter" (input)="applyFilters()" placeholder="Cerca email"></th>
                <th></th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr class="row"
                  *ngFor="let customer of customers()"
                  (click)="openRecentJobs(customer)"
                  (contextmenu)="openContextMenu($event, customer)">
                <td>{{ displayName(customer) }}</td>
                <td>{{ customer.phone }}</td>
                <td>{{ customer.email || '-' }}</td>
                <td>{{ customer.address || '-' }}</td>
                <td>{{ customer.status }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p *ngIf="customers().length === 0" class="muted">Nessun cliente trovato.</p>
        <div class="pager">
          <button mat-stroked-button type="button" (click)="previous()" [disabled]="page() === 0">Precedente</button>
          <span>Pagina {{ page() + 1 }} / {{ totalPages() }}</span>
          <button mat-stroked-button type="button" (click)="next()" [disabled]="page() + 1 >= totalPages()">Successiva</button>
        </div>
      </mat-card>

      <div class="context-menu" *ngIf="contextMenu() as ctx" [style.left.px]="ctx.x" [style.top.px]="ctx.y">
        <button type="button" (click)="openRecentJobs(ctx.customer)">Visualizza ultimi lavori</button>
        <button type="button" (click)="openRequestModal(ctx.customer)">Nuova richiesta</button>
      </div>
    </section>
  `,
  styles: [`
    .page { display: grid; gap: 16px; position: relative; }
    header { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    h1, h2, h3 { margin: 0 0 10px; }
    mat-card { padding: 18px; border: 1px solid #d7e3f4; box-shadow: 0 10px 24px rgba(16, 56, 96, 0.08); }
    .table-wrap { overflow: auto; border: 1px solid #d7e3f1; border-radius: 10px; }
    table { width: 100%; border-collapse: collapse; background: #ffffff; }
    th, td { border-bottom: 1px solid #bccbe0; padding: 12px; text-align: left; vertical-align: top; }
    th { font-weight: 600; color: #ffffff; background: #325e90; }
    tbody tr:nth-child(even) { background: #f1f6fd; }
    tbody tr:hover { background: #dbe9f9; }
    .filters th { padding: 8px; background: #f4f9ff; }
    .filters input { width: 100%; border: 1px solid #c8d8ee; border-radius: 14px; padding: 7px 10px; font: inherit; }
    .row { cursor: pointer; }
    .pager { display: flex; align-items: center; justify-content: flex-end; gap: 10px; margin-top: 14px; }
    .warning { margin: 8px 0; padding: 8px 10px; border-left: 4px solid #c77900; background: #fff7e6; }
    .muted { color: #5f6b7a; }
    .plus { font-size: 1.4rem; line-height: 1; font-weight: 600; }
    .context-menu {
      position: fixed;
      z-index: 2000;
      display: grid;
      min-width: 220px;
      border: 1px solid #c8d8ee;
      border-radius: 8px;
      background: #ffffff;
      box-shadow: 0 16px 32px rgba(12, 36, 66, 0.2);
      overflow: hidden;
    }
    .context-menu button {
      border: 0;
      background: #ffffff;
      padding: 10px 12px;
      text-align: left;
      cursor: pointer;
      font: inherit;
    }
    .context-menu button:hover { background: #edf5ff; }
  `]
})
export class CustomerPagesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly customersApi = inject(CustomerApiService);
  private readonly jobsApi = inject(JobApiService);
  private readonly dialog = inject(MatDialog);

  readonly customers = signal<CustomerSummary[]>([]);
  readonly page = signal(0);
  readonly size = signal(20);
  readonly totalPages = signal(1);
  readonly contextMenu = signal<ContextState>(null);

  readonly nameFilter = this.fb.nonNullable.control('');
  readonly emailFilter = this.fb.nonNullable.control('');

  ngOnInit(): void {
    this.load();
  }

  @HostListener('document:click')
  closeContextMenu(): void {
    this.contextMenu.set(null);
  }

  load(): void {
    const query = `${this.nameFilter.value ?? ''} ${this.emailFilter.value ?? ''}`.trim();
    this.customersApi.list(this.page(), this.size(), query).subscribe((response) => {
      this.customers.set(response.content);
      this.totalPages.set(Math.max(response.totalPages, 1));
    });
  }

  applyFilters(): void {
    this.page.set(0);
    this.load();
  }

  openCreateModal(): void {
    const dialogRef = this.dialog.open(CreateCustomerDialogComponent, { width: '640px', maxWidth: '96vw' });
    dialogRef.afterClosed().subscribe((created) => {
      if (!created) {
        return;
      }
      this.page.set(0);
      this.load();
    });
  }

  openContextMenu(event: MouseEvent, customer: CustomerSummary): void {
    event.preventDefault();
    this.contextMenu.set({ customer, x: event.clientX, y: event.clientY });
  }

  openRecentJobs(customer: CustomerSummary): void {
    this.contextMenu.set(null);
    this.jobsApi.list().subscribe((jobs) => {
      const latest = jobs
        .filter((job) => job.customerId === customer.id)
        .sort((a, b) => this.jobTime(b.scheduledStart) - this.jobTime(a.scheduledStart))
        .slice(0, 8);
      this.dialog.open(RecentJobsDialogComponent, {
        width: '1120px',
        maxWidth: '96vw',
        data: { customerName: this.displayName(customer), jobs: latest }
      });
    });
  }

  openRequestModal(customer: CustomerSummary): void {
    this.contextMenu.set(null);
    const dialogRef = this.dialog.open(CreateCustomerRequestDialogComponent, {
      width: '640px',
      maxWidth: '96vw',
      data: { customer }
    });
    dialogRef.afterClosed().subscribe((created) => {
      if (created) {
        this.load();
      }
    });
  }

  previous(): void {
    if (this.page() === 0) {
      return;
    }
    this.page.update((value) => value - 1);
    this.load();
  }

  next(): void {
    if (this.page() + 1 >= this.totalPages()) {
      return;
    }
    this.page.update((value) => value + 1);
    this.load();
  }

  displayName(customer: Pick<CustomerSummary, 'id' | 'companyName' | 'fullName'>): string {
    return customer.companyName || customer.fullName || `Cliente #${customer.id}`;
  }

  private jobTime(value: string | null): number {
    return value ? new Date(value).getTime() : Number.NEGATIVE_INFINITY;
  }
}

@Component({
  selector: 'hd-create-customer-dialog',
  standalone: true,
  imports: [NgIf, ReactiveFormsModule, MatButtonModule, MatDatepickerModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <h2 mat-dialog-title>Nuovo cliente</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form">
        <mat-form-field appearance="outline">
          <mat-label>Tipo</mat-label>
          <mat-select formControlName="type">
            <mat-option value="RESIDENTIAL">Residenziale</mat-option>
            <mat-option value="BUSINESS">Business</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Nome completo</mat-label>
          <input matInput formControlName="fullName">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Ragione sociale</mat-label>
          <input matInput formControlName="companyName">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Telefono</mat-label>
          <input matInput formControlName="phone">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Email</mat-label>
          <input matInput formControlName="email">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Codice fiscale</mat-label>
          <input matInput formControlName="taxCode">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Partita IVA</mat-label>
          <input matInput formControlName="vatNumber">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Indirizzo</mat-label>
          <input matInput formControlName="address">
        </mat-form-field>
        <p class="error" *ngIf="error()">{{ error() }}</p>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" (click)="close()">Annulla</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="form.invalid || !hasName() || loading()">Crea</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .form { display: grid; gap: 10px; padding-top: 8px; }
    .error { color: #b00020; margin: 0; }
  `]
})
export class CreateCustomerDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly customersApi = inject(CustomerApiService);
  private readonly dialogRef = inject(MatDialogRef<CreateCustomerDialogComponent, boolean>);

  readonly loading = signal(false);
  readonly error = signal('');
  readonly form = this.fb.group({
    type: this.fb.nonNullable.control<'RESIDENTIAL' | 'BUSINESS'>('RESIDENTIAL'),
    fullName: this.fb.control<string | null>(''),
    companyName: this.fb.control<string | null>(''),
    taxCode: this.fb.control<string | null>(''),
    vatNumber: this.fb.control<string | null>(''),
    phone: this.fb.nonNullable.control('', Validators.required),
    whatsappPhone: this.fb.control<string | null>(''),
    email: this.fb.control<string | null>(''),
    address: this.fb.control<string | null>(''),
    notes: this.fb.control<string | null>(''),
    status: this.fb.nonNullable.control<'ACTIVE' | 'INACTIVE'>('ACTIVE')
  });

  close(): void {
    this.dialogRef.close(false);
  }

  hasName(): boolean {
    const value = this.form.getRawValue();
    return Boolean(value.fullName?.trim() || value.companyName?.trim());
  }

  save(): void {
    if (this.form.invalid || !this.hasName()) {
      return;
    }
    this.loading.set(true);
    this.error.set('');
    this.customersApi.create(this.form.getRawValue() as CustomerRequest).subscribe({
      next: () => this.dialogRef.close(true),
      error: () => {
        this.error.set('Cliente non creato. Verifica i campi obbligatori.');
        this.loading.set(false);
      }
    });
  }
}

@Component({
  selector: 'hd-recent-jobs-dialog',
  standalone: true,
  imports: [DatePipe, NgFor, NgIf, MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>Ultimi lavori - {{ data.customerName }}</h2>
    <mat-dialog-content>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Tipo</th>
              <th>Inizio</th>
              <th>Fine</th>
              <th>Stato</th>
              <th>Installazione</th>
              <th>Tecnici</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let job of data.jobs">
              <td>{{ job.id }}</td>
              <td>{{ job.requestType }}</td>
              <td>{{ job.scheduledStart ? (job.scheduledStart | date:'dd/MM/yyyy HH:mm') : 'Da pianificare' }}</td>
              <td>{{ job.scheduledEnd ? (job.scheduledEnd | date:'dd/MM/yyyy HH:mm') : '-' }}</td>
              <td><span class="badge" [class.paid]="job.status === 'PAID'" [class.partial]="job.status === 'PARTIALLY_PAID'">{{ job.status }}</span></td>
              <td>{{ job.installationId ? ('#' + job.installationId) : '-' }}</td>
              <td>{{ technicians(job) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p *ngIf="!data.jobs.length" class="muted">Nessun lavoro disponibile.</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Chiudi</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .table-wrap { width: 100%; overflow: auto; border: 1px solid #d7e3f1; border-radius: 10px; }
    table { width: 100%; min-width: 1080px; table-layout: fixed; border-collapse: collapse; }
    th, td { border-bottom: 1px solid #e2eaf5; padding: 10px; text-align: left; }
    th:nth-child(1), td:nth-child(1) { width: 70px; }
    th:nth-child(2), td:nth-child(2) { width: 13%; }
    th:nth-child(3), td:nth-child(3),
    th:nth-child(4), td:nth-child(4) { width: 16%; }
    th:nth-child(5), td:nth-child(5) { width: 15%; }
    th:nth-child(6), td:nth-child(6) { width: 110px; }
    th:nth-child(7), td:nth-child(7) { width: auto; }
    th { background: #eaf3ff; color: #1f3d63; }
    .badge { display: inline-block; padding: 4px 9px; border-radius: 999px; background: #edf5ff; color: #1f4f85; font-size: .78rem; font-weight: 800; }
    .badge.work { background: #e8f1fb; color: #314f6f; }
    .badge.paid { background: #e8f8ef; color: #17643a; }
    .badge.partial { background: #fff2cc; color: #8a5a00; }
    .muted { color: #5f6b7a; }
  `]
})
export class RecentJobsDialogComponent {
  readonly data = inject(MAT_DIALOG_DATA) as {
    customerName: string;
    jobs: Array<{
      id: number;
      installationId: number | null;
      requestType: string;
      scheduledStart: string | null;
      scheduledEnd: string | null;
      status: string;
      technicians: Array<{ name: string; seniority: string }>;
    }>;
  };

  technicians(job: { technicians: Array<{ name: string; seniority: string }> }): string {
    if (!job.technicians.length) {
      return '-';
    }
    return job.technicians.map((technician) => `${technician.name} (${technician.seniority})`).join(', ');
  }
}

@Component({
  selector: 'hd-create-customer-request-dialog',
  standalone: true,
  imports: [NgIf, ReactiveFormsModule, MatButtonModule, MatDatepickerModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <h2 mat-dialog-title>Nuova richiesta - {{ displayCustomer() }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form">
        <mat-form-field appearance="outline">
          <mat-label>Tipo</mat-label>
          <mat-select formControlName="type">
            <mat-option value="MAINTENANCE">Manutenzione</mat-option>
            <mat-option value="REPAIR">Riparazione</mat-option>
            <mat-option value="INSTALLATION">Installazione</mat-option>
            <mat-option value="RENOVATION">Ristrutturazione</mat-option>
            <mat-option value="EMERGENCY">Emergenza</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Priorita</mat-label>
          <mat-select formControlName="priority">
            <mat-option value="LOW">Bassa</mat-option>
            <mat-option value="NORMAL">Normale</mat-option>
            <mat-option value="HIGH">Alta</mat-option>
            <mat-option value="EMERGENCY">Emergenza</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Canale</mat-label>
          <mat-select formControlName="sourceChannel">
            <mat-option value="PHONE">Telefono</mat-option>
            <mat-option value="OFFICE">Ufficio</mat-option>
            <mat-option value="WEB">Web</mat-option>
            <mat-option value="WHATSAPP">WhatsApp</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Indirizzo intervento</mat-label>
          <input matInput formControlName="location">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Data preferita</mat-label>
          <input matInput [matDatepicker]="preferredDatePicker" formControlName="preferredAppointmentDate">
          <mat-datepicker-toggle matIconSuffix [for]="preferredDatePicker"></mat-datepicker-toggle>
          <mat-datepicker #preferredDatePicker></mat-datepicker>
        </mat-form-field>
        <div class="time-row">
          <mat-form-field appearance="outline">
            <mat-label>Ora</mat-label>
            <input matInput type="number" min="0" max="23" formControlName="preferredHour">
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Minuti</mat-label>
            <input matInput type="number" min="0" max="59" formControlName="preferredMinute">
          </mat-form-field>
        </div>
        <mat-form-field appearance="outline">
          <mat-label>Descrizione</mat-label>
          <textarea matInput rows="4" formControlName="description"></textarea>
        </mat-form-field>
        <p class="error" *ngIf="error()">{{ error() }}</p>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" (click)="close()">Annulla</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="form.invalid || loading()">Crea</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .form { display: grid; gap: 10px; padding-top: 8px; }
    .time-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .error { color: #b00020; margin: 0; }
  `]
})
export class CreateCustomerRequestDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly requestsApi = inject(RequestApiService);
  private readonly dialogRef = inject(MatDialogRef<CreateCustomerRequestDialogComponent, boolean>);
  readonly data = inject(MAT_DIALOG_DATA) as { customer: CustomerSummary };
  readonly loading = signal(false);
  readonly error = signal('');

  readonly form = this.fb.group({
    location: this.fb.nonNullable.control(this.data.customer.address ?? '', Validators.required),
    type: this.fb.nonNullable.control<ServiceRequestType>('MAINTENANCE'),
    description: this.fb.nonNullable.control('', Validators.required),
    priority: this.fb.control<ServiceRequestPriority | null>('NORMAL'),
    sourceChannel: this.fb.nonNullable.control<'PHONE' | 'OFFICE' | 'WEB' | 'WHATSAPP'>('PHONE'),
    preferredAppointmentDate: this.fb.control<Date | null>(null),
    preferredHour: this.fb.nonNullable.control(9),
    preferredMinute: this.fb.nonNullable.control(0)
  });

  constructor() {
    this.form.controls.type.valueChanges.subscribe((type) => {
      if (type === 'EMERGENCY') {
        this.form.controls.priority.setValue('EMERGENCY');
      } else if (this.form.controls.priority.value === 'EMERGENCY') {
        this.form.controls.priority.setValue('NORMAL');
      }
    });
  }

  close(): void {
    this.dialogRef.close(false);
  }

  save(): void {
    if (this.form.invalid) {
      return;
    }
    const raw = this.form.getRawValue();
    const payload: ServiceRequestCreate = {
      customerId: this.data.customer.id,
      installationId: null,
      location: raw.location.trim(),
      type: raw.type,
      description: raw.description.trim(),
      priority: raw.priority ?? null,
      sourceChannel: raw.sourceChannel,
      preferredAppointmentAt: this.appointmentIso(raw.preferredAppointmentDate, raw.preferredHour, raw.preferredMinute)
    };
    this.loading.set(true);
    this.error.set('');
    this.requestsApi.create(payload).subscribe({
      next: () => this.dialogRef.close(true),
      error: () => {
        this.error.set('Richiesta non creata. Verifica i campi obbligatori.');
        this.loading.set(false);
      }
    });
  }

  displayCustomer(): string {
    return this.data.customer.companyName || this.data.customer.fullName || `Cliente #${this.data.customer.id}`;
  }

  private appointmentIso(date: Date | string | null | undefined, hour: number, minute: number): string | null {
    if (!date) {
      return null;
    }
    const value = typeof date === 'string' ? new Date(date) : new Date(date);
    value.setHours(Math.max(0, Math.min(23, Number(hour) || 0)), Math.max(0, Math.min(59, Number(minute) || 0)), 0, 0);
    return value.toISOString();
  }
}
