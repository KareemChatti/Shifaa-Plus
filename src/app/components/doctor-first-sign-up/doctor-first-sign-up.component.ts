import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { DoctorService } from '../../services/doctor.service';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-doctor-first-sign-up',
  standalone: true, 
  imports: [
    CommonModule,
    ReactiveFormsModule,
    HttpClientModule
  ],
  templateUrl: './doctor-first-sign-up.component.html',
  styleUrl: './doctor-first-sign-up.component.css'
})
export class DoctorFirstSignUpComponent {
  signupForm: FormGroup;
  isLoading = false;
  errorMessage = '';
  showPassword = false;
  showConfirmPassword = false;

  constructor(
    private fb: FormBuilder,
    private doctorService: DoctorService,
    private router: Router,
    private authService: AuthService
  ) {
    this.signupForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]]
    }, { validators: this.passwordMatchValidator });
  }

  passwordMatchValidator(form: FormGroup) {
    const password = form.get('password')?.value;
    const confirmPassword = form.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { mismatch: true };
  }
  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPasswordVisibility() {
    this.showConfirmPassword = !this.showConfirmPassword;
  }
  onSubmit() {
    if (this.signupForm.invalid) {
      this.signupForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    const credentials = {
      email: this.signupForm.value.email,
      password: this.signupForm.value.password
    };

    this.doctorService.signup(credentials).subscribe({
      next: (response) => {
        const user = response.user;
        if (!user) {
          this.isLoading = false;
          this.errorMessage = 'Signup failed: No user data returned.';
          return;
        }
        this.authService.setAuthData(response);
        
        setTimeout(() => {
          this.isLoading = false;
          this.router.navigate(['/sign-up-doctor', user.id]); 
        }, 1500);
      },
      error: (error) => {
        this.isLoading = false;
        this.errorMessage = 'Failed to sign up. Please try again.';
      }
    });
  }

  loginWithGoogle() {
    console.log('Google login clicked');
  }

  navigateToLogin() {
    this.router.navigate(['/doctor-first-sign-in']);
  }
}