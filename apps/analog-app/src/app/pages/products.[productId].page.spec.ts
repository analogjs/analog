import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@analogjs/router/signals';

import ProductDetailsComponent from './products.[productId].page';

it('updates the displayed product when the typed route parameter changes', async () => {
  const params = signal({ productId: '1' });
  const products = [
    { id: 1, name: 'First phone', price: 100, description: '' },
    { id: 2, name: 'Second phone', price: 200, description: '' },
  ];
  TestBed.configureTestingModule({
    imports: [ProductDetailsComponent],
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      {
        provide: ActivatedRoute,
        useValue: {
          params,
          data: signal({ load: { products } }),
          url: signal([]),
          parent: null,
          routeConfig: null,
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(ProductDetailsComponent);
  const http = TestBed.inject(HttpTestingController);
  await fixture.whenStable();
  expect(fixture.nativeElement.querySelector('h3').textContent).toBe(
    'First phone',
  );

  params.set({ productId: '2' });
  await fixture.whenStable();
  expect(fixture.nativeElement.querySelector('h3').textContent).toBe(
    'Second phone',
  );
  http.expectOne('/api/v1/products').flush(products);
  http.verify();
});
