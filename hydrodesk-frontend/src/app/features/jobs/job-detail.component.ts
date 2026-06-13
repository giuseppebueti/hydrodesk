import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { CalendarJob } from '../calendar/calendar-api.service';
import { JobApiService, TechnicianSummary } from './job-api.service';
import { JobLifecycleResponse } from './job-status.service';
import { JobStatusComponent } from './job-status.component';

@Component({
  selector: 'hd-job-detail',
  standalone: true,
  imports: [DatePipe, NgFor, NgIf, ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatSelectModule, JobStatusComponent],
  template: `
    <mat-card *ngIf="job() as detail">
      <h1>Lavoro #{{ detail.id }}</h1>
      <p><strong>Cliente:</strong> {{ detail.customerName }}</p>
      <p><strong>Tipo richiesta:</strong> {{ detail.requestType }}</p>
      <p><strong>Stato:</strong> {{ detail.status }}</p>
      <p><strong>Pianificazione:</strong> {{ detail.scheduledStart ? (detail.scheduledStart | date:'dd/MM/yyyy HH:mm') : 'Da pianificare' }} - {{ detail.scheduledEnd ? (detail.scheduledEnd | date:'dd/MM/yyyy HH:mm') : '-' }}</p>
      <p><strong>Tecnici:</strong> {{ techniciansLabel(detail) }}</p>

      <h2>Assegna tecnici</h2>
      <form [formGroup]="form" (ngSubmit)="assign()">
        <mat-form-field appearance="outline">
          <mat-label>Tecnici</mat-label>
          <mat-select formControlName="technicianIds" multiple>
            <mat-option *ngFor="let technician of technicians()" [value]="technician.id">
              {{ technician.name }} ({{ technician.seniority }})
            </mat-option>
          </mat-select>
        </mat-form-field>
        <p class="error" *ngIf="error()">{{ error() }}</p>
        <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || saving() || !form.getRawValue().technicianIds.length">Salva assegnazione</button>
      </form>

      <h2>Transizione stato</h2>
      <hd-job-status
        [jobId]="detail.id"
        [currentStatus]="detail.status"
        (updated)="onStatusUpdated($event)"></hd-job-status>
    </mat-card>
  `,
  styles: [`
    h1, h2 { margin: 0 0 12px; }
    p { margin: 0 0 10px; color: #526070; }
    form { display: grid; gap: 10px; max-width: 320px; }
    .error { color: #b00020; margin: 0; }
  `]
})
export class JobDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(JobApiService);
  private readonly fb = inject(FormBuilder);

  readonly job = signal<CalendarJob | null>(null);
  readonly technicians = signal<TechnicianSummary[]>([]);
  readonly saving = signal(false);
  readonly error = signal('');

  readonly form = this.fb.group({
    technicianIds: this.fb.nonNullable.control<number[]>([])
  });

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      this.error.set('ID lavoro non valido.');
      return;
    }
    this.api.technicians().subscribe((technicians) => this.technicians.set(technicians));
    this.api.detail(id).subscribe((job) => {
      this.job.set(job);
      this.form.patchValue({ technicianIds: job.technicians.map((technician) => technician.id) });
    });
  }

  assign(): void {
    const job = this.job();
    if (!job || this.form.invalid) {
      return;
    }
    const ids = this.form.getRawValue().technicianIds;
    if (!ids.length) {
      this.error.set('Seleziona almeno un tecnico.');
      return;
    }
    this.saving.set(true);
    this.error.set('');
    this.api.assign(job.id, { technicianIds: ids }).subscribe({
      next: (updated) => {
        this.job.set(updated);
        this.saving.set(false);
      },
      error: () => {
        this.error.set('Assegnazione fallita. Verifica lo stato dei tecnici.');
        this.saving.set(false);
      }
    });
  }

  techniciansLabel(job: CalendarJob): string {
    if (!job.technicians.length) {
      return '-';
    }
    return job.technicians.map((technician) => `${technician.name} (${technician.seniority})`).join(', ');
  }

  onStatusUpdated(_: JobLifecycleResponse): void {
    const current = this.job();
    if (!current) {
      return;
    }
    this.api.detail(current.id).subscribe((job) => this.job.set(job));
  }
}
