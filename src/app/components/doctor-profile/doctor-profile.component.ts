import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { DoctorService } from '../../services/doctor.service';
import { Doctor, Gender, State } from '../../models/doctor.model';
import { FormBuilder, FormGroup, Validators, AbstractControl } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../services/auth.service';
import { io, Socket } from 'socket.io-client';

@Component({
  selector: 'app-doctor-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, FormsModule],
  templateUrl: './doctor-profile.component.html',
  styleUrls: ['./doctor-profile.component.css']
})
export class DoctorProfileComponent implements OnInit {
  doctor!: Doctor;
  doctorId!: number;
  doctorForm!: FormGroup;
  passwordForm!: FormGroup;
  profileImage: string | ArrayBuffer | null = null;
  selectedFile: File | null = null;
  isEditing: boolean = false;
  genders = Object.values(Gender);
  states = Object.values(State);
  imagePreviewUrl: string | null = null;
  notifications: any[] = [];
  unreadCount = 0;
  isModalOpen1 = false;
  hovering: boolean = false;
  isSubmitting: boolean = false;
  serverError: string | null = null;
  successMessage: string | null = null;
  isSigningOut: boolean = false;
   newNotification: any = null;
    socket: Socket | undefined; 
    

  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  constructor(
    private doctorService: DoctorService,
    private route: ActivatedRoute,
    private router: Router,
    private fb: FormBuilder,
    private http: HttpClient,
    private authService: AuthService
  ) {}

  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      this.doctorId = +params.get('id')!;
      this.isEditing = this.route.snapshot.url.some(segment => segment.path === 'edit');
      this.initForm();
      this.initPasswordForm();
      if (!this.isEditing) {
        this.getDoctorDetails();
      }
    });

    this.socket = io('http://localhost:5000', {
      transports: ['websocket'],
      withCredentials: true,
    });


    this.socket.on('connect', () => {
      console.log('Connected to socket server as doctor', this.doctorId);
      this.socket!.emit('registerDoctor', this.doctorId);
    });

    this.socket.on('newNotification', (notification) => {
      console.log('Received new notification:', notification);
      this.notifications.unshift(notification);
      this.unreadCount++;
      this.newNotification = notification;
      setTimeout(() => {
        this.newNotification = null;
      }, 5000);
    });

    this.fetchNotifications();
    this.getUnreadCount();
  }


  ngOnDestroy(): void {
    if (this.socket) {
      this.socket.disconnect();
    }
  }

  getUnreadCount(): void {
    this.http.get<any>(`http://localhost:8888/api/notification/${this.doctorId}/unread`).subscribe({
      next: (res) => {
        this.unreadCount = res.notifications.length;
      },
      error: (err) => {
        console.error('Error fetching unread count:', err);
      }
    });
  }

  fetchNotifications(): void {
    this.http.get<any>(`http://localhost:8888/api/notification/${this.doctorId}/all`).subscribe({
      next: (res) => {
        this.notifications = res.notifications || [];
        this.notifications.forEach((notification, index) => {
          console.log(`Notification ${index + 1}:`, notification);
        });
      },
      error: (err) => {
        console.error('Error fetching all notifications:', err);
      }
    });
  }

  openNotificationModal(): void {
    this.isModalOpen1 = true;
    this.fetchNotifications();
    this.getUnreadCount();
  }

  closeNotificationModal(): void {
    this.isModalOpen1 = false;
    this.http.put(`http://localhost:8888/api/notification/mark-all-read/${this.doctorId}`, {}).subscribe({
      next: () => {
        this.unreadCount = 0;
        this.fetchNotifications();
        this.getUnreadCount();
      },
      error: (err) => {
        console.error('Error marking notifications as read:', err);
      }
    });
  }

  dismissNotificationBox(): void {
    this.newNotification = null;
  }

  

  private initForm() {
    this.doctorForm = this.fb.group({
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      birthDate: ['', Validators.required],
      gender: ['', Validators.required],
      bio: [''],
      phoneNumber: ['', [Validators.required, Validators.pattern('^[0-9]{8}$')]],
      yearsExperience: ['', Validators.required],
      address: this.fb.group({
        state: ['', Validators.required],
        city: ['', Validators.required],
        postalCode: ['', [Validators.required, Validators.pattern('^[1-9][0-9]{3}$')]]
      })
    });
  }

  private initPasswordForm(): void {
    this.passwordForm = this.fb.group({
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required]
    }, { 
      validator: this.passwordMatchValidator 
    });
  }

  private passwordMatchValidator(control: AbstractControl): { [key: string]: boolean } | null {
    const newPassword = control.get('newPassword');
    const confirmPassword = control.get('confirmPassword');

    if (newPassword?.value !== confirmPassword?.value) {
      return { 'mismatch': true };
    }
    return null;
  }

  onPasswordSubmit(): void {
    this.serverError = null;
    this.successMessage = null;

    if (this.passwordForm.invalid) {
      return;
    }

    this.isSubmitting = true;
    
    const { currentPassword, newPassword, confirmPassword } = this.passwordForm.value;

    console.log('Submitting password change with:', {
      doctorId: this.doctorId,
      currentPassword,
      newPassword,
      confirmPassword
    });

    this.doctorService.resetPassword(
      this.doctorId,
      currentPassword,
      newPassword,
      confirmPassword
    ).subscribe({
      next: () => {  
        this.isSubmitting = false;
        this.successMessage = 'Password updated successfully!';
        this.passwordForm.reset();
        setTimeout(() => this.successMessage = null, 5000);
      },
      error: (err: HttpErrorResponse) => {
        this.isSubmitting = false;
        
        if (err.status === 200 && err.error instanceof ErrorEvent) {
          this.successMessage = 'Password updated successfully!';
          this.passwordForm.reset();
        } 
        else if (err.status === 401) {
          this.serverError = 'Current password is incorrect';
        } 
        else {
          this.serverError = err.error?.message || 
            'An error occurred. Please try again.';
        }
        
        setTimeout(() => this.serverError = null, 5000);
      }
    });
    
  }
  triggerFileInput(): void {
    this.fileInput.nativeElement.click();
  }
  getDoctorDetails() {
    this.doctorService.getDoctorById(this.doctorId).subscribe({
        next: (doctor) => {
          this.doctor = doctor;
          this.doctorForm.patchValue(doctor);
        },
        error: (error) => console.error('Error fetching doctor details:', error)
    });
  }

  onFileSelected(event: any): void {
    if (event.target.files && event.target.files.length > 0) {
      this.selectedFile = event.target.files[0];
      if (this.selectedFile) { 
        this.imagePreviewUrl = URL.createObjectURL(this.selectedFile);
      }
    }
  }

  onEditProfile() {
    this.isEditing = true;
  }

  onSaveProfile() {
    if (this.doctorForm.valid) {
      const updatedDoctor: Doctor = { ...this.doctorForm.value, id: this.doctorId };
      this.doctorService.updateDoctor(updatedDoctor.id!, updatedDoctor).subscribe({
        next: () => {
          if (this.selectedFile) {
            this.uploadProfileImage();
          }
          this.isEditing = false;
          setTimeout(() => {
            window.location.reload();
          }, 500);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
        error: (error) => console.error('Error updating doctor:', error)
      });
    }
  }

  uploadProfileImage() {
    if (!this.selectedFile) {
      console.error('No file selected');
      return;
    }
    this.doctorService.uploadProfileImage(this.doctorId, this.selectedFile).subscribe({
      next: () => {},
      error: (error) => {
        console.error('Error uploading profile image:', error);
      }
    });
  }

  onCancelEdit() {
    this.isEditing = false;
  }

  getProfileImageUrl(): string {
    if (this.doctor?.profileImage) {
      if (this.doctor.profileImage instanceof Blob) {
        return URL.createObjectURL(this.doctor.profileImage);
      } else if (typeof this.doctor.profileImage === 'string') {
        return this.doctor.profileImage.startsWith('http')
          ? this.doctor.profileImage
          : `http://localhost:8888/api/doctors/${this.doctor.id}/profile-image`;
      }
    }
    return 'assets/default.jpg';
  }
  
  viewProfile(): void {
    this.router.navigate([`/doctor-profile/${this.doctorId}`]);
  }

  viewDashboard(): void {
    this.router.navigate([`/doctor-dashboard/${this.doctorId}`]);
  }

  viewCalendar(): void {
    this.router.navigate([`/doctor-calendar/${this.doctorId}`]);
  }

  formatPhoneNumber(event: any): void {
    let input = event.target.value.replace(/\D/g, '');
    input = input.substring(0, 8);
    event.target.value = input;
  }

  formatPostalCode(event: any): void {
    let input = event.target.value.replace(/\D/g, '');
    if (input.length > 4) {
      input = input.substring(0, 4);
    }
    event.target.value = input;
  }

  signOut(): void {
    this.isSigningOut = true;
    setTimeout(() => {
      this.authService.logout();
    }, 1500);
  }
}