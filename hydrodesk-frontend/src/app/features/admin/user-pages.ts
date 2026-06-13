import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { UserApiService, UserCreateRequest, UserRole, UserSummary, UserUpdateRequest } from './user-api.service';

type SortKey = 'displayName' | 'username' | 'email' | 'roles' | 'active';

type ContextState = {
  user: UserSummary;
  x: number;
  y: number;
} | null;

type UserDialogData = {
  user?: UserSummary;
};

@Component({
  selector: 'hd-user-pages',
  standalone: true,
  imports: [NgFor, NgIf, ReactiveFormsModule, MatButtonModule, MatCardModule, MatInputModule],
  template: `
    <section class="page">
      <header>
        <h1>Utenti</h1>
        <button mat-mini-fab color="primary" type="button" (click)="openCreateModal()" aria-label="Nuovo utente">
          <span class="plus">+</span>
        </button>
      </header>

      <mat-card>
        <p class="muted identity-hint">Le credenziali e il login sono gestiti in Keycloak. Qui restano profilo applicativo e ruoli HydroDesk.</p>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th><button type="button" class="sort" (click)="sortBy('displayName')">Nome {{ sortMarker('displayName') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('username')">Username {{ sortMarker('username') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('email')">Email {{ sortMarker('email') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('roles')">Ruoli {{ sortMarker('roles') }}</button></th>
                <th><button type="button" class="sort" (click)="sortBy('active')">Stato {{ sortMarker('active') }}</button></th>
              </tr>
              <tr class="filters">
                <th><input matInput [formControl]="nameFilter" placeholder="Cerca nome"></th>
                <th><input matInput [formControl]="usernameFilter" placeholder="Cerca username"></th>
                <th><input matInput [formControl]="emailFilter" placeholder="Cerca email"></th>
                <th><input matInput [formControl]="roleFilter" placeholder="Cerca ruolo"></th>
                <th>
                  <select [formControl]="statusFilter">
                    <option value="">Tutti</option>
                    <option value="active">Attivi</option>
                    <option value="inactive">Disattivi</option>
                  </select>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let user of visibleUsers()" (contextmenu)="openContextMenu($event, user)">
                <td>{{ user.displayName }}</td>
                <td>{{ user.username }}</td>
                <td>{{ user.email }}</td>
                <td>{{ user.roles.join(', ') }}</td>
                <td>
                  <span class="badge" [class.inactive]="!user.active">{{ user.active ? 'Attivo' : 'Disattivo' }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p *ngIf="visibleUsers().length === 0" class="muted">Nessun utente trovato.</p>
        <div class="pager">
          <button mat-stroked-button type="button" (click)="previous()" [disabled]="page() === 0">Precedente</button>
          <span>Pagina {{ page() + 1 }} / {{ totalPages() }}</span>
          <button mat-stroked-button type="button" (click)="next()" [disabled]="page() + 1 >= totalPages()">Successiva</button>
        </div>
      </mat-card>

      <div class="context-menu" *ngIf="contextMenu() as ctx" [style.left.px]="ctx.x" [style.top.px]="ctx.y">
        <button type="button" (click)="openEditModal(ctx.user)">Modifica</button>
        <button type="button" class="danger" (click)="deleteUser(ctx.user)">Elimina</button>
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
    .badge { display: inline-block; padding: 4px 8px; border-radius: 999px; background: #e8f8ef; color: #1f7a47; font-size: .8rem; }
    .badge.inactive { background: #fff1f1; color: #9c2a2a; }
    .pager { display: flex; align-items: center; justify-content: flex-end; gap: 10px; margin-top: 14px; }
    .muted { color: #5f6b7a; }
    .identity-hint { margin: 0 0 12px; }
    .plus { font-size: 1.4rem; line-height: 1; font-weight: 600; }
    .context-menu { position: fixed; z-index: 2000; display: grid; min-width: 180px; border: 2px solid #476f9d; border-radius: 10px; background: #ffffff; box-shadow: 0 16px 32px rgba(12, 36, 66, 0.24); overflow: hidden; }
    .context-menu button { border: 0; background: #ffffff; padding: 11px 12px; text-align: left; cursor: pointer; font: inherit; }
    .context-menu button:hover { background: #dbe9f9; }
    .context-menu .danger { color: #a62626; font-weight: 700; }
  `]
})
export class UserPagesComponent implements OnInit {
  private readonly api = inject(UserApiService);
  private readonly dialog = inject(MatDialog);
  private readonly fb = inject(FormBuilder);

  readonly users = signal<UserSummary[]>([]);
  readonly nameFilter = this.fb.nonNullable.control('');
  readonly usernameFilter = this.fb.nonNullable.control('');
  readonly emailFilter = this.fb.nonNullable.control('');
  readonly roleFilter = this.fb.nonNullable.control('');
  readonly statusFilter = this.fb.nonNullable.control('');
  readonly filterVersion = signal(0);
  readonly sortKey = signal<SortKey>('displayName');
  readonly sortDirection = signal<'asc' | 'desc'>('asc');
  readonly contextMenu = signal<ContextState>(null);
  readonly visibleUsers = computed(() => {
    this.filterVersion();
    return [...this.users()]
      .filter((user) => this.matchesFilters(user))
      .sort((a, b) => this.compare(a, b));
  });
  readonly page = signal(0);
  readonly size = signal(20);
  readonly totalPages = signal(1);

  ngOnInit(): void {
    [
      this.nameFilter,
      this.usernameFilter,
      this.emailFilter,
      this.roleFilter,
      this.statusFilter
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
    this.api.list(this.page(), this.size()).subscribe((response) => {
      this.users.set(response.content);
      this.totalPages.set(Math.max(response.totalPages, 1));
    });
  }

  openCreateModal(): void {
    const dialogRef = this.dialog.open(CreateUserDialogComponent, {
      width: '560px',
      maxWidth: '95vw'
    });
    dialogRef.afterClosed().subscribe((created) => {
      if (!created) {
        return;
      }
      this.page.set(0);
      this.load();
    });
  }

  openEditModal(user: UserSummary): void {
    this.contextMenu.set(null);
    const dialogRef = this.dialog.open(CreateUserDialogComponent, {
      width: '560px',
      maxWidth: '95vw',
      data: { user } satisfies UserDialogData
    });
    dialogRef.afterClosed().subscribe((updated) => {
      if (updated) {
        this.load();
      }
    });
  }

  deleteUser(user: UserSummary): void {
    this.contextMenu.set(null);
    this.api.delete(user.id).subscribe(() => this.load());
  }

  openContextMenu(event: MouseEvent, user: UserSummary): void {
    event.preventDefault();
    this.contextMenu.set({ user, x: event.clientX, y: event.clientY });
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

  private compare(a: UserSummary, b: UserSummary): number {
    const key = this.sortKey();
    const left = key === 'roles' ? a.roles.join(', ') : a[key];
    const right = key === 'roles' ? b.roles.join(', ') : b[key];
    const result = typeof left === 'boolean' && typeof right === 'boolean'
      ? Number(left) - Number(right)
      : String(left ?? '').localeCompare(String(right ?? ''));
    return this.sortDirection() === 'asc' ? result : -result;
  }

  private matchesFilters(user: UserSummary): boolean {
    const status = this.statusFilter.value;
    return this.includes(user.displayName, this.nameFilter.value)
      && this.includes(user.username, this.usernameFilter.value)
      && this.includes(user.email, this.emailFilter.value)
      && this.includes(user.roles.join(', '), this.roleFilter.value)
      && (!status || (status === 'active' ? user.active : !user.active));
  }

  private includes(value: string, filter: string): boolean {
    const needle = filter.trim().toLowerCase();
    return !needle || value.toLowerCase().includes(needle);
  }
}

@Component({
  selector: 'hd-create-user-dialog',
  standalone: true,
  imports: [
    NgFor,
    NgIf,
    ReactiveFormsModule,
    MatButtonModule,
    MatCheckboxModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule
  ],
  template: `
    <h2 mat-dialog-title>{{ editing() ? 'Modifica utente' : 'Nuovo utente' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form">
        <mat-form-field appearance="outline">
          <mat-label>Nome visualizzato</mat-label>
          <input matInput formControlName="displayName">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Username</mat-label>
          <input matInput formControlName="username" [readonly]="editing()">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Email</mat-label>
          <input matInput type="email" formControlName="email">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Telefono</mat-label>
          <input matInput formControlName="phone">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Ruoli</mat-label>
          <mat-select formControlName="roles" multiple>
            <mat-option *ngFor="let role of roles" [value]="role">{{ role }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-checkbox formControlName="active">Utente attivo</mat-checkbox>
        <p class="hint">L'utente deve esistere anche in Keycloak con lo stesso username per poter accedere.</p>
        <p class="error" *ngIf="error()">{{ error() }}</p>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" (click)="close()">Annulla</button>
      <button mat-flat-button color="primary" type="button" (click)="save()" [disabled]="form.invalid || loading()">{{ editing() ? 'Salva' : 'Crea' }}</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .form { display: grid; gap: 10px; padding-top: 8px; }
    .hint { margin: 0; color: #5f6b7a; font-size: .9rem; }
    .error { color: #b00020; margin: 0; }
  `]
})
export class CreateUserDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(UserApiService);
  private readonly dialogRef = inject(MatDialogRef<CreateUserDialogComponent, boolean>);
  readonly data = inject<UserDialogData | null>(MAT_DIALOG_DATA, { optional: true });

  readonly roles: UserRole[] = ['ADMINISTRATOR', 'DISPATCHER', 'TECHNICIAN', 'ACCOUNTANT'];
  readonly loading = signal(false);
  readonly error = signal('');
  readonly editing = signal(false);

  readonly form = this.fb.group({
    username: this.fb.nonNullable.control('', Validators.required),
    displayName: this.fb.nonNullable.control('', Validators.required),
    email: this.fb.nonNullable.control('', [Validators.required, Validators.email]),
    phone: this.fb.control<string | null>(null),
    roles: this.fb.nonNullable.control<UserRole[]>(['DISPATCHER'], Validators.required),
    active: this.fb.nonNullable.control(true)
  });

  constructor() {
    const user = this.data?.user;
    if (!user) {
      return;
    }
    this.editing.set(true);
    this.form.patchValue({
      username: user.username,
      displayName: user.displayName,
      email: user.email,
      phone: user.phone,
      roles: user.roles,
      active: user.active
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
    if (this.editing() && this.data?.user) {
      const payload: UserUpdateRequest = {
        username: raw.username.trim(),
        displayName: raw.displayName.trim(),
        email: raw.email.trim(),
        phone: raw.phone?.trim() || null,
        roles: raw.roles,
        active: raw.active
      };
      this.loading.set(true);
      this.error.set('');
      this.api.update(this.data.user.id, payload).subscribe({
        next: () => this.dialogRef.close(true),
        error: () => {
          this.error.set('Modifica utente non riuscita. Controlla username/email e riprova.');
          this.loading.set(false);
        }
      });
      return;
    }

    const payload: UserCreateRequest = {
      username: raw.username.trim(),
      displayName: raw.displayName.trim(),
      email: raw.email.trim(),
      phone: raw.phone?.trim() || null,
      roles: raw.roles,
      active: raw.active
    };

    this.loading.set(true);
    this.error.set('');
    this.api.create(payload).subscribe({
      next: () => this.dialogRef.close(true),
      error: () => {
        this.error.set('Creazione utente non riuscita. Controlla username/email e riprova.');
        this.loading.set(false);
      }
    });
  }
}
