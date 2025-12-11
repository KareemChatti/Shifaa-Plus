import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WaitApprovalComponentComponent } from './wait-approval-component.component';

describe('WaitApprovalComponentComponent', () => {
  let component: WaitApprovalComponentComponent;
  let fixture: ComponentFixture<WaitApprovalComponentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WaitApprovalComponentComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(WaitApprovalComponentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
