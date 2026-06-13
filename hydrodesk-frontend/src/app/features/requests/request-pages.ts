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
import { CustomerApiService, CustomerSummary } from '../customers/customer-api.service';
import {
  RequestApiService,
  ServiceRequestCreate,
  ServiceRequestPriority,
  ServiceRequestResponse,
  ServiceRequestStatus,
  ServiceRequestType
} from './request-api.service';

type CreateRequestDialogData = {
  customers: CustomerSummary[];
};

type SortKey = 'customerName' | 'type' | 'priority' | 'sourceChannel' | 'status' | 'location' | 'preferredAppointmentAt';

type ContextState = {
  request: ServiceRequestResponse;
  x: number;
  y: number;
} | null;

@Component({
  selector: 'hd-request-pages',
  standalone: true,
  imports: [DatePipe, NgFor, NgIf, ReactiveFormsModule, MatButtonModule, MatCardModule, MatInputModule],
  template: `
    <section class="page">
      <header>
        <h1>Richieste di intervento</h1>
        <button mat-mini-fab color="primary" type="button" (click)="openCreateModal()" aria-label="Nuova richiesta">
          <span class="plus">+</span>
        </button>
      </header>

      <mat-card>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th><button type="button" class="sort" (click)="sortBy('customerName')">Cliente {{ sortMarker('customerName') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('type')">Tipo {{ sortMarker('type') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('priority')">Priorita {{ sortMarker('priority') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('sourceChannel')">Canale {{ sortMarker('sourceChannel') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('status')">Stato {{ sortMarker('status') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('location')">Indirizzo {{ sortMarker('location') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('preferredAppointmentAt')">Preferenza {{ sortMarker('preferredAppointmentAt') }}</button></th>
              </tr>
              <tr class="filters">
                <th><input matInput [formControl]="customerFilter" placeholder="Cerca cliente"></th>
                <th>
                  <select [formControl]="typeFilter">
                    <option value="">Tutti</option>
                    <option value="MAINTENANCE">MAINTENANCE</option>
                    <option value="REPAIR">REPAIR</option>
                    <option value="INSTALLATION">INSTALLATION</option>
                    <option value="RENOVATION">RENOVATION</option>
                    <option value="EMERGENCY">EMERGENCY</option>
                  </select>
                </th>
                <th>
                  <select [formControl]="priorityFilter">
                    <option value="">Tutte</option>
                    <option value="LOW">LOW</option>
                    <option value="NORMAL">NORMAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="EMERGENCY">EMERGENCY</option>
                  </select>
                </th>
                <th><input matInput [formControl]="channelFilter" placeholder="Cerca canale"></th>
                <th><input matInput [formControl]="statusFilter" placeholder="Cerca stato"></th>
                <th><input matInput [formControl]="locationFilter" placeholder="Cerca indirizzo"></th>
                <th><input matInput [formControl]="preferredFilter" placeholder="Cerca data"></th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let request of sortedRequests()" (contextmenu)="openContextMenu($event, request)">
                <td>{{ request.customerName }}</td>
                <td>{{ request.type }}</td>
                <td><span class="priority {{ priorityClass(request.priority) }}">{{ request.priority }}</span></td>
                <td>{{ request.sourceChannel }}</td>
                <td><span class="status">{{ request.status }}</span></td>
                <td>{{ request.location }}</td>
                <td>{{ request.preferredAppointmentAt ? (request.preferredAppointmentAt | date:'dd/MM/yyyy HH:mm') : '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p *ngIf="sortedRequests().length === 0" class="muted">Nessuna richiesta presente.</p>
        <div class="pager">
          <button mat-stroked-button type="button" (click)="previous()" [disabled]="page() === 0">Precedente</button>
          <span>Pagina {{ page() + 1 }} / {{ totalPages() }}</span>
          <button mat-stroked-button type="button" (click)="next()" [disabled]="page() + 1 >= totalPages()">Successiva</button>
        </div>
      </mat-card>

      <div class="context-menu" *ngIf="contextMenu() as ctx" [style.left.px]="ctx.x" [style.top.px]="ctx.y">
        <button type="button" *ngIf="ctx.request.status === 'RECEIVED'" (click)="updateStatus(ctx.request, 'SURVEY_DONE')">Sopralluogo effettuato</button>
        <button type="button" *ngIf="ctx.request.status === 'RECEIVED' || ctx.request.status === 'SURVEY_DONE'" (click)="updateStatus(ctx.request, 'QUOTE_SENT')">Preventivo inviato</button>
        <button type="button" *ngIf="ctx.request.status === 'QUOTE_SENT'" (click)="updateStatus(ctx.request, 'QUOTE_ACCEPTED')">Preventivo accettato</button>
        <button type="button" *ngIf="ctx.request.status === 'QUOTE_SENT' || ctx.request.status === 'QUOTE_ACCEPTED' || ctx.request.status === 'TO_SCHEDULE'" (click)="updateStatus(ctx.request, 'REFUSED_BY_CLIENT')">Rifiutata dal cliente</button>
        <button type="button" *ngIf="ctx.request.status === 'QUOTE_SENT' || ctx.request.status === 'QUOTE_ACCEPTED' || ctx.request.status === 'TO_SCHEDULE'" (click)="updateStatus(ctx.request, 'REFUSED_BY_US')">Rifiutata da noi</button>
        <button type="button" *ngIf="ctx.request.status === 'REFUSED_BY_CLIENT' || ctx.request.status === 'REFUSED_BY_US'" (click)="updateStatus(ctx.request, 'CLOSED')">Chiudi richiesta</button>
        <button type="button" *ngIf="ctx.request.status === 'SCHEDULED'" (click)="updateStatus(ctx.request, 'COMPLETED')">Chiudi come completata</button>
        <button type="button" *ngIf="ctx.request.status === 'COMPLETED'" (click)="updateStatus(ctx.request, 'PARTIALLY_PAID')">Segna pagata parzialmente</button>
        <button type="button" *ngIf="ctx.request.status === 'COMPLETED' || ctx.request.status === 'PARTIALLY_PAID'" (click)="updateStatus(ctx.request, 'PAID')">Segna pagata</button>
        <button type="button" *ngIf="!hasContextActions(ctx.request)" disabled>Nessuna azione disponibile</button>
      </div>
    </section>
  `,
  styles: [`
    .page { display: grid; gap: 16px; }
    header { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    h1 { margin: 0; }
    mat-card { padding: 18px; border: 1px solid #d7e3f4; box-shadow: 0 10px 24px rgba(16, 56, 96, 0.08); }
    .table-wrap { overflow: auto; border: 1px solid #d7e3f1; border-radius: 10px; }
    table { width: 100%; border-collapse: collapse; background: #ffffff; }
    th, td { border-bottom: 1px solid #bccbe0; padding: 12px; text-align: left; vertical-align: top; }
    th { font-weight: 600; color: #ffffff; background: #325e90; }
    .sort { width: 100%; border: 0; background: transparent; color: inherit; font: inherit; font-weight: 700; text-align: left; cursor: pointer; }
    .filters th { padding: 8px; background: #f4f9ff; }
    .filters input, .filters select { width: 100%; border: 1px solid #c8d8ee; border-radius: 14px; padding: 7px 10px; background: #ffffff; color: #243447; font: inherit; }
    tbody tr:nth-child(even) { background: #f1f6fd; }
    tbody tr:hover { background: #dbe9f9; }
    .priority { display: inline-block; min-width: 88px; padding: 4px 9px; border-radius: 999px; font-size: .78rem; font-weight: 800; text-align: center; }
    .priority-low { background: #e8f8ef; color: #17643a; }
    .priority-normal { background: #edf5ff; color: #1f4f85; }
    .priority-high { background: #fff2cc; color: #8a5a00; }
    .priority-emergency { background: #ffe1df; color: #b42318; }
    .status { display: inline-block; padding: 3px 8px; border-radius: 999px; background: #edf5ff; color: #1f4f85; font-size: .8rem; }
    .pager { display: flex; align-items: center; justify-content: flex-end; gap: 10px; margin-top: 14px; }
    .muted { color: #5f6b7a; }
    .plus { font-size: 1.4rem; line-height: 1; font-weight: 600; }
    .context-menu { position: fixed; z-index: 2000; display: grid; min-width: 230px; border: 2px solid #476f9d; border-radius: 10px; background: #ffffff; box-shadow: 0 16px 32px rgba(12, 36, 66, 0.24); overflow: hidden; }
    .context-menu button { border: 0; background: #ffffff; padding: 11px 12px; text-align: left; cursor: pointer; font: inherit; }
    .context-menu button:hover:not(:disabled) { background: #dbe9f9; }
    .context-menu button:disabled { color: #7a8795; cursor: default; }
  `]
})
export class RequestPagesComponent implements OnInit {
  private readonly customersApi = inject(CustomerApiService);
  private readonly requestsApi = inject(RequestApiService);
  private readonly dialog = inject(MatDialog);
  private readonly fb = inject(FormBuilder);

  readonly customers = signal<CustomerSummary[]>([]);
  readonly requests = signal<ServiceRequestResponse[]>([]);
  readonly sortKey = signal<SortKey>('preferredAppointmentAt');
  readonly sortDirection = signal<'asc' | 'desc'>('desc');
  readonly contextMenu = signal<ContextState>(null);
  readonly customerFilter = this.fb.nonNullable.control('');
  readonly typeFilter = this.fb.nonNullable.control('');
  readonly priorityFilter = this.fb.nonNullable.control('');
  readonly channelFilter = this.fb.nonNullable.control('');
  readonly statusFilter = this.fb.nonNullable.control('');
  readonly locationFilter = this.fb.nonNullable.control('');
  readonly preferredFilter = this.fb.nonNullable.control('');
  readonly filterVersion = signal(0);
  readonly sortedRequests = computed(() => {
    this.filterVersion();
    return [...this.requests()]
      .filter((request) => this.matchesFilters(request))
      .sort((a, b) => this.compare(a, b));
  });
  readonly page = signal(0);
  readonly size = signal(20);
  readonly totalPages = signal(1);

  ngOnInit(): void {
    this.customersApi.list(0, 100).subscribe((response) => this.customers.set(response.content));
    [
      this.customerFilter,
      this.typeFilter,
      this.priorityFilter,
      this.channelFilter,
      this.statusFilter,
      this.locationFilter,
      this.preferredFilter
    ].forEach((control) => control.valueChanges.subscribe(() => {
      this.filterVersion.update((value) => value + 1);
      this.page.set(0);
    }));
    this.load();
  }

  @HostListener('document:click')
  closeContextMenu(): void {
    this.contextMenu.set(null);
  }

  load(): void {
    this.requestsApi.list(this.page(), this.size()).subscribe((response) => {
      this.requests.set(response.content);
      this.totalPages.set(Math.max(response.totalPages, 1));
    });
  }

  openCreateModal(): void {
    const dialogRef = this.dialog.open(CreateRequestDialogComponent, {
      width: '620px',
      maxWidth: '96vw',
      data: { customers: this.customers() } satisfies CreateRequestDialogData
    });
    dialogRef.afterClosed().subscribe((created) => {
      if (!created) {
        return;
      }
      this.page.set(0);
      this.load();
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

  sortBy(key: SortKey): void {
    if (this.sortKey() === key) {
      this.sortDirection.update((direction) => direction === 'asc' ? 'desc' : 'asc');
      return;
    }
    this.sortKey.set(key);
    this.sortDirection.set('asc');
  }

  sortMarker(key: SortKey): string {
    if (this.sortKey() !== key) {
      return '';
    }
    return this.sortDirection() === 'asc' ? '▲' : '▼';
  }

  priorityClass(priority: ServiceRequestPriority): string {
    return `priority-${priority.toLowerCase().replace('_', '-')}`;
  }

  openContextMenu(event: MouseEvent, request: ServiceRequestResponse): void {
    event.preventDefault();
    this.contextMenu.set({ request, x: event.clientX, y: event.clientY });
  }

  hasContextActions(request: ServiceRequestResponse): boolean {
    return ['RECEIVED', 'SURVEY_DONE', 'QUOTE_SENT', 'QUOTE_ACCEPTED', 'TO_SCHEDULE', 'SCHEDULED', 'COMPLETED', 'PARTIALLY_PAID', 'REFUSED_BY_CLIENT', 'REFUSED_BY_US'].includes(request.status);
  }

  updateStatus(request: ServiceRequestResponse, status: ServiceRequestStatus): void {
    this.contextMenu.set(null);
    this.requestsApi.updateStatus(request.id, status).subscribe(() => this.load());
  }

  private compare(a: ServiceRequestResponse, b: ServiceRequestResponse): number {
    const key = this.sortKey();
    const priorityOrder: Record<ServiceRequestPriority, number> = { LOW: 1, NORMAL: 2, HIGH: 3, EMERGENCY: 4 };
    const left = key === 'priority' ? priorityOrder[a.priority] : (a[key] ?? '');
    const right = key === 'priority' ? priorityOrder[b.priority] : (b[key] ?? '');
    const result = typeof left === 'number' && typeof right === 'number'
      ? left - right
      : String(left).localeCompare(String(right));
    return this.sortDirection() === 'asc' ? result : -result;
  }

  private matchesFilters(request: ServiceRequestResponse): boolean {
    return this.includes(request.customerName, this.customerFilter.value)
      && this.exactOrEmpty(request.type, this.typeFilter.value)
      && this.exactOrEmpty(request.priority, this.priorityFilter.value)
      && this.includes(request.sourceChannel, this.channelFilter.value)
      && this.includes(request.status, this.statusFilter.value)
      && this.includes(request.location, this.locationFilter.value)
      && this.includes(request.preferredAppointmentAt ?? '', this.preferredFilter.value);
  }

  private includes(value: string, filter: string): boolean {
    const needle = filter.trim().toLowerCase();
    return !needle || value.toLowerCase().includes(needle);
  }

  private exactOrEmpty(value: string, filter: string): boolean {
    return !filter || value === filter;
  }
}

@Component({
  selector: 'hd-create-request-dialog',
  standalone: true,
  imports: [
    NgFor,
    NgIf,
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule
  ],
  template: `
    <h2 mat-dialog-title>Nuova richiesta</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form">
        <mat-form-field appearance="outline">
          <mat-label>Cliente</mat-label>
          <mat-select formControlName="customerId">
            <mat-option *ngFor="let customer of data.customers" [value]="customer.id">
              {{ displayCustomer(customer) }}
            </mat-option>
          </mat-select>
        </mat-form-field>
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
export class CreateRequestDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly requestsApi = inject(RequestApiService);
  private readonly dialogRef = inject(MatDialogRef<CreateRequestDialogComponent, boolean>);
  readonly data = inject(MAT_DIALOG_DATA) as CreateRequestDialogData;
  readonly loading = signal(false);
  readonly error = signal('');

  readonly form = this.fb.group({
    customerId: this.fb.control<number | null>(null, Validators.required),
    installationId: this.fb.control<number | null>(null),
    location: this.fb.nonNullable.control('', Validators.required),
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
      customerId: raw.customerId as number,
      installationId: raw.installationId ?? null,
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

  displayCustomer(customer: CustomerSummary): string {
    return customer.companyName || customer.fullName || `Cliente #${customer.id}`;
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
