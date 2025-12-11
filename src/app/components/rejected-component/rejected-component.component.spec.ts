import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RejectedComponentComponent } from './rejected-component.component';

describe('RejectedComponentComponent', () => {
  let component: RejectedComponentComponent;
  let fixture: ComponentFixture<RejectedComponentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RejectedComponentComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RejectedComponentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
