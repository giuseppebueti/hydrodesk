import { Component, EventEmitter, Input, OnChanges, Output, inject, signal } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { CalendarJob } from '../calendar/calendar-api.service';
import { JobLifecycleResponse, JobStatusService } from './job-status.service';

@Component({
  selector: 'hd-job-status',
  standalone: true,
  imports: [
    NgFor,
    NgIf,
    ReactiveFormsModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule
  ],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()" class="status-form">
      <mat-form-field appearance="outline">
        <mat-label>Nuovo stato</mat-label>
        <mat-select formControlName="targetStatus">
          <mat-option *ngFor="let status of statuses" [value]="status">{{ status }}</mat-option>
        </mat-select>
      </mat-form-field>

      <mat-form-field appearance="outline" *ngIf="form.controls.targetStatus.value === 'COMPLETED'">
        <mat-label>Note completamento</mat-label>
        <textarea matInput rows="3" formControlName="completionNotes"></textarea>
      </mat-form-field>

      <mat-checkbox formControlName="override">Override (solo admin)</mat-checkbox>

      <p class="error" *ngIf="error()">{{ error() }}</p>
      <button mat-flat-button color="primary" type="submit" [disabled]="saving() || form.invalid">Aggiorna stato</button>
    </form>
  `,
  styles: [`
    .status-form { display: grid; gap: 10px; max-width: 360px; }
    .error { color: #b00020; margin: 0; }
  `]
})
export class JobStatusComponent implements OnChanges {
  private readonly service = inject(JobStatusService);
  private readonly fb = inject(FormBuilder);

  @Input({ required: true }) jobId!: number;
  @Input({ required: true }) currentStatus!: CalendarJob['status'];
  @Output() updated = new EventEmitter<JobLifecycleResponse>();

  readonly saving = signal(false);
  readonly error = signal('');
  readonly statuses: CalendarJob['status'][] = [
    'TO_SCHEDULE',
    'SCHEDULED',
    'IN_PROGRESS',
    'COMPLETED',
    'PARTIALLY_PAID',
    'PAID',
    'REFUSED_BY_CLIENT',
    'REFUSED_BY_US',
    'CLOSED',
    'ON_HOLD',
    'CANCELLED'
  ];

  readonly form = this.fb.group({
    targetStatus: this.fb.nonNullable.control<CalendarJob['status']>('SCHEDULED', Validators.required),
    completionNotes: this.fb.control<string | null>(null),
    override: this.fb.nonNullable.control(false)
  });

  ngOnChanges(): void {
    if (this.currentStatus) {
      this.form.patchValue({ targetStatus: this.currentStatus }, { emitEvent: false });
    }
  }

  submit(): void {
    if (this.form.invalid || !this.jobId) {
      return;
    }
    const raw = this.form.getRawValue();
    if (raw.targetStatus === 'COMPLETED' && !(raw.completionNotes ?? '').trim()) {
      this.error.set('Le note di completamento sono obbligatorie.');
      return;
    }
    this.saving.set(true);
    this.error.set('');
    this.service.transition(this.jobId, {
      targetStatus: raw.targetStatus,
      override: raw.override,
      completionNotes: raw.completionNotes
    }).subscribe({
      next: (response) => {
        this.updated.emit(response);
        this.saving.set(false);
      },
      error: (err: { error?: { message?: string } }) => {
        this.error.set(err?.error?.message ?? 'Transizione non consentita.');
        this.saving.set(false);
      }
    });
  }
}
