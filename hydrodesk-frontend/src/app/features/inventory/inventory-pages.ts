import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DecimalPipe, NgFor, NgIf } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { InventoryApiService, PartCreateRequest, PartResponse } from './inventory-api.service';

type PartSortKey = 'sku' | 'name' | 'stockQuantity' | 'minStockThreshold' | 'unitCost' | 'lowStock';

@Component({
  selector: 'hd-inventory-pages',
  standalone: true,
  imports: [DecimalPipe, NgFor, NgIf, ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule],
  template: `
    <section class="page">
      <header>
        <h1>Magazzino</h1>
        <button mat-mini-fab color="primary" type="button" (click)="openCreateModal()" aria-label="Nuovo articolo">
          <span class="plus">+</span>
        </button>
      </header>

      <mat-card *ngIf="lowStock().length">
        <h2>Scorte basse</h2>
        <div class="alerts">
          <span class="alert" *ngFor="let part of lowStock()">{{ part.sku }} - {{ part.stockQuantity }}/{{ part.minStockThreshold }}</span>
        </div>
      </mat-card>

      <mat-card>
        <form class="filters" (ngSubmit)="search()">
          <mat-form-field appearance="outline">
            <mat-label>Cerca articolo</mat-label>
            <input matInput [formControl]="query">
          </mat-form-field>
          <button mat-flat-button color="primary" type="submit">Cerca</button>
        </form>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th><button type="button" class="sort" (click)="sortBy('sku')">SKU {{ sortMarker('sku') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('name')">Nome {{ sortMarker('name') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('stockQuantity')">Giacenza {{ sortMarker('stockQuantity') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('minStockThreshold')">Soglia {{ sortMarker('minStockThreshold') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('unitCost')">Costo {{ sortMarker('unitCost') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('lowStock')">Stato {{ sortMarker('lowStock') }}</button></th>
              </tr>
              <tr class="column-filters">
                <th><input matInput [formControl]="skuFilter" placeholder="Cerca SKU"></th>
                <th><input matInput [formControl]="nameFilter" placeholder="Cerca nome"></th>
                <th><input matInput [formControl]="stockFilter" placeholder="Giacenza"></th>
                <th><input matInput [formControl]="thresholdFilter" placeholder="Soglia"></th>
                <th><input matInput [formControl]="costFilter" placeholder="Costo"></th>
                <th>
                  <select [formControl]="statusFilter">
                    <option value="">Tutti</option>
                    <option value="ok">OK</option>
                    <option value="low">Scorta bassa</option>
                  </select>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let part of sortedParts()" [class.low]="part.lowStock">
                <td>{{ part.sku }}</td>
                <td>{{ part.name }}</td>
                <td>{{ part.stockQuantity }}</td>
                <td>{{ part.minStockThreshold }}</td>
                <td>{{ part.unitCost | number:'1.2-2' }}</td>
                <td><span class="badge" [class.warn]="part.lowStock">{{ part.lowStock ? 'Scorta bassa' : 'OK' }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
        <p *ngIf="sortedParts().length === 0" class="muted">Nessun articolo trovato.</p>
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
    header, .filters, .pager { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    h1, h2 { margin: 0; }
    mat-card { padding: 18px; border: 1px solid #d7e3f4; box-shadow: 0 10px 24px rgba(16, 56, 96, 0.08); }
    .filters { justify-content: flex-start; align-items: start; }
    .table-wrap { overflow: auto; border: 1px solid #d7e3f1; border-radius: 10px; }
    table { width: 100%; border-collapse: collapse; background: #ffffff; }
    th, td { border-bottom: 1px solid #bccbe0; padding: 12px; text-align: left; vertical-align: top; }
    th { font-weight: 600; color: #ffffff; background: #325e90; }
    .sort { width: 100%; border: 0; background: transparent; color: inherit; font: inherit; font-weight: 700; text-align: left; cursor: pointer; }
    .column-filters th { padding: 8px; background: #f4f9ff; }
    .column-filters input, .column-filters select { width: 100%; border: 1px solid #c8d8ee; border-radius: 14px; padding: 7px 10px; background: #ffffff; color: #243447; font: inherit; }
    tbody tr:nth-child(even) { background: #f1f6fd; }
    tbody tr.low { background: #fff6e2; }
    .badge, .alert { display: inline-block; padding: 4px 8px; border-radius: 999px; background: #e8f8ef; color: #1f7a47; font-size: .8rem; }
    .badge.warn, .alert { background: #fff1d7; color: #8a5a00; }
    .alerts { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
    .pager { justify-content: flex-end; margin-top: 14px; }
    .muted { color: #5f6b7a; }
    .plus { font-size: 1.4rem; line-height: 1; font-weight: 600; }
  `]
})
export class InventoryPagesComponent implements OnInit {
  private readonly api = inject(InventoryApiService);
  private readonly dialog = inject(MatDialog);
  private readonly fb = inject(FormBuilder);

  readonly query = this.fb.nonNullable.control('');
  readonly skuFilter = this.fb.nonNullable.control('');
  readonly nameFilter = this.fb.nonNullable.control('');
  readonly stockFilter = this.fb.nonNullable.control('');
  readonly thresholdFilter = this.fb.nonNullable.control('');
  readonly costFilter = this.fb.nonNullable.control('');
  readonly statusFilter = this.fb.nonNullable.control('');
  readonly filterVersion = signal(0);
  readonly parts = signal<PartResponse[]>([]);
  readonly sortedParts = computed(() => {
    this.filterVersion();
    return [...this.parts()]
      .filter((part) => this.matchesFilters(part))
      .sort((a, b) => this.compare(a, b));
  });
  readonly sortKey = signal<PartSortKey>('sku');
  readonly sortDirection = signal<'asc' | 'desc'>('asc');
  readonly lowStock = signal<PartResponse[]>([]);
  readonly page = signal(0);
  readonly size = signal(20);
  readonly totalPages = signal(1);

  ngOnInit(): void {
    [
      this.skuFilter,
      this.nameFilter,
      this.stockFilter,
      this.thresholdFilter,
      this.costFilter,
      this.statusFilter
    ].forEach((control) => control.valueChanges.subscribe(() => {
      this.filterVersion.update((value) => value + 1);
      this.page.set(0);
    }));
    this.load();
  }

  load(): void {
    this.api.listParts(this.page(), this.size(), this.query.value).subscribe((response) => {
      this.parts.set(response.content);
      this.totalPages.set(Math.max(response.totalPages, 1));
    });
    this.api.lowStock().subscribe((parts) => this.lowStock.set(parts));
  }

  search(): void {
    this.page.set(0);
    this.load();
  }

  sortBy(key: PartSortKey): void {
    if (this.sortKey() === key) {
      this.sortDirection.update((direction) => direction === 'asc' ? 'desc' : 'asc');
      return;
    }
    this.sortKey.set(key);
    this.sortDirection.set('asc');
  }

  sortMarker(key: PartSortKey): string {
    return this.sortKey() === key ? (this.sortDirection() === 'asc' ? '▲' : '▼') : '';
  }

  private compare(a: PartResponse, b: PartResponse): number {
    const key = this.sortKey();
    const left = a[key];
    const right = b[key];
    const result = typeof left === 'number' && typeof right === 'number'
      ? left - right
      : String(left).localeCompare(String(right));
    return this.sortDirection() === 'asc' ? result : -result;
  }

  private matchesFilters(part: PartResponse): boolean {
    const status = this.statusFilter.value;
    return this.includes(part.sku, this.skuFilter.value)
      && this.includes(part.name, this.nameFilter.value)
      && this.includes(String(part.stockQuantity), this.stockFilter.value)
      && this.includes(String(part.minStockThreshold), this.thresholdFilter.value)
      && this.includes(String(part.unitCost), this.costFilter.value)
      && (!status || (status === 'low' ? part.lowStock : !part.lowStock));
  }

  private includes(value: string, filter: string): boolean {
    const needle = filter.trim().toLowerCase();
    return !needle || value.toLowerCase().includes(needle);
  }

  openCreateModal(): void {
    const dialogRef = this.dialog.open(CreatePartDialogComponent, { width: '560px', maxWidth: '95vw' });
    dialogRef.afterClosed().subscribe((created) => {
      if (created) {
        this.page.set(0);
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
}

@Component({
  selector: 'hd-create-part-dialog',
  standalone: true,
  imports: [NgIf, ReactiveFormsModule, MatButtonModule, MatCheckboxModule, MatDialogModule, MatFormFieldModule, MatInputModule],
  template: `
    <h2 mat-dialog-title>Nuovo articolo</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form">
        <mat-form-field appearance="outline"><mat-label>SKU</mat-label><input matInput formControlName="sku"></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>Nome</mat-label><input matInput formControlName="name"></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>Descrizione</mat-label><textarea matInput rows="2" formControlName="description"></textarea></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>Giacenza</mat-label><input matInput type="number" formControlName="stockQuantity"></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>Soglia minima</mat-label><input matInput type="number" formControlName="minStockThreshold"></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>Costo unitario</mat-label><input matInput type="number" formControlName="unitCost"></mat-form-field>
        <mat-checkbox formControlName="active">Attivo</mat-checkbox>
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
export class CreatePartDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(InventoryApiService);
  private readonly dialogRef = inject(MatDialogRef<CreatePartDialogComponent, boolean>);

  readonly loading = signal(false);
  readonly error = signal('');
  readonly form = this.fb.group({
    sku: this.fb.nonNullable.control('', Validators.required),
    name: this.fb.nonNullable.control('', Validators.required),
    description: this.fb.control<string | null>(null),
    stockQuantity: this.fb.nonNullable.control(0, Validators.min(0)),
    minStockThreshold: this.fb.nonNullable.control(0, Validators.min(0)),
    unitCost: this.fb.nonNullable.control(0, Validators.min(0)),
    active: this.fb.nonNullable.control(true)
  });

  close(): void {
    this.dialogRef.close(false);
  }

  save(): void {
    if (this.form.invalid) {
      return;
    }
    const raw = this.form.getRawValue();
    const payload: PartCreateRequest = {
      sku: raw.sku.trim(),
      name: raw.name.trim(),
      description: raw.description?.trim() || null,
      stockQuantity: raw.stockQuantity,
      minStockThreshold: raw.minStockThreshold,
      unitCost: raw.unitCost,
      active: raw.active
    };
    this.loading.set(true);
    this.error.set('');
    this.api.createPart(payload).subscribe({
      next: () => this.dialogRef.close(true),
      error: () => {
        this.error.set('Creazione articolo non riuscita. Controlla lo SKU.');
        this.loading.set(false);
      }
    });
  }
}
