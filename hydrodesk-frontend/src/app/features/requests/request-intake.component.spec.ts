import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { PagedResponse } from '../../core/api/paged-response.model';
import { CustomerApiService } from '../customers/customer-api.service';
import { RequestApiService } from './request-api.service';
import { CreateRequestDialogComponent, RequestPagesComponent } from './request-pages';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideNativeDateAdapter } from '@angular/material/core';

describe('RequestPagesComponent', () => {
  it('loads paged requests and customers', () => {
    const customers = jasmine.createSpyObj<CustomerApiService>('CustomerApiService', ['list']);
    const requests = jasmine.createSpyObj<RequestApiService>('RequestApiService', ['list', 'create']);
    const customersPage: PagedResponse<any> = { content: [customer()], page: 0, size: 100, totalElements: 1, totalPages: 1, first: true, last: true };
    const requestsPage: PagedResponse<any> = { content: [request()], page: 0, size: 20, totalElements: 1, totalPages: 1, first: true, last: true };
    customers.list.and.returnValue(of(customersPage));
    requests.list.and.returnValue(of(requestsPage));

    TestBed.configureTestingModule({
      imports: [RequestPagesComponent],
      providers: [
        { provide: CustomerApiService, useValue: customers },
        { provide: RequestApiService, useValue: requests }
      ]
    });

    const fixture = TestBed.createComponent(RequestPagesComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.requests()[0].priority).toBe('EMERGENCY');
  });

  it('forces emergency priority for emergency intake in modal', () => {
    const requests = jasmine.createSpyObj<RequestApiService>('RequestApiService', ['create']);
    const dialogRef = jasmine.createSpyObj<MatDialogRef<CreateRequestDialogComponent, boolean>>('MatDialogRef', ['close']);
    requests.create.and.returnValue(of({
      ...request(),
      id: 7
    }));

    TestBed.configureTestingModule({
      imports: [CreateRequestDialogComponent],
      providers: [
        provideNativeDateAdapter(),
        { provide: RequestApiService, useValue: requests },
        { provide: MatDialogRef, useValue: dialogRef },
        { provide: MAT_DIALOG_DATA, useValue: { customers: [customer()], installations: [] } }
      ]
    });

    const fixture = TestBed.createComponent(CreateRequestDialogComponent);
    fixture.detectChanges();
    fixture.componentInstance.form.patchValue({
      customerId: 10,
      location: 'Via Roma 1',
      type: 'EMERGENCY',
      description: 'Water leak',
      sourceChannel: 'PHONE'
    });
    fixture.componentInstance.save();

    const payload = requests.create.calls.mostRecent().args[0];
    expect(payload.priority).toBe('EMERGENCY');
    expect(dialogRef.close).toHaveBeenCalledWith(true);
  });

  function customer() {
    return {
      id: 10,
      type: 'RESIDENTIAL' as const,
      fullName: 'Mario Rossi',
      companyName: null,
      phone: '+39021234567',
      email: null,
      status: 'ACTIVE' as const,
      duplicateWarnings: []
    };
  }

  function request() {
    return {
      id: 7,
      customerId: 10,
      customerName: 'Mario Rossi',
      installationId: null,
      location: 'Via Roma 1',
      type: 'EMERGENCY' as const,
      description: 'Water leak',
      priority: 'EMERGENCY' as const,
      sourceChannel: 'PHONE' as const,
      preferredAppointmentAt: null,
      status: 'RECEIVED' as const,
      createdAt: null,
      updatedAt: null
    };
  }
});
