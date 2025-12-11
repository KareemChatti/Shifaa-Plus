import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PatientsDoctorProfileComponent } from './patients-doctor-profile.component';

describe('PatientsDoctorProfileComponent', () => {
  let component: PatientsDoctorProfileComponent;
  let fixture: ComponentFixture<PatientsDoctorProfileComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PatientsDoctorProfileComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PatientsDoctorProfileComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
