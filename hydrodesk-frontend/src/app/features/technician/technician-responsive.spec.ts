import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { PagedResponse } from '../../core/api/paged-response.model';
import { InventoryApiService, PartResponse } from '../inventory/inventory-api.service';
import { TechnicianApiService, TechnicianJobDetail, TechnicianJobSummary } from './technician-api.service';
import { TechnicianWorklistComponent } from './technician-worklist.component';

describe('TechnicianWorklistComponent responsive layout', () => {
  it('renders worklist and detail controls inside a 375px viewport without horizontal overflow', () => {
    const api = jasmine.createSpyObj<TechnicianApiService>('TechnicianApiService', [
      'myJobs',
      'detail',
      'start',
      'document',
      'addAttachment',
      'addSignature',
      'complete'
    ]);
    const inventory = jasmine.createSpyObj<InventoryApiService>('InventoryApiService', ['listParts', 'jobMaterials', 'addMaterial']);
    const summary: TechnicianJobSummary = {
      id: 77,
      serviceRequestId: 42,
      customerId: 10,
      customerName: 'Mario Rossi',
      location: 'Via Roma 1',
      requestType: 'REPAIR',
      scheduledStart: '2026-06-01T08:00:00Z',
      scheduledEnd: '2026-06-01T09:00:00Z',
      status: 'SCHEDULED',
      startedAt: null,
      completedAt: null
    };
    const detail: TechnicianJobDetail = {
      ...summary,
      installationId: null,
      internalNotes: null,
      completionNotes: null,
      attachments: [],
      signature: null
    };
    const partsPage: PagedResponse<PartResponse> = {
      content: [],
      page: 0,
      size: 100,
      totalElements: 0,
      totalPages: 0,
      first: true,
      last: true
    };
    api.myJobs.and.returnValue(of([summary]));
    api.detail.and.returnValue(of(detail));
    inventory.listParts.and.returnValue(of(partsPage));
    inventory.jobMaterials.and.returnValue(of([]));

    TestBed.configureTestingModule({
      imports: [TechnicianWorklistComponent],
      providers: [
        { provide: TechnicianApiService, useValue: api },
        { provide: InventoryApiService, useValue: inventory }
      ]
    });

    const fixture = TestBed.createComponent(TechnicianWorklistComponent);
    const host = fixture.nativeElement as HTMLElement;
    host.style.display = 'block';
    host.style.width = '375px';
    fixture.detectChanges();

    const page = host.querySelector('.technician-page') as HTMLElement;
    const startButton = Array.from(host.querySelectorAll('button')).find((button) => button.textContent?.includes('Avvia lavoro'));

    expect(page).toBeTruthy();
    expect(startButton).toBeTruthy();
    expect(host.scrollWidth).toBeLessThanOrEqual(390);
  });
});
