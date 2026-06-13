import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { TechnicianApiService, TechnicianJobDetail, TechnicianJobSummary } from './technician-api.service';
import { InventoryApiService, JobMaterialResponse, PartResponse } from '../inventory/inventory-api.service';

@Component({
  selector: 'hd-technician-worklist',
  standalone: true,
  imports: [DatePipe, NgFor, NgIf, ReactiveFormsModule, MatButtonModule, MatCardModule, MatDividerModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <section class="technician-page">
      <mat-card class="worklist-card">
        <h1>I miei lavori</h1>
        <p class="muted" *ngIf="!jobs().length">Nessun lavoro assegnato.</p>
        <button
          type="button"
          mat-stroked-button
          class="job-row"
          *ngFor="let job of jobs()"
          [class.selected]="job.id === selectedJobId()"
          (click)="openJob(job.id)">
          <span>#{{ job.id }} - {{ job.customerName }}</span>
          <span class="badges">
            <span class="badge request" [class.paid]="job.status === 'PAID'" [class.partial]="job.status === 'PARTIALLY_PAID'">{{ job.status }}</span>
          </span>
          <span>{{ job.scheduledStart ? (job.scheduledStart | date:'dd/MM/yyyy HH:mm') : 'Da pianificare' }}</span>
        </button>
      </mat-card>

      <mat-card class="detail-card" *ngIf="detail() as job">
        <header class="detail-header">
          <h2>Lavoro #{{ job.id }}</h2>
          <button mat-flat-button color="primary" type="button" (click)="start()" [disabled]="saving() || job.status !== 'SCHEDULED'">
            Avvia lavoro
          </button>
        </header>
        <p><strong>Cliente:</strong> {{ job.customerName }}</p>
        <p><strong>Indirizzo:</strong> {{ job.location }}</p>
        <p><strong>Tipo richiesta:</strong> {{ job.requestType }}</p>
        <p><strong>Stato:</strong> {{ job.status }}</p>
        <p><strong>Pianificato:</strong> {{ job.scheduledStart ? (job.scheduledStart | date:'dd/MM/yyyy HH:mm') : 'Da pianificare' }} - {{ job.scheduledEnd ? (job.scheduledEnd | date:'dd/MM/yyyy HH:mm') : '-' }}</p>
        <p><strong>Avviato:</strong> {{ job.startedAt ? (job.startedAt | date:'dd/MM/yyyy HH:mm') : '-' }}</p>
        <p><strong>Completato:</strong> {{ job.completedAt ? (job.completedAt | date:'dd/MM/yyyy HH:mm') : '-' }}</p>
        <p><strong>Note tecniche:</strong> {{ job.internalNotes || '-' }}</p>
        <p><strong>Note completamento:</strong> {{ job.completionNotes || '-' }}</p>

        <mat-divider />

        <h3>Documentazione tecnica</h3>
        <form [formGroup]="documentationForm" (ngSubmit)="saveDocumentation()" class="form-grid">
          <mat-form-field appearance="outline">
            <mat-label>Note tecniche</mat-label>
            <textarea matInput rows="3" formControlName="technicalNotes"></textarea>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Materiali usati</mat-label>
            <textarea matInput rows="3" formControlName="materialsUsed"></textarea>
          </mat-form-field>
          <button mat-flat-button color="primary" type="submit" [disabled]="saving()">Salva documentazione</button>
        </form>

        <h3>Materiali da magazzino</h3>
        <form [formGroup]="materialForm" (ngSubmit)="addMaterial()" class="form-grid">
          <mat-form-field appearance="outline">
            <mat-label>Articolo</mat-label>
            <mat-select formControlName="partId">
              <mat-option *ngFor="let part of parts()" [value]="part.id">
                {{ part.sku }} - {{ part.name }} ({{ part.stockQuantity }} disponibili)
              </mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Quantita</mat-label>
            <input matInput type="number" formControlName="quantity">
          </mat-form-field>
          <button mat-flat-button color="primary" type="submit" [disabled]="saving() || materialForm.invalid || job.status !== 'IN_PROGRESS'">Registra materiale</button>
        </form>
        <ul class="attachments" *ngIf="materials().length">
          <li *ngFor="let material of materials()">
            {{ material.partSku }} - {{ material.partName }} x {{ material.quantity }}
          </li>
        </ul>

        <h3>Allegato</h3>
        <form [formGroup]="attachmentForm" (ngSubmit)="addAttachment()" class="form-grid">
          <mat-form-field appearance="outline">
            <mat-label>Tipo</mat-label>
            <input matInput formControlName="type" placeholder="PHOTO o DOCUMENT">
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Nome file</mat-label>
            <input matInput formControlName="fileName" placeholder="foto-prima.jpg">
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Content type</mat-label>
            <input matInput formControlName="contentType" placeholder="image/jpeg">
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Dimensione (bytes)</mat-label>
            <input matInput type="number" formControlName="sizeBytes">
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Storage key</mat-label>
            <input matInput formControlName="storageKey" placeholder="jobs/77/foto-prima.jpg">
          </mat-form-field>
          <button mat-flat-button color="primary" type="submit" [disabled]="saving() || attachmentForm.invalid">Registra allegato</button>
        </form>

        <h3>Firma cliente</h3>
        <form [formGroup]="signatureForm" (ngSubmit)="addSignature()" class="form-grid">
          <mat-form-field appearance="outline">
            <mat-label>Nome firmatario</mat-label>
            <input matInput formControlName="signerName" placeholder="Mario Rossi">
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Storage key firma</mat-label>
            <input matInput formControlName="storageKey" placeholder="jobs/77/signature.png">
          </mat-form-field>
          <button mat-flat-button color="primary" type="submit" [disabled]="saving() || signatureForm.invalid">Registra firma</button>
        </form>
        <p *ngIf="job.signature"><strong>Firma registrata:</strong> {{ job.signature.signerName }} ({{ job.signature.capturedAt | date:'dd/MM/yyyy HH:mm' }})</p>

        <h3>Completa lavoro</h3>
        <form [formGroup]="completionForm" (ngSubmit)="complete()" class="form-grid">
          <mat-form-field appearance="outline">
            <mat-label>Note completamento</mat-label>
            <textarea matInput rows="3" formControlName="completionNotes"></textarea>
          </mat-form-field>
          <button mat-flat-button color="primary" type="submit" [disabled]="saving() || completionForm.invalid || job.status !== 'IN_PROGRESS'">
            Completa lavoro
          </button>
        </form>

        <h3>Elenco allegati</h3>
        <ul class="attachments">
          <li *ngFor="let item of job.attachments">
            {{ item.type }} - {{ item.fileName }} ({{ item.contentType }}, {{ item.sizeBytes }} bytes)
          </li>
        </ul>

        <p class="error" *ngIf="error()">{{ error() }}</p>
      </mat-card>
    </section>
  `,
  styleUrls: ['./technician-worklist.component.scss']
})
export class TechnicianWorklistComponent implements OnInit {
  private readonly api = inject(TechnicianApiService);
  private readonly inventoryApi = inject(InventoryApiService);
  private readonly fb = inject(FormBuilder);

  readonly jobs = signal<TechnicianJobSummary[]>([]);
  readonly detail = signal<TechnicianJobDetail | null>(null);
  readonly selectedJobId = signal<number | null>(null);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly parts = signal<PartResponse[]>([]);
  readonly materials = signal<JobMaterialResponse[]>([]);

  readonly documentationForm = this.fb.group({
    technicalNotes: this.fb.control<string | null>(''),
    materialsUsed: this.fb.control<string | null>('')
  });

  readonly attachmentForm = this.fb.group({
    type: this.fb.nonNullable.control('PHOTO', Validators.required),
    fileName: this.fb.nonNullable.control('', Validators.required),
    contentType: this.fb.nonNullable.control('image/jpeg', Validators.required),
    sizeBytes: this.fb.nonNullable.control(1, Validators.min(1)),
    storageKey: this.fb.nonNullable.control('', Validators.required)
  });

  readonly signatureForm = this.fb.group({
    signerName: this.fb.nonNullable.control('', Validators.required),
    storageKey: this.fb.nonNullable.control('', Validators.required)
  });

  readonly completionForm = this.fb.group({
    completionNotes: this.fb.nonNullable.control('', Validators.required)
  });

  readonly materialForm = this.fb.group({
    partId: this.fb.control<number | null>(null, Validators.required),
    quantity: this.fb.nonNullable.control(1, Validators.min(1))
  });

  ngOnInit(): void {
    this.loadJobs();
    this.inventoryApi.listParts(0, 100).subscribe((response) => this.parts.set(response.content));
  }

  openJob(jobId: number): void {
    this.selectedJobId.set(jobId);
    this.api.detail(jobId).subscribe({
      next: (detail) => {
        this.detail.set(detail);
        this.loadMaterials(jobId);
      },
      error: () => this.error.set('Impossibile caricare i dettagli del lavoro.')
    });
  }

  start(): void {
    const jobId = this.selectedJobId();
    if (!jobId) {
      return;
    }
    this.runAction(() => this.api.start(jobId), true);
  }

  saveDocumentation(): void {
    const jobId = this.selectedJobId();
    if (!jobId) {
      return;
    }
    const raw = this.documentationForm.getRawValue();
    this.runAction(() => this.api.document(jobId, {
      technicalNotes: raw.technicalNotes,
      materialsUsed: raw.materialsUsed
    }));
  }

  addAttachment(): void {
    const jobId = this.selectedJobId();
    if (!jobId || this.attachmentForm.invalid) {
      return;
    }
    const raw = this.attachmentForm.getRawValue();
    this.saving.set(true);
    this.error.set('');
    this.api.addAttachment(jobId, raw).subscribe({
      next: () => {
        this.attachmentForm.patchValue({ fileName: '', storageKey: '', sizeBytes: 1 });
        this.reloadDetail();
      },
      error: () => {
        this.error.set('Registrazione allegato non riuscita.');
        this.saving.set(false);
      }
    });
  }

  addMaterial(): void {
    const jobId = this.selectedJobId();
    if (!jobId || this.materialForm.invalid) {
      return;
    }
    const raw = this.materialForm.getRawValue();
    this.saving.set(true);
    this.error.set('');
    this.inventoryApi.addMaterial(jobId, {
      partId: raw.partId as number,
      quantity: raw.quantity
    }).subscribe({
      next: () => {
        this.materialForm.patchValue({ partId: null, quantity: 1 });
        this.loadMaterials(jobId);
        this.inventoryApi.listParts(0, 100).subscribe((response) => this.parts.set(response.content));
        this.saving.set(false);
      },
      error: () => {
        this.error.set('Registrazione materiale non riuscita. Verifica scorte e stato lavoro.');
        this.saving.set(false);
      }
    });
  }

  addSignature(): void {
    const jobId = this.selectedJobId();
    if (!jobId || this.signatureForm.invalid) {
      return;
    }
    this.saving.set(true);
    this.error.set('');
    this.api.addSignature(jobId, this.signatureForm.getRawValue()).subscribe({
      next: () => {
        this.signatureForm.reset({ signerName: '', storageKey: '' });
        this.reloadDetail();
      },
      error: () => {
        this.error.set('Registrazione firma non riuscita.');
        this.saving.set(false);
      }
    });
  }

  complete(): void {
    const jobId = this.selectedJobId();
    if (!jobId || this.completionForm.invalid) {
      return;
    }
    this.runAction(() => this.api.complete(jobId, this.completionForm.getRawValue()), true);
  }

  private runAction(action: () => ReturnType<TechnicianApiService['start']>, refreshJobs = false): void {
    this.saving.set(true);
    this.error.set('');
    action().subscribe({
      next: (detail) => {
        this.detail.set(detail);
        if (refreshJobs) {
          this.loadJobs(false);
        }
        this.saving.set(false);
      },
      error: () => {
        this.error.set('Operazione non riuscita. Verifica lo stato del lavoro.');
        this.saving.set(false);
      }
    });
  }

  private loadJobs(selectFirst = true): void {
    this.api.myJobs().subscribe({
      next: (jobs) => {
        this.jobs.set(jobs);
        if (!jobs.length) {
          this.detail.set(null);
          this.selectedJobId.set(null);
          return;
        }
        if (selectFirst && this.selectedJobId() == null) {
          this.openJob(jobs[0].id);
          return;
        }
        if (this.selectedJobId() != null && !jobs.some((job) => job.id === this.selectedJobId())) {
          this.openJob(jobs[0].id);
        }
      },
      error: () => this.error.set('Impossibile caricare i lavori assegnati.')
    });
  }

  private reloadDetail(): void {
    const jobId = this.selectedJobId();
    if (!jobId) {
      this.saving.set(false);
      return;
    }
    this.api.detail(jobId).subscribe({
      next: (detail) => {
        this.detail.set(detail);
        this.saving.set(false);
      },
      error: () => {
        this.error.set('Aggiornamento dettagli non riuscito.');
        this.saving.set(false);
      }
    });
  }

  private loadMaterials(jobId: number): void {
    this.inventoryApi.jobMaterials(jobId).subscribe((materials) => this.materials.set(materials));
  }
}
