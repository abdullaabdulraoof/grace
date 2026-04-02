import { TestBed } from '@angular/core/testing';

import { DriverPanelService } from './driver';

describe('Driver', () => {
  let service: DriverPanelService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(DriverPanelService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
