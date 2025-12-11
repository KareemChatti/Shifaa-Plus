import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdminDocRequestComponent } from './admin-doc-request.component';

describe('AdminDocRequestComponent', () => {
  let component: AdminDocRequestComponent;
  let fixture: ComponentFixture<AdminDocRequestComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminDocRequestComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AdminDocRequestComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
