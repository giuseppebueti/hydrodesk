import { DatePipe, NgClass, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { NotificationApiService, NotificationLogResponse, NotificationStatus } from './notification-api.service';

type SortKey = 'eventType' | 'recipientPhone' | 'provider' | 'status' | 'attemptCount' | 'lastAttemptAt';

@Component({
  selector: 'hd-notification-log',
  standalone: true,
  imports: [DatePipe, NgClass, NgFor, NgIf, ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule],
  template: `
    <section class="page">
      <header>
        <div>
          <h1>Notifiche WhatsApp</h1>
          <p class="muted">Tentativi inviati, falliti e ritentabili.</p>
        </div>
        <button mat-stroked-button type="button" (click)="queueReminders()" [disabled]="loading()">Promemoria manutenzione</button>
      </header>

      <mat-card>
        <form class="filters" (ngSubmit)="search()">
          <mat-form-field appearance="outline">
            <mat-label>Stato</mat-label>
            <select matNativeControl [formControl]="statusFilter">
              <option value="">Tutti</option>
              <option value="FAILED">Fallite</option>
              <option value="SENT">Inviate</option>
              <option value="PENDING">In coda</option>
              <option value="SENDING">Invio</option>
            </select>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Cerca</mat-label>
            <input matInput [formControl]="queryFilter">
          </mat-form-field>
          <button mat-flat-button color="primary" type="submit">Cerca</button>
        </form>

        <p class="success" *ngIf="message()">{{ message() }}</p>
        <p class="error" *ngIf="error()">{{ error() }}</p>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th><button type="button" class="sort" (click)="sortBy('eventType')">Evento {{ sortMarker('eventType') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('recipientPhone')">Destinatario {{ sortMarker('recipientPhone') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('provider')">Provider {{ sortMarker('provider') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('status')">Stato {{ sortMarker('status') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('attemptCount')">Tentativi {{ sortMarker('attemptCount') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('lastAttemptAt')">Ultimo tentativo {{ sortMarker('lastAttemptAt') }}</button></th>
                <th>Errore</th>
                <th>Azioni</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let log of visibleLogs()">
                <td>
                  <strong>{{ eventLabel(log.eventType) }}</strong>
                  <small *ngIf="log.payloadSummary">{{ log.payloadSummary }}</small>
                </td>
                <td>{{ log.recipientPhone }}</td>
                <td>{{ log.provider }}</td>
                <td><span class="badge" [ngClass]="log.status.toLowerCase()">{{ statusLabel(log.status) }}</span></td>
                <td>{{ log.attemptCount }}</td>
                <td>{{ log.lastAttemptAt | date:'short' }}</td>
                <td>{{ log.errorMessage || '-' }}</td>
                <td>
                  <button mat-stroked-button type="button" (click)="retry(log)" [disabled]="log.status !== 'FAILED' || loading()">Ritenta</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p *ngIf="visibleLogs().length === 0" class="muted">Nessuna notifica trovata.</p>
        <div class="pager">
          <button mat-stroked-button type="button" (click)="previous()" [disabled]="page() === 0">Precedente</button>
          <span>Pagina {{ page() + 1 }} / {{ totalPages() }}</span>
          <button mat-stroked-button type="button" (click)="next()" [disabled]="page() + 1 >= totalPages()">Successiva</button>
        </div>
      </mat-card>
    </section>
  `,
  styles: [`
    .page { display: grid; gap: 16px; }
    header, .filters, .pager { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    h1 { margin: 0 0 4px; }
    mat-card { padding: 18px; }
    .filters { justify-content: flex-start; align-items: start; flex-wrap: wrap; }
    .table-wrap { overflow: auto; border: 1px solid #d7e3f1; border-radius: 10px; }
    table { width: 100%; border-collapse: collapse; background: #ffffff; }
    th, td { border-bottom: 1px solid #bccbe0; padding: 12px; text-align: left; vertical-align: top; }
    th { font-weight: 600; color: #ffffff; background: #325e90; }
    td small { display: block; margin-top: 4px; color: #5f6b7a; line-height: 1.35; }
    .sort { width: 100%; border: 0; background: transparent; color: inherit; font: inherit; font-weight: 700; text-align: left; cursor: pointer; }
    tbody tr:nth-child(even) { background: #f1f6fd; }
    .badge { display: inline-block; min-width: 78px; padding: 4px 8px; border-radius: 999px; text-align: center; font-size: .8rem; font-weight: 600; }
    .sent { background: #e8f8ef; color: #1f7a47; }
    .failed { background: #fff1f1; color: #9c2a2a; }
    .pending, .sending { background: #fff1d7; color: #8a5a00; }
    .pager { justify-content: flex-end; margin-top: 14px; }
    .muted { margin: 0; color: #5f6b7a; }
    .error { color: #b00020; margin: 0; }
    .success { color: #1f7a47; margin: 0; }
    @media (max-width: 760px) {
      header, .filters, .pager { align-items: stretch; flex-direction: column; }
      .filters button, header button { width: 100%; }
    }
  `]
})
export class NotificationLogComponent implements OnInit {
  private readonly api = inject(NotificationApiService);
  private readonly fb = inject(FormBuilder);

  readonly logs = signal<NotificationLogResponse[]>([]);
  readonly statusFilter = this.fb.nonNullable.control<NotificationStatus | ''>('');
  readonly queryFilter = this.fb.nonNullable.control('');
  readonly filterVersion = signal(0);
  readonly sortKey = signal<SortKey>('lastAttemptAt');
  readonly sortDirection = signal<'asc' | 'desc'>('desc');
  readonly page = signal(0);
  readonly size = signal(20);
  readonly totalPages = signal(1);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly message = signal('');
  readonly visibleLogs = computed(() => {
    this.filterVersion();
    return [...this.logs()]
      .filter((log) => this.matchesQuery(log))
      .sort((a, b) => this.compare(a, b));
  });

  ngOnInit(): void {
    this.queryFilter.valueChanges.subscribe(() => this.filterVersion.update((value) => value + 1));
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.list(this.page(), this.size(), this.statusFilter.value || null).subscribe({
      next: (response) => {
        this.logs.set(response.content);
        this.totalPages.set(Math.max(response.totalPages, 1));
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Caricamento notifiche non riuscito.');
        this.loading.set(false);
      }
    });
  }

  search(): void {
    this.page.set(0);
    this.load();
  }

  retry(log: NotificationLogResponse): void {
    if (log.status !== 'FAILED') {
      return;
    }
    this.loading.set(true);
    this.message.set('');
    this.error.set('');
    this.api.retry(log.id).subscribe({
      next: (updated) => {
        this.logs.update((logs) => logs.map((item) => item.id === updated.id ? updated : item));
        this.message.set('Notifica ritentata.');
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Retry non riuscito.');
        this.loading.set(false);
      }
    });
  }

  queueReminders(): void {
    this.loading.set(true);
    this.message.set('');
    this.error.set('');
    this.api.queueDueReminders().subscribe({
      next: (response) => {
        this.message.set(`${response.queued} promemoria accodati.`);
        this.loading.set(false);
        this.load();
      },
      error: () => {
        this.error.set('Accodamento promemoria non riuscito.');
        this.loading.set(false);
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

  sortBy(key: SortKey): void {
    if (this.sortKey() === key) {
      this.sortDirection.update((direction) => direction === 'asc' ? 'desc' : 'asc');
      return;
    }
    this.sortKey.set(key);
    this.sortDirection.set('asc');
  }

  sortMarker(key: SortKey): string {
    return this.sortKey() === key ? (this.sortDirection() === 'asc' ? '^' : 'v') : '';
  }

  statusLabel(status: NotificationStatus): string {
    const labels: Record<NotificationStatus, string> = {
      PENDING: 'In coda',
      SENDING: 'Invio',
      SENT: 'Inviata',
      FAILED: 'Fallita'
    };
    return labels[status];
  }

  eventLabel(eventType: NotificationLogResponse['eventType']): string {
    return eventType.replaceAll('_', ' ');
  }

  private compare(a: NotificationLogResponse, b: NotificationLogResponse): number {
    const key = this.sortKey();
    const left = a[key] ?? '';
    const right = b[key] ?? '';
    const result = typeof left === 'number' && typeof right === 'number'
      ? left - right
      : String(left).localeCompare(String(right));
    return this.sortDirection() === 'asc' ? result : -result;
  }

  private matchesQuery(log: NotificationLogResponse): boolean {
    const needle = this.queryFilter.value.trim().toLowerCase();
    if (!needle) {
      return true;
    }
    return [
      log.eventType,
      log.recipientPhone,
      log.provider,
      log.payloadSummary,
      log.errorMessage
    ].some((value) => String(value ?? '').toLowerCase().includes(needle));
  }
}
