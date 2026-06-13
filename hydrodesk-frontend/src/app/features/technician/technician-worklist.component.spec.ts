import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { TechnicianApiService, TechnicianJobDetail, TechnicianJobSummary } from './technician-api.service';
import { TechnicianWorklistComponent } from './technician-worklist.component';
import { InventoryApiService } from '../inventory/inventory-api.service';

describe('TechnicianWorklistComponent', () => {
  it('loads assigned jobs and starts a scheduled job', () => {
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
    const inProgress: TechnicianJobDetail = {
      id: 77,
      serviceRequestId: 42,
      customerId: 10,
      customerName: 'Mario Rossi',
      installationId: null,
      location: 'Via Roma 1',
      requestType: 'REPAIR',
      scheduledStart: '2026-06-01T08:00:00Z',
      scheduledEnd: '2026-06-01T09:00:00Z',
      status: 'IN_PROGRESS',
      startedAt: '2026-06-01T08:05:00Z',
      completedAt: null,
      internalNotes: null,
      completionNotes: null,
      attachments: [],
      signature: null
    };

    api.myJobs.and.returnValue(of([summary]));
    api.detail.and.returnValue(of(inProgress));
    api.start.and.returnValue(of(inProgress));
    api.document.and.returnValue(of(inProgress));
    api.addAttachment.and.returnValue(of({
      id: 1,
      jobId: 77,
      installationId: null,
      type: 'PHOTO',
      fileName: 'before.jpg',
      contentType: 'image/jpeg',
      sizeBytes: 1024,
      storageKey: 'jobs/77/before.jpg',
      uploadedBy: 3,
      uploadedAt: '2026-06-01T08:15:00Z'
    }));
    api.addSignature.and.returnValue(of({
      id: 2,
      jobId: 77,
      signerName: 'Mario Rossi',
      capturedAt: '2026-06-01T08:45:00Z',
      storageKey: 'jobs/77/signature.png'
    }));
    api.complete.and.returnValue(of({
      ...inProgress,
      status: 'COMPLETED',
      completedAt: '2026-06-01T09:00:00Z',
      completionNotes: 'Work completed.'
    }));
    inventory.listParts.and.returnValue(of({
      content: [],
      page: 0,
      size: 100,
      totalElements: 0,
      totalPages: 0,
      first: true,
      last: true
    }));
    inventory.jobMaterials.and.returnValue(of([]));

    TestBed.configureTestingModule({
      imports: [TechnicianWorklistComponent],
      providers: [
        { provide: TechnicianApiService, useValue: api },
        { provide: InventoryApiService, useValue: inventory }
      ]
    });

    const fixture = TestBed.createComponent(TechnicianWorklistComponent);
    fixture.detectChanges();

    fixture.componentInstance.start();

    expect(api.myJobs).toHaveBeenCalled();
    expect(api.detail).toHaveBeenCalledWith(77);
    expect(api.start).toHaveBeenCalledWith(77);
    expect(fixture.componentInstance.detail()?.status).toBe('IN_PROGRESS');
  });
});
