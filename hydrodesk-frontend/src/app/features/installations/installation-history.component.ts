import { DatePipe, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { InstallationApiService, ComplianceEvidenceResponse } from './installation-api.service';

@Component({
  selector: 'hd-installation-history',
  standalone: true,
  imports: [DatePipe, NgFor, NgIf, RouterLink, MatButtonModule, MatCardModule],
  template: `
    <section class="history" *ngIf="evidence() as data">
      <header>
        <div>
          <h1>Storico conformita</h1>
          <p>{{ data.installationLabel }} - manutenzione: {{ data.nextServiceDate || '-' }}</p>
        </div>
        <a mat-stroked-button color="primary" routerLink="/jobs/latest">Ultimi lavori</a>
      </header>

      <mat-card *ngFor="let job of data.jobs">
        <h2>Lavoro #{{ job.jobId }} - {{ job.requestType }}</h2>
        <p>Stato: {{ job.status }}</p>
        <p>Pianificato: {{ job.scheduledStart | date:'dd/MM/yyyy HH:mm' }} | Completato: {{ job.completedAt ? (job.completedAt | date:'dd/MM/yyyy HH:mm') : '-' }}</p>
        <p>Note: {{ job.completionNotes || '-' }}</p>

        <h3>Allegati</h3>
        <ul><li *ngFor="let attachment of job.attachments">{{ attachment.type }} - {{ attachment.fileName }}</li></ul>

        <h3>Firma</h3>
        <p>{{ job.signature ? job.signature.signerName + ' - ' + (job.signature.capturedAt | date:'dd/MM/yyyy HH:mm') : '-' }}</p>

        <h3>Materiali</h3>
        <ul><li *ngFor="let material of job.materials">{{ material.partSku }} - {{ material.partName }} x {{ material.quantity }}</li></ul>
      </mat-card>

      <p class="muted" *ngIf="data.jobs.length === 0">Nessun intervento collegato.</p>
    </section>
  `,
  styles: [`
    .history { display: grid; gap: 14px; }
    header { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    h1, h2, h3 { margin: 0 0 8px; }
    p { margin: 0 0 10px; color: #526070; }
    mat-card { padding: 18px; border: 1px solid #d7e3f4; box-shadow: 0 10px 24px rgba(16, 56, 96, 0.08); }
    ul { margin: 0 0 12px; padding-left: 18px; }
    .muted { color: #5f6b7a; }
    @media (max-width: 700px) { header { align-items: flex-start; flex-direction: column; } }
  `]
})
export class InstallationHistoryComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(InstallationApiService);

  readonly evidence = signal<ComplianceEvidenceResponse | null>(null);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.api.compliance(id).subscribe((response) => this.evidence.set(response));
  }
}
