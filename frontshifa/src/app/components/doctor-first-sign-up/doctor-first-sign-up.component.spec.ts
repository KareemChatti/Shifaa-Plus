import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DoctorFirstSignUpComponent } from './doctor-first-sign-up.component';

describe('DoctorFirstSignUpComponent', () => {
  let component: DoctorFirstSignUpComponent;
  let fixture: ComponentFixture<DoctorFirstSignUpComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DoctorFirstSignUpComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DoctorFirstSignUpComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
