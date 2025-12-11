import { Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { DoctorService } from '../../services/doctor.service';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { AuthService } from '../../services/auth.service';
@Component({
  selector: 'app-doctor-first-sign-in',
  imports: [CommonModule, ReactiveFormsModule, HttpClientModule],
  templateUrl: './doctor-first-sign-in.component.html',
  styleUrls: ['./doctor-first-sign-in.component.css']
})
export class DoctorFirstSignInComponent {
  loginForm: FormGroup;
  errorMessage = '';
  isLoading = false;
  showPassword = false;

  constructor(
    private fb: FormBuilder,
    private doctorService: DoctorService,
    private router: Router,
    private authService: AuthService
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
    this.doctorService.signIn({ email, password }).subscribe({
      next: (response: any) => {
        const user = response.user;
        if (!user) {
          this.isLoading = false;
          this.errorMessage = 'Login failed: No user data returned.';
          return;
        }
        const doctor = user as any;
        const { id, status, fullInfoComplete } = doctor;

        setTimeout(() => {
          this.isLoading = false;
          if (response.token) {
            if (fullInfoComplete) {
              this.router.navigate([`/doctor-dashboard/${id}`]);
            } else {
              this.router.navigate([`/second-form-route/${id}`]);
            }
          } else {
            if (status === 'PENDING') {
              this.router.navigate(['/wait-approval']);
            } else if (status === 'REJECTED') {
              this.router.navigate(['/rejected']);
            }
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
    this.router.navigate([`doctor-first-sign-up`]);
  }
  signin(): void {
    this.isLoading = true;
    setTimeout(() => {
    }, 1500); 
  }
}
