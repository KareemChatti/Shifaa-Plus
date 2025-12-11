import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DoctorsPatientProfileComponent } from './doctors-patient-profile.component';

describe('DoctorsPatientProfileComponent', () => {
  let component: DoctorsPatientProfileComponent;
  let fixture: ComponentFixture<DoctorsPatientProfileComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DoctorsPatientProfileComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DoctorsPatientProfileComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
