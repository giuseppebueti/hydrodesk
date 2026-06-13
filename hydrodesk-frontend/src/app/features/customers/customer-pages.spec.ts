import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { PagedResponse } from '../../core/api/paged-response.model';
import { CustomerApiService } from './customer-api.service';
import { CreateCustomerDialogComponent, CustomerPagesComponent } from './customer-pages';
import { InstallationApiService } from '../installations/installation-api.service';
import { MatDialogRef } from '@angular/material/dialog';

describe('CustomerPagesComponent', () => {
  it('loads paged customers into the table', () => {
    const customers = jasmine.createSpyObj<CustomerApiService>('CustomerApiService', ['list', 'create', 'detail']);
    const installations = jasmine.createSpyObj<InstallationApiService>('InstallationApiService', ['list', 'create']);
    const page: PagedResponse<any> = {
      content: [customer()],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true
    };
    customers.list.and.returnValue(of(page));
    installations.list.and.returnValue(of({ ...page, content: [] }));

    TestBed.configureTestingModule({
      imports: [CustomerPagesComponent],
      providers: [
        { provide: CustomerApiService, useValue: customers },
        { provide: InstallationApiService, useValue: installations }
      ]
    });

    const fixture = TestBed.createComponent(CustomerPagesComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.customers()[0].duplicateWarnings).toContain('Phone matches another customer.');
  });

  it('creates a customer from the create modal', () => {
    const customers = jasmine.createSpyObj<CustomerApiService>('CustomerApiService', ['create']);
    const dialogRef = jasmine.createSpyObj<MatDialogRef<CreateCustomerDialogComponent, boolean>>('MatDialogRef', ['close']);
    customers.create.and.returnValue(of({
      ...customer(),
      installations: [],
      serviceHistory: []
    }));

    TestBed.configureTestingModule({
      imports: [CreateCustomerDialogComponent],
      providers: [
        { provide: CustomerApiService, useValue: customers },
        { provide: MatDialogRef, useValue: dialogRef }
      ]
    });

    const fixture = TestBed.createComponent(CreateCustomerDialogComponent);
    fixture.componentInstance.form.patchValue({
      fullName: 'Mario Rossi',
      phone: '+39021234567'
    });

    fixture.componentInstance.save();

    expect(customers.create).toHaveBeenCalled();
    expect(dialogRef.close).toHaveBeenCalledWith(true);
  });

  function customer() {
    return {
      id: 7,
      type: 'RESIDENTIAL' as const,
      fullName: 'Mario Rossi',
      companyName: null,
      phone: '+39021234567',
      email: null,
      status: 'ACTIVE' as const,
      duplicateWarnings: ['Phone matches another customer.'],
      taxCode: null,
      vatNumber: null,
      whatsappPhone: null,
      address: null,
      notes: null
    };
  }
});
