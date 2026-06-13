import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { DispatchCalendarComponent, ScheduleDialogComponent } from './dispatch-calendar.component';
import { CalendarApiService } from './calendar-api.service';
import { JobApiService } from '../jobs/job-api.service';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideNativeDateAdapter } from '@angular/material/core';

describe('DispatchCalendarComponent', () => {
  it('loads unscheduled requests, active technicians, and planned jobs', () => {
    const calendar = jasmine.createSpyObj<CalendarApiService>('CalendarApiService', ['unscheduled', 'schedule']);
    const jobs = jasmine.createSpyObj<JobApiService>('JobApiService', ['list', 'technicians']);
    calendar.unscheduled.and.returnValue(of([request()]));
    calendar.schedule.and.returnValue(of(job()));
    jobs.list.and.returnValue(of([job()]));
    jobs.technicians.and.returnValue(of([{ id: 5, userId: 3, name: 'Technician', seniority: 'SENIOR', dailyCost: 260, active: true }]));

    TestBed.configureTestingModule({
      imports: [DispatchCalendarComponent],
      providers: [
        provideNativeDateAdapter(),
        { provide: CalendarApiService, useValue: calendar },
        { provide: JobApiService, useValue: jobs }
      ]
    });

    const fixture = TestBed.createComponent(DispatchCalendarComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.unscheduled()[0].id).toBe(42);
    expect(fixture.componentInstance.jobs()[0].technicians[0].seniority).toBe('SENIOR');
  });

  it('schedules a selected request from the modal with technician team ids', () => {
    const calendar = jasmine.createSpyObj<CalendarApiService>('CalendarApiService', ['schedule']);
    const dialogRef = jasmine.createSpyObj<MatDialogRef<ScheduleDialogComponent, boolean>>('MatDialogRef', ['close']);
    calendar.schedule.and.returnValue(of(job()));

    TestBed.configureTestingModule({
      imports: [ScheduleDialogComponent],
      providers: [
        provideNativeDateAdapter(),
        { provide: CalendarApiService, useValue: calendar },
        { provide: MatDialogRef, useValue: dialogRef },
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            requests: [request()],
            technicians: [{ id: 5, userId: 3, name: 'Technician', seniority: 'SENIOR', dailyCost: 260, active: true }],
            initialRequestId: 42
          }
        }
      ]
    });

    const fixture = TestBed.createComponent(ScheduleDialogComponent);
    const component = fixture.componentInstance;
    component.form.patchValue({
      technicianIds: [5],
      scheduledStartDate: new Date('2026-06-01T00:00:00Z'),
      scheduledStartHour: 8,
      scheduledStartMinute: 0,
      scheduledEndDate: new Date('2026-06-01T00:00:00Z'),
      scheduledEndHour: 9,
      scheduledEndMinute: 0
    });
    component.save();

    expect(calendar.schedule).toHaveBeenCalledWith(42, jasmine.objectContaining({ technicianIds: [5] }));
    expect(dialogRef.close).toHaveBeenCalledWith(true);
  });

  function request() {
    return {
      id: 42,
      customerId: 10,
      customerName: 'Mario Rossi',
      installationId: null,
      location: 'Via Roma 1',
      type: 'REPAIR' as const,
      description: 'Boiler issue',
      priority: 'HIGH' as const,
      sourceChannel: 'PHONE' as const,
      preferredAppointmentAt: null,
      status: 'RECEIVED' as const,
      createdAt: null,
      updatedAt: null
    };
  }

  function job() {
    return {
      id: 70,
      serviceRequestId: 42,
      customerId: 10,
      customerName: 'Mario Rossi',
      installationId: null,
      requestType: 'REPAIR' as const,
      technicians: [{ id: 5, name: 'Technician', seniority: 'SENIOR' as const }],
      scheduledStart: '2026-06-01T08:00:00Z',
      scheduledEnd: '2026-06-01T09:00:00Z',
      status: 'SCHEDULED' as const
    };
  }
});
