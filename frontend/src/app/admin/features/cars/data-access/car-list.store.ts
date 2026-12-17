import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ListStore } from '@shared/data-access/list.store';
import { Car, CarCategory } from '@shared/models/car.model';
import { Page, PageQuery } from '@shared/models/page.model';
import { CarActions } from './car-actions';
import { CarFilters, CarsApi } from './cars.api';

@Injectable()
export class CarListStore extends ListStore<CarFilters, Car> {
  private readonly api = inject(CarsApi);
  private readonly actions = inject(CarActions);

  constructor() {
    super({ sort: 'newest' });
  }

  protected load(query: CarFilters & PageQuery): Observable<Page<Car>> {
    return this.api.list(query);
  }

  setCategory(value: string): void {
    this.setFilters({ category: (value || undefined) as CarCategory | undefined });
  }

  setSort(value: string): void {
    this.setFilters({ sort: value as CarFilters['sort'] });
  }

  async remove(car: Car): Promise<void> {
    if (await this.actions.remove(car)) this.reload();
  }
}
