import { Component, Input, OnChanges, OnInit, SimpleChanges, inject, signal } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { CustomerApiService, CustomerSummary } from '../customers/customer-api.service';
import { InstallationApiService, InstallationRequest, InstallationResponse } from './installation-api.service';

type CreateInstallationDialogData = {
  customerId: number | null;
};

@Component({
  selector: 'hd-installation-registry',
  standalone: true,
  imports: [NgFor, NgIf, RouterLink, MatButtonModule, MatCardModule],
  template: `
    <section class="page">
      <header>
        <h2>{{ customerId ? 'Installazioni cliente' : '' }}</h2>
        <button mat-mini-fab color="primary" type="button" (click)="openCreateModal()" aria-label="Nuova installazione">
          <span class="plus">+</span>
        </button>
      </header>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Cliente</th>
              <th>Tipo</th>
              <th>Marca/Modello</th>
              <th>Seriale</th>
              <th>Posizione</th>
              <th>Prossima manutenzione</th>
              <th>Stato</th>
              <th>Storico</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let installation of installations()">
              <td>{{ installation.customerName }}</td>
              <td>{{ installation.type }}</td>
              <td>{{ installation.brand || '-' }} {{ installation.model || '' }}</td>
              <td>{{ installation.serialNumber || '-' }}</td>
              <td>{{ installation.location || '-' }}</td>
              <td>{{ installation.nextServiceDate || '-' }}</td>
              <td>{{ installation.status }}</td>
              <td><a mat-stroked-button color="primary" [routerLink]="['/installations', installation.id, 'history']">Apri</a></td>
            </tr>
          </tbody>
        </table>
      </div>

      <p *ngIf="installations().length === 0" class="muted">Nessuna installazione registrata.</p>
      <div class="pager">
        <button mat-stroked-button type="button" (click)="previous()" [disabled]="page() === 0">Precedente</button>
        <span>Pagina {{ page() + 1 }} / {{ totalPages() }}</span>
        <button mat-stroked-button type="button" (click)="next()" [disabled]="page() + 1 >= totalPages()">Successiva</button>
      </div>
    </section>
  `,
  styles: [`
    .page { display: grid; gap: 14px; }
    header { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    h2 { margin: 0; }
    h2:empty { display: none; }
    .table-wrap { overflow: auto; border: 1px solid #d7e3f1; border-radius: 10px; }
    table { width: 100%; border-collapse: collapse; background: #ffffff; }
    th, td { border-bottom: 1px solid #bccbe0; padding: 12px; text-align: left; vertical-align: top; }
    th { font-weight: 600; color: #ffffff; background: #325e90; }
    tbody tr:nth-child(even) { background: #f1f6fd; }
    tbody tr:hover { background: #dbe9f9; }
    .pager { display: flex; align-items: center; justify-content: flex-end; gap: 10px; }
    .muted { color: #5f6b7a; }
    .plus { font-size: 1.4rem; line-height: 1; font-weight: 600; }
  `]
})
export class InstallationRegistryComponent implements OnInit, OnChanges {
  private readonly api = inject(InstallationApiService);
  private readonly dialog = inject(MatDialog);

  @Input() customerId: number | null = null;

  readonly installations = signal<InstallationResponse[]>([]);
  readonly page = signal(0);
  readonly size = signal(20);
  readonly totalPages = signal(1);

  ngOnInit(): void {
    this.load();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['customerId']) {
      this.page.set(0);
      this.load();
    }
  }

  openCreateModal(): void {
    const dialogRef = this.dialog.open(CreateInstallationDialogComponent, {
      width: '620px',
      maxWidth: '96vw',
      data: { customerId: this.customerId } satisfies CreateInstallationDialogData
    });
    dialogRef.afterClosed().subscribe((created) => {
      if (!created) {
        return;
      }
      this.page.set(0);
      this.load();
    });
  }

  private load(): void {
    this.api.list(this.page(), this.size(), this.customerId ?? undefined).subscribe((response) => {
      this.installations.set(response.content);
      this.totalPages.set(Math.max(response.totalPages, 1));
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
}

@Component({
  selector: 'hd-create-installation-dialog',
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
    <h2 mat-dialog-title>Nuova installazione</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form">
        <mat-form-field appearance="outline">
          <mat-label>Cliente</mat-label>
          <mat-select formControlName="customerId" [disabled]="fixedCustomerId !== null">
            <mat-option *ngFor="let customer of customers()" [value]="customer.id">{{ displayCustomer(customer) }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Tipo</mat-label>
          <mat-select formControlName="type">
            <mat-option value="PLUMBING">Idraulica</mat-option>
            <mat-option value="HEATING">Riscaldamento</mat-option>
            <mat-option value="COOLING">Raffrescamento</mat-option>
            <mat-option value="WATER_HEATER">Scaldacqua</mat-option>
            <mat-option value="OTHER">Altro</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Marca</mat-label>
          <input matInput formControlName="brand">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Modello</mat-label>
          <input matInput formControlName="model">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Seriale</mat-label>
          <input matInput formControlName="serialNumber">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Data installazione</mat-label>
          <input matInput [matDatepicker]="installDatePicker" formControlName="installDate">
          <mat-datepicker-toggle matIconSuffix [for]="installDatePicker"></mat-datepicker-toggle>
          <mat-datepicker #installDatePicker></mat-datepicker>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Prossima manutenzione</mat-label>
          <input matInput [matDatepicker]="nextServiceDatePicker" formControlName="nextServiceDate">
          <mat-datepicker-toggle matIconSuffix [for]="nextServiceDatePicker"></mat-datepicker-toggle>
          <mat-datepicker #nextServiceDatePicker></mat-datepicker>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Posizione</mat-label>
          <input matInput formControlName="location">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Stato</mat-label>
          <mat-select formControlName="status">
            <mat-option value="ACTIVE">ACTIVE</mat-option>
            <mat-option value="INACTIVE">INACTIVE</mat-option>
            <mat-option value="DECOMMISSIONED">DECOMMISSIONED</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Note</mat-label>
          <textarea matInput rows="3" formControlName="notes"></textarea>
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
    .error { color: #b00020; margin: 0; }
  `]
})
export class CreateInstallationDialogComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly installationApi = inject(InstallationApiService);
  private readonly customerApi = inject(CustomerApiService);
  private readonly dialogRef = inject(MatDialogRef<CreateInstallationDialogComponent, boolean>);
  readonly data = inject(MAT_DIALOG_DATA) as CreateInstallationDialogData;

  readonly customers = signal<CustomerSummary[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly fixedCustomerId = this.data.customerId;

  readonly form = this.fb.group({
    customerId: this.fb.control<number | null>(null, Validators.required),
    type: this.fb.nonNullable.control<'PLUMBING' | 'HEATING' | 'COOLING' | 'WATER_HEATER' | 'OTHER'>('OTHER'),
    brand: this.fb.control<string | null>(''),
    model: this.fb.control<string | null>(''),
    serialNumber: this.fb.control<string | null>(''),
    installDate: this.fb.control<Date | null>(null),
    nextServiceDate: this.fb.control<Date | null>(null),
    location: this.fb.control<string | null>(''),
    notes: this.fb.control<string | null>(''),
    status: this.fb.nonNullable.control<'ACTIVE' | 'INACTIVE' | 'DECOMMISSIONED'>('ACTIVE')
  });

  ngOnInit(): void {
    if (this.fixedCustomerId !== null) {
      this.form.controls.customerId.setValue(this.fixedCustomerId);
      return;
    }
    this.customerApi.list(0, 100).subscribe((response) => this.customers.set(response.content));
  }

  close(): void {
    this.dialogRef.close(false);
  }

  save(): void {
    if (this.form.invalid) {
      return;
    }
    const raw = this.form.getRawValue();
    const payload: InstallationRequest = {
      customerId: raw.customerId as number,
      type: raw.type,
      brand: raw.brand?.trim() || null,
      model: raw.model?.trim() || null,
      serialNumber: raw.serialNumber?.trim() || null,
      installDate: this.formatDate(raw.installDate),
      nextServiceDate: this.formatDate(raw.nextServiceDate),
      location: raw.location?.trim() || null,
      notes: raw.notes?.trim() || null,
      status: raw.status
    };
    this.loading.set(true);
    this.error.set('');
    this.installationApi.create(payload).subscribe({
      next: () => this.dialogRef.close(true),
      error: () => {
        this.error.set('Installazione non creata. Verifica i campi obbligatori.');
        this.loading.set(false);
      }
    });
  }

  displayCustomer(customer: CustomerSummary): string {
    return customer.companyName || customer.fullName || `Cliente #${customer.id}`;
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
}

@Component({
  selector: 'hd-installation-page',
  standalone: true,
  imports: [InstallationRegistryComponent, MatCardModule],
  template: `
    <mat-card>
      <h1>Installazioni</h1>
      <hd-installation-registry />
    </mat-card>
  `,
  styles: [`
    mat-card { padding: 18px; border: 1px solid #d7e3f4; box-shadow: 0 10px 24px rgba(16, 56, 96, 0.08); }
    h1 { margin-top: 0; margin-bottom: 14px; }
  `]
})
export class InstallationPageComponent {}
