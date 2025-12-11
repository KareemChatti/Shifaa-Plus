import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DoctorFirstSignInComponent } from './doctor-first-sign-in.component';

describe('DoctorFirstSignInComponent', () => {
  let component: DoctorFirstSignInComponent;
  let fixture: ComponentFixture<DoctorFirstSignInComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DoctorFirstSignInComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DoctorFirstSignInComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
