import { CurrencyPipe, DecimalPipe, NgFor, NgIf, PercentPipe } from '@angular/common';
import { Component, Inject, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { JobProfitability, ProfitabilityResponse, ReportApiService, TeamPerformance } from './report-api.service';

type MonthlyPoint = {
  label: string;
  quoted: number;
  cost: number;
  margin: number;
  losses: number;
};

@Component({
  selector: 'hd-report-charts',
  standalone: true,
  imports: [CurrencyPipe, NgFor, NgIf, ReactiveFormsModule, MatButtonModule, MatCardModule, MatDatepickerModule, MatDialogModule, MatFormFieldModule, MatInputModule, PercentPipe],
  template: `
    <section class="reports-page">
      <header>
        <div>
          <h1>Report marginalita</h1>
          <p>Analisi grafica di preventivi, costi, lavori in perdita e performance delle squadre.</p>
        </div>
      </header>

      <form [formGroup]="filters" (ngSubmit)="load()" class="filters">
        <mat-form-field appearance="outline">
          <mat-label>Da</mat-label>
          <input matInput [matDatepicker]="fromPicker" formControlName="from">
          <mat-datepicker-toggle matIconSuffix [for]="fromPicker"></mat-datepicker-toggle>
          <mat-datepicker #fromPicker></mat-datepicker>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>A</mat-label>
          <input matInput [matDatepicker]="toPicker" formControlName="to">
          <mat-datepicker-toggle matIconSuffix [for]="toPicker"></mat-datepicker-toggle>
          <mat-datepicker #toPicker></mat-datepicker>
        </mat-form-field>
        <button mat-flat-button color="primary" type="submit">Aggiorna</button>
      </form>

      <div class="stats" *ngIf="report() as data">
        <mat-card><span>Lavori</span><strong>{{ data.totalJobs }}</strong></mat-card>
        <mat-card><span>In perdita</span><strong>{{ data.lossMakingJobs }}</strong></mat-card>
        <mat-card><span>Margine totale</span><strong [class.negative]="data.totalMargin < 0">{{ data.totalMargin | currency:'EUR':'symbol':'1.2-2' }}</strong></mat-card>
      </div>

      <div class="chart-grid" *ngIf="report() as data">
        <mat-card class="wide-card">
          <h2>Performance negative per team</h2>
          <div class="team-chart" *ngIf="teamPerformances().length; else noData">
            <article class="team-row" *ngFor="let team of teamPerformances()">
              <div class="team-main">
                <strong>{{ team.teamName }}</strong>
                <small>{{ team.jobCount }} lavori - {{ team.lossCount }} in perdita - {{ team.nearQuoteCount }} oltre il 90% del preventivo</small>
              </div>
              <div class="team-risk">
                <span class="risk-track">
                  <span class="risk-bar" [class.loss]="team.lossCount > 0" [style.width.%]="teamRiskWidth(team)"></span>
                </span>
                <strong>{{ team.averageCostRatio | percent:'1.0-0' }}</strong>
              </div>
              <span class="team-margin" [class.negative]="team.totalMargin < 0">{{ team.totalMargin | currency:'EUR':'symbol':'1.0-0' }}</span>
            </article>
          </div>
        </mat-card>

        <mat-card>
          <h2>Margine per mese</h2>
          <div class="bar-chart" *ngIf="monthly().length; else noData">
            <div class="bar-row" *ngFor="let month of monthly()">
              <span class="label">{{ month.label }}</span>
              <div class="track">
                <span class="bar" [class.loss]="month.margin < 0" [style.width.%]="marginWidth(month.margin)"></span>
              </div>
              <strong [class.negative]="month.margin < 0">{{ month.margin | currency:'EUR':'symbol':'1.0-0' }}</strong>
            </div>
          </div>
        </mat-card>

        <mat-card>
          <h2>Lavori in perdita per mese</h2>
          <div class="loss-chart" *ngIf="monthly().length; else noData">
            <div class="loss-column" *ngFor="let month of monthly()">
              <div class="loss-bar" [style.height.%]="lossHeight(month.losses)"></div>
              <strong>{{ month.losses }}</strong>
              <span>{{ month.label }}</span>
            </div>
          </div>
        </mat-card>

        <mat-card class="wide-card">
          <h2>Preventivo vs costo</h2>
          <div class="stack-list" *ngIf="jobsByRisk().length; else noData">
            <button class="stack-item" type="button" *ngFor="let job of jobsByRisk()" (click)="openCostBreakdown(job)">
              <div class="stack-head">
                <strong>#{{ job.jobId }} {{ job.customerName }}</strong>
                <span [class.negative]="job.margin < 0">{{ job.margin | currency:'EUR':'symbol':'1.2-2' }}</span>
              </div>
              <div class="dual-track" aria-hidden="true">
                <span class="quote" [style.width.%]="costWidth(job.quotedAmount, job.totalCost, job.quotedAmount)"></span>
                <span class="cost" [style.width.%]="costWidth(job.totalCost, job.totalCost, job.quotedAmount)"></span>
              </div>
              <small>Preventivo {{ job.quotedAmount | currency:'EUR':'symbol':'1.0-0' }} - costo {{ job.totalCost | currency:'EUR':'symbol':'1.0-0' }} - {{ job.teamName }}</small>
            </button>
          </div>
        </mat-card>
      </div>

      <p class="error" *ngIf="error()">{{ error() }}</p>
      <ng-template #noData><p class="muted">Nessun dato nel periodo selezionato.</p></ng-template>
    </section>
  `,
  styles: [`
    .reports-page { display: grid; gap: 18px; }
    header, .filters { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .filters { justify-content: flex-start; align-items: start; flex-wrap: wrap; }
    h1, h2 { margin: 0; }
    p { margin: 4px 0 0; color: #526070; }
    mat-card { border: 1px solid #9db5d1; border-radius: 8px; background: #f7fbff; box-shadow: 0 10px 24px rgba(18, 43, 70, .08); }
    .stats { display: grid; grid-template-columns: repeat(3, minmax(180px, 1fr)); gap: 14px; }
    .stats span { color: #526070; font-size: .82rem; text-transform: uppercase; }
    .stats strong { display: block; font-size: 2rem; margin-top: 6px; }
    .chart-grid { display: grid; grid-template-columns: 1.15fr .85fr; gap: 16px; }
    .wide-card { grid-column: 1 / -1; }
    .bar-chart, .stack-list, .team-chart { display: grid; gap: 10px; margin-top: 16px; }
    .bar-row { display: grid; grid-template-columns: 52px 1fr 110px; align-items: center; gap: 10px; }
    .track, .dual-track, .risk-track { position: relative; height: 22px; border: 1px solid #8aa6c5; border-radius: 999px; background: #e8f1fb; overflow: hidden; }
    .bar { display: block; height: 100%; background: #1f7a47; }
    .bar.loss, .risk-bar.loss { background: #b42318; }
    .loss-chart { display: flex; align-items: end; gap: 10px; height: 260px; margin-top: 16px; padding: 12px; border: 1px solid #8aa6c5; border-radius: 8px; background: #e8f1fb; }
    .loss-column { display: grid; grid-template-rows: 1fr auto auto; align-items: end; justify-items: center; flex: 1; min-width: 34px; height: 100%; }
    .loss-bar { width: 100%; min-height: 4px; border-radius: 8px 8px 0 0; background: #b42318; }
    .loss-column span { font-size: .76rem; color: #526070; }
    .team-row { display: grid; grid-template-columns: minmax(260px, 1fr) minmax(220px, .55fr) 130px; align-items: center; gap: 14px; padding: 12px; border: 1px solid #a9bfd8; border-radius: 8px; background: #ffffff; }
    .team-main { display: grid; gap: 4px; }
    .team-risk { display: grid; grid-template-columns: 1fr 58px; align-items: center; gap: 10px; }
    .risk-bar { display: block; height: 100%; background: #d89b20; }
    .team-margin { text-align: right; font-weight: 700; }
    .stack-item { display: grid; gap: 8px; padding: 12px; border: 1px solid #a9bfd8; border-radius: 8px; background: #ffffff; color: inherit; cursor: pointer; text-align: left; }
    .stack-item:hover { border-color: #476f9d; box-shadow: 0 8px 18px rgba(18, 43, 70, .12); }
    .stack-head { display: flex; justify-content: space-between; gap: 12px; }
    .dual-track { height: 28px; }
    .dual-track .quote, .dual-track .cost { position: absolute; left: 0; top: 0; height: 50%; }
    .dual-track .quote { background: #1f7a47; }
    .dual-track .cost { top: 50%; background: #b42318; }
    small { display: block; color: #526070; margin-top: 4px; }
    .negative { color: #b42318; }
    .muted { color: #5f6b7a; }
    .error { color: #b00020; }
    @media (max-width: 900px) {
      header { align-items: flex-start; flex-direction: column; }
      .stats, .chart-grid, .team-row { grid-template-columns: 1fr; }
      .team-margin { text-align: left; }
    }
  `]
})
export class ReportChartsComponent implements OnInit {
  private readonly api = inject(ReportApiService);
  private readonly dialog = inject(MatDialog);
  private readonly fb = inject(FormBuilder);

  readonly report = signal<ProfitabilityResponse | null>(null);
  readonly error = signal('');
  readonly filters = this.fb.group({
    from: this.fb.control<Date | null>(new Date(2025, 0, 1)),
    to: this.fb.control<Date | null>(new Date(2025, 11, 31))
  });
  readonly monthly = computed(() => this.toMonthly(this.report()?.jobs ?? []));
  readonly jobsByRisk = computed(() => [...(this.report()?.jobs ?? [])]
    .sort((a, b) => this.costRatio(b) - this.costRatio(a))
    .slice(0, 12));
  readonly teamPerformances = computed(() => [...(this.report()?.teamPerformances ?? [])]
    .sort((a, b) => {
      const lossDelta = b.lossCount - a.lossCount;
      return lossDelta !== 0 ? lossDelta : b.averageCostRatio - a.averageCostRatio;
    })
    .slice(0, 8));

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    const raw = this.filters.getRawValue();
    this.error.set('');
    this.api.profitability(this.formatDate(raw.from), this.formatDate(raw.to)).subscribe({
      next: (response) => this.report.set(response),
      error: () => this.error.set('Report non disponibile.')
    });
  }

  openCostBreakdown(job: JobProfitability): void {
    this.dialog.open(JobCostBreakdownDialogComponent, {
      width: '920px',
      maxWidth: '96vw',
      data: job
    });
  }

  marginWidth(margin: number): number {
    const max = Math.max(...this.monthly().map((month) => Math.abs(month.margin)), 1);
    return Math.max(4, Math.round((Math.abs(margin) / max) * 100));
  }

  lossHeight(losses: number): number {
    const max = Math.max(...this.monthly().map((month) => month.losses), 1);
    return Math.max(4, Math.round((losses / max) * 100));
  }

  costWidth(value: number, totalCost: number, quotedAmount: number): number {
    return Math.max(4, Math.round((value / Math.max(totalCost, quotedAmount, 1)) * 100));
  }

  teamRiskWidth(team: TeamPerformance): number {
    return Math.min(100, Math.max(4, Math.round(team.averageCostRatio * 100)));
  }

  private costRatio(job: JobProfitability): number {
    return job.quotedAmount > 0 ? job.totalCost / job.quotedAmount : 0;
  }

  private toMonthly(jobs: JobProfitability[]): MonthlyPoint[] {
    const formatter = new Intl.DateTimeFormat('it-IT', { month: 'short' });
    const map = new Map<string, MonthlyPoint>();
    jobs.forEach((job) => {
      const date = new Date(job.scheduledStart);
      const key = `${date.getFullYear()}-${date.getMonth()}`;
      const current = map.get(key) ?? { label: formatter.format(date), quoted: 0, cost: 0, margin: 0, losses: 0 };
      current.quoted += job.quotedAmount;
      current.cost += job.totalCost;
      current.margin += job.margin;
      current.losses += job.loss ? 1 : 0;
      map.set(key, current);
    });
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, value]) => value);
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
  selector: 'hd-job-cost-breakdown-dialog',
  standalone: true,
  imports: [CurrencyPipe, DecimalPipe, NgFor, NgIf, MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>Costi lavoro #{{ data.jobId }} - {{ data.customerName }}</h2>
    <mat-dialog-content class="content">
      <section class="summary">
        <div><span>Preventivo</span><strong>{{ data.quotedAmount | currency:'EUR':'symbol':'1.2-2' }}</strong></div>
        <div><span>Magazzino netto</span><strong>{{ data.netMaterialCost | currency:'EUR':'symbol':'1.2-2' }}</strong></div>
        <div><span>Manodopera</span><strong>{{ data.laborCost | currency:'EUR':'symbol':'1.2-2' }}</strong></div>
        <div><span>Margine</span><strong [class.negative]="data.margin < 0">{{ data.margin | currency:'EUR':'symbol':'1.2-2' }}</strong></div>
      </section>

      <section class="detail-section">
        <h3>Costi magazzino</h3>
        <div class="table-wrap" *ngIf="data.materialLines.length; else noMaterials">
          <table>
            <thead>
              <tr>
                <th>Codice</th>
                <th>Materiale</th>
                <th>Prelevati</th>
                <th>Restituiti</th>
                <th>Costo unitario</th>
                <th>Lordo</th>
                <th>Reso</th>
                <th>Netto</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let line of data.materialLines">
                <td>{{ line.partSku }}</td>
                <td>{{ line.partName }}</td>
                <td>{{ line.quantity }}</td>
                <td>{{ line.returnedQuantity }}</td>
                <td>{{ line.unitCostSnapshot | currency:'EUR':'symbol':'1.2-2' }}</td>
                <td>{{ line.grossCost | currency:'EUR':'symbol':'1.2-2' }}</td>
                <td>{{ line.returnedCost | currency:'EUR':'symbol':'1.2-2' }}</td>
                <td>{{ line.netCost | currency:'EUR':'symbol':'1.2-2' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <ng-template #noMaterials><p class="muted">Nessun movimento di magazzino associato.</p></ng-template>
      </section>

      <section class="detail-section">
        <h3>Costo giornata tecnici</h3>
        <div class="table-wrap" *ngIf="data.team.length; else noTeam">
          <table>
            <thead>
              <tr>
                <th>Tecnico</th>
                <th>Seniority</th>
                <th>Costo giornata</th>
                <th>Giornate stimate</th>
                <th>Quota costo</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let member of data.team">
                <td>{{ member.name }}</td>
                <td>{{ member.seniority }}</td>
                <td>{{ member.dailyCost | currency:'EUR':'symbol':'1.2-2' }}</td>
                <td>{{ laborDays() | number:'1.0-2' }}</td>
                <td>{{ member.dailyCost * laborDays() | currency:'EUR':'symbol':'1.2-2' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <ng-template #noTeam><p class="muted">Nessuna squadra associata al lavoro.</p></ng-template>
      </section>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Chiudi</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .content { display: grid; gap: 18px; }
    .summary { display: grid; grid-template-columns: repeat(4, minmax(130px, 1fr)); gap: 10px; }
    .summary div { padding: 12px; border: 1px solid #a9bfd8; border-radius: 8px; background: #f7fbff; }
    .summary span { display: block; color: #526070; font-size: .78rem; text-transform: uppercase; }
    .summary strong { display: block; margin-top: 6px; font-size: 1.15rem; }
    h3 { margin: 0 0 10px; }
    .table-wrap { overflow-x: auto; border: 1px solid #a9bfd8; border-radius: 8px; background: #ffffff; }
    table { width: 100%; border-collapse: collapse; min-width: 760px; }
    th, td { padding: 10px 12px; border-bottom: 1px solid #d8e4f1; text-align: center; }
    th { color: #526070; font-size: .78rem; text-transform: uppercase; background: #e8f1fb; }
    tr:last-child td { border-bottom: 0; }
    .negative { color: #b42318; }
    .muted { color: #5f6b7a; }
    @media (max-width: 760px) { .summary { grid-template-columns: 1fr 1fr; } }
  `]
})
export class JobCostBreakdownDialogComponent {
  constructor(@Inject(MAT_DIALOG_DATA) readonly data: JobProfitability) {}

  laborDays(): number {
    const dailyTeamCost = (this.data.team ?? []).reduce((sum, member) => sum + Number(member.dailyCost ?? 0), 0);
    if (dailyTeamCost <= 0) {
      return 0;
    }
    return Number((Number(this.data.laborCost ?? 0) / dailyTeamCost).toFixed(2));
  }
}
