import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DriverBookings } from './driver-bookings';

describe('DriverBookings', () => {
  let component: DriverBookings;
  let fixture: ComponentFixture<DriverBookings>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DriverBookings]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DriverBookings);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
