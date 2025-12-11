import { Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { PatientService } from '../../services/patient.service';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';

@Component({
  selector: 'app-patient-signin',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, HttpClientModule],
  templateUrl: './patient-signin.component.html',
  styleUrls: ['./patient-signin.component.css']
})
export class PatientSigninComponent {
  loginForm: FormGroup;
  errorMessage = '';
  isLoading = false;
  showPassword = false;

  constructor(
    private fb: FormBuilder,
    private patientService: PatientService,
    private router: Router
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    });
  }
  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }
  onSubmit(): void {
    if (this.loginForm.invalid) return;

    this.isLoading = true;
    const { email, password } = this.loginForm.value;
    this.errorMessage = '';
    this.patientService.signIn({ email, password }).subscribe({
      next: (response: any) => {
        const user = response.user;
        if (!user) {
          this.isLoading = false;
          this.errorMessage = 'Login failed: No user data returned.';
          return;
        }
        const patient = user as any;
        
        setTimeout(() => {
          this.isLoading = false;
          if (patient.fullInfoComplete) {
            this.router.navigate([`/patient-dashboard/${patient.id}`]);
          } else {
            this.router.navigate([`/patient-form/${patient.id}`]);
          }
        }, 1500);
      },
      error: (err) => {
        this.isLoading = false;
        console.error('Login failed:', err);
        this.errorMessage = err?.error?.message || 'Login failed. Please check your credentials and try again.';
      }
    });
  }

  signupcomponent(): void {
    this.router.navigate([`patient-signup`]);
  }
   
}