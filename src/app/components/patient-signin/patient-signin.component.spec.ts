import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PatientSigninComponent } from './patient-signin.component';

describe('PatientSigninComponent', () => {
  let component: PatientSigninComponent;
  let fixture: ComponentFixture<PatientSigninComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PatientSigninComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PatientSigninComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
