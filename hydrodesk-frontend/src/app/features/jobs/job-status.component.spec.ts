import { TestBed } from '@angular/core/testing';
import { throwError } from 'rxjs';
import { JobStatusComponent } from './job-status.component';
import { JobStatusService } from './job-status.service';

describe('JobStatusComponent', () => {
  it('shows business error when transition fails', () => {
    const service = jasmine.createSpyObj<JobStatusService>('JobStatusService', ['transition']);
    service.transition.and.returnValue(throwError(() => ({
      error: { message: 'Invalid lifecycle transition from SCHEDULED to PAID' }
    })));

    TestBed.configureTestingModule({
      imports: [JobStatusComponent],
      providers: [{ provide: JobStatusService, useValue: service }]
    });

    const fixture = TestBed.createComponent(JobStatusComponent);
    fixture.componentInstance.jobId = 77;
    fixture.componentInstance.currentStatus = 'SCHEDULED';
    fixture.detectChanges();

    fixture.componentInstance.form.patchValue({ targetStatus: 'PAID' });
    fixture.componentInstance.submit();

    expect(service.transition).toHaveBeenCalled();
    expect(fixture.componentInstance.error()).toContain('Invalid lifecycle transition');
  });
});
