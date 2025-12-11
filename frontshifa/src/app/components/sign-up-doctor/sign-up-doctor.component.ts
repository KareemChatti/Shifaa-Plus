import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { DoctorService } from '../../services/doctor.service';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { Doctor } from '../../models/doctor.model';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-sign-up-doctor',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    HttpClientModule,
    RouterModule
  ],
  templateUrl: './sign-up-doctor.component.html',
  styleUrls: ['./sign-up-doctor.component.css']
})
export class SignUpDoctorComponent implements OnInit {
  doctorForm: FormGroup;
  selectedDocument: File | null = null;
  loading = false;
  submitted = false;
  error = '';
  success = '';
  doctorId!: number;

  constructor(
    private fb: FormBuilder,
    private doctorService: DoctorService,
    private router: Router,
    private route: ActivatedRoute,
    private authService: AuthService
  ) {
    this.doctorForm = this.fb.group({
      firstName: ['', [Validators.required]],
      lastName: ['', [Validators.required]],
      specialty: ['', [Validators.required]],
      documentPdf: ['']
    });
  }

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.doctorId = +params['id']; 
    });
  }

  onDocumentSelect(event: any): void {
    if (event.target.files.length > 0) {
      this.selectedDocument = event.target.files[0];
    }
  }

  onSubmit(): void {
    this.submitted = true;
    this.error = '';
    this.success = '';

    if (this.doctorForm.invalid) {
      return;
    }

    this.loading = true;
    this.doctorService.updateDoctor(this.doctorId, this.doctorForm.value)
      .subscribe({
        next: (response) => {
          if (this.selectedDocument) {
            this.doctorService.uploadDocumentPdf(this.doctorId, this.selectedDocument)
              .subscribe({
                next: (docResponse) => {
                  this.handleSuccess(response);
                },
                error: (docError) => this.handleError(docError)
              });
          } else {
            this.handleSuccess(response);
          }
        },
        error: (error) => this.handleError(error)
      });
  }

  private handleSuccess(response: Doctor): void {
    this.success = 'Doctor registration updated successfully!';
    this.doctorForm.reset();
    this.selectedDocument = null;
    this.submitted = false;
    console.log('Update successful', response);

    setTimeout(() => {
      this.loading = false; 
      this.authService.logout();
      this.router.navigate([`wait-approval`]);
    }, 1500); 
  }

  private handleError(error: any): void {
    this.loading = false;
    this.error = 'Update failed. Please try again.';
    console.error('Update error', error);
  }
}