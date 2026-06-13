import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { PagedResponse } from '../../core/api/paged-response.model';
import { NotificationApiService, NotificationLogResponse } from './notification-api.service';
import { NotificationLogComponent } from './notification-log.component';

describe('NotificationLogComponent', () => {
  it('loads notification logs and retries failed attempts', () => {
    const api = jasmine.createSpyObj<NotificationApiService>('NotificationApiService', ['list', 'retry', 'queueDueReminders']);
    const failed: NotificationLogResponse = {
      id: 12,
      jobId: 77,
      customerId: 10,
      channel: 'WHATSAPP',
      eventType: 'JOB_COMPLETED',
      recipientPhone: '+39021234567',
      payloadSummary: 'Job 77 completed',
      provider: 'dev-stub',
      providerMessageId: null,
      status: 'FAILED',
      attemptCount: 1,
      lastAttemptAt: '2026-06-03T08:00:00Z',
      errorMessage: 'provider unavailable',
      createdAt: '2026-06-03T08:00:00Z',
      updatedAt: '2026-06-03T08:00:00Z'
    };
    const retried: NotificationLogResponse = {
      ...failed,
      providerMessageId: 'msg-12',
      status: 'SENT',
      attemptCount: 2,
      errorMessage: null
    };
    const page: PagedResponse<NotificationLogResponse> = {
      content: [failed],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true
    };
    api.list.and.returnValue(of(page));
    api.retry.and.returnValue(of(retried));
    api.queueDueReminders.and.returnValue(of({ queued: 0 }));

    TestBed.configureTestingModule({
      imports: [NotificationLogComponent],
      providers: [{ provide: NotificationApiService, useValue: api }]
    });

    const fixture = TestBed.createComponent(NotificationLogComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.logs()[0].status).toBe('FAILED');

    fixture.componentInstance.retry(failed);

    expect(api.retry).toHaveBeenCalledWith(12);
    expect(fixture.componentInstance.logs()[0].status).toBe('SENT');
    expect(fixture.componentInstance.logs()[0].attemptCount).toBe(2);
  });
});
