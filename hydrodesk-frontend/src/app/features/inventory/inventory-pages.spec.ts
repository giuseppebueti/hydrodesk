import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { PagedResponse } from '../../core/api/paged-response.model';
import { InventoryApiService, PartResponse } from './inventory-api.service';
import { InventoryPagesComponent } from './inventory-pages';

describe('InventoryPagesComponent', () => {
  it('shows low-stock parts from alert view', () => {
    const api = jasmine.createSpyObj<InventoryApiService>('InventoryApiService', ['listParts', 'lowStock', 'createPart']);
    const part: PartResponse = {
      id: 9,
      sku: 'FILTER-STD',
      name: 'HVAC standard filter',
      description: null,
      stockQuantity: 4,
      minStockThreshold: 6,
      unitCost: 12,
      active: true,
      lowStock: true
    };
    const page: PagedResponse<PartResponse> = {
      content: [part],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true
    };
    api.listParts.and.returnValue(of(page));
    api.lowStock.and.returnValue(of([part]));

    TestBed.configureTestingModule({
      imports: [InventoryPagesComponent],
      providers: [{ provide: InventoryApiService, useValue: api }]
    });

    const fixture = TestBed.createComponent(InventoryPagesComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.lowStock()[0].sku).toBe('FILTER-STD');
    expect(fixture.componentInstance.parts()[0].lowStock).toBeTrue();
  });
});
