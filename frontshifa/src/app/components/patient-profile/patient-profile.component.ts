import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { PatientService } from '../../services/patient.service';
import { BloodType, Gender, Patient, State } from '../../models/patient.model';
import { FormBuilder, FormGroup, Validators, FormArray, FormControl, AbstractControl } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-patient-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, FormsModule],
  templateUrl: './patient-profile.component.html',
  styleUrls: ['./patient-profile.component.css']
})
export class PatientProfileComponent implements OnInit {
  patient!: Patient;
  patientId!: number;
  patientForm!: FormGroup;
  passwordForm!: FormGroup;
  profileImage: string | ArrayBuffer | null = null;
  selectedFile: File | null = null;
  isEditing: boolean = false;
  genders = Object.values(Gender);
  states = Object.values(State);
  bloodTypes = Object.values(BloodType);
  hasAllergies = false;
  confirmedAllergies: string[] = [];
  confirmedChronicDiseases: string[] = [];
  allergiesAnswered = false;
  chronicDiseasesAnswered = false;
  hasChronicDiseases = false;
  imagePreviewUrl: string | null = null;
  showChronicDiseaseInput = false;
  showAllergyInput = false;
  newDisease = new FormControl(''); 
  newAllergy = new FormControl('');
  isSubmitting: boolean = false;
  serverError: string | null = null;
  successMessage: string | null = null;
  isSigningOut: boolean = false;
  showPassword = false;

  constructor(
    private patientService: PatientService,
    private route: ActivatedRoute,
    private router: Router,
    private fb: FormBuilder,
    private authService: AuthService
  ) { }

  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      this.patientId = +params.get('id')!;
      this.isEditing = this.route.snapshot.url.some(segment => segment.path === 'edit');
      this.initForm();
      this.initPasswordForm();
      if (!this.isEditing) {
        this.getPatientDetails();
      }
    });
    if (!(window as any).chatbase || (window as any).chatbase("getState") !== "initialized") {
      const chatbaseQueue: any[] = [];

      const chatbaseProxy = new Proxy(function (...args: any[]) {
        chatbaseQueue.push(args);
      }, {
        get(target, prop) {
          if (prop === "q") return chatbaseQueue;
          return (...args: any[]) => target(prop, ...args);
        }
      });

      (window as any).chatbase = chatbaseProxy;

      const onLoad = () => {
        const script = document.createElement("script");
        script.src = "https://www.chatbase.co/embed.min.js";
        script.id = "T1kJ6PWJ12MiJ9yu3mMHU"; 
        (script as any).domain = "www.chatbase.co";
        document.body.appendChild(script);
      };

      if (document.readyState === "complete") {
        onLoad();
      } else {
        window.addEventListener("load", onLoad);
      }
    }
  }
  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }
  private initForm() {
    this.patientForm = this.fb.group({
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      birthDate: ['', Validators.required],
      gender: ['', Validators.required],
      phoneNumber: ['', [Validators.required, Validators.pattern('^[0-9]{8}$')]],
      bloodType: [''],
      allergies: this.fb.array([]),  
      chronicDiseases: this.fb.array([]),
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

    this.patientService.resetPassword(
      this.patientId,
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
        } else if (err.status === 400) {
          this.serverError = err.error.message || 'Invalid password data';
        } else {
          this.serverError = 'An error occurred while updating your password. Please try again.';
        }
        
        setTimeout(() => this.serverError = null, 5000);
      }
    });
  }

  getPatientDetails() {
    this.patientService.getPatientById(this.patientId).subscribe({
      next: (patient) => {
        this.patient = patient;
        this.patientForm.patchValue(patient);
        this.confirmedAllergies = patient.allergies || [];
        this.confirmedChronicDiseases = patient.chronicDiseases || [];
        this.allergies.clear();
        this.chronicDiseases.clear();
        this.confirmedAllergies.forEach(allergy => {
          this.allergies.push(this.fb.control(allergy, Validators.required));
        });

        this.confirmedChronicDiseases.forEach(disease => {
          this.chronicDiseases.push(this.fb.control(disease, Validators.required));
        });
      },
      error: (error) => console.error('Error fetching patient details:', error)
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
    if (this.patientForm.valid) {
      const updatedPatient: Patient = { ...this.patientForm.value, id: this.patientId };
      updatedPatient.bloodType = updatedPatient.bloodType?.toUpperCase() as BloodType;
      updatedPatient.address.state = updatedPatient.address.state?.toUpperCase() as State;
      updatedPatient.allergies = this.confirmedAllergies;
      updatedPatient.chronicDiseases = this.confirmedChronicDiseases;
      this.patientService.updatePatient(updatedPatient).subscribe({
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
        error: (error) => console.error('Error updating patient:', error)
      });
    }
  }

  uploadProfileImage() {
    if (!this.selectedFile) {
      console.error('No file selected');
      return;
    }
    const formData = new FormData();
    formData.append('file', this.selectedFile);
    this.patientService.updateProfileImage(this.patientId, formData).subscribe({
      next: (response) => {
      },
      error: (error) => {
        console.error(' Error uploading profile image:', error);
      }
    });
  }

  onCancelEdit() {
    this.isEditing = false;
  }

  createImagePreview(file: File): string {
    return URL.createObjectURL(file);
  }

  getProfileImageUrl(): string {
    if (this.patient?.profileImage) {
      return this.patient.profileImage.startsWith('http')
        ? this.patient.profileImage
        : `http://localhost:8888/api/patients/${this.patient.id}/profileImage`;
    }
    return 'assets/default.jpg';
  }

  viewProfile(): void {
    this.router.navigate([`/patient-profile/${this.patientId}`]);
  }

  viewDashboard(): void {
    this.router.navigate([`/patient-dashboard/${this.patientId}`]);
  }

  viewCalendar(): void {
    this.router.navigate([`/patient-calendar/${this.patientId}`]);
  }

  get allergies(): FormArray {
    return this.patientForm.get('allergies') as FormArray;
  }

  get chronicDiseases(): FormArray {
    return this.patientForm.get('chronicDiseases') as FormArray;
  }

  addAllergy() {
    this.allergies.push(this.fb.control(''));
    this.showAllergyInput = true;
  }

  removeAllergy(index: number) {
    this.allergies.removeAt(index);
  }

  addChronicDisease() {
    this.chronicDiseases.push(this.fb.control(''));
    this.showChronicDiseaseInput = true;
  }

  removeChronicDisease(index: number) {
    this.chronicDiseases.removeAt(index);
  }

  confirmAllergy() {
    const allergy = this.newAllergy.value?.trim();
    if (allergy) {
      this.confirmedAllergies.push(allergy); 
      this.newAllergy.setValue('');
      this.showAllergyInput = false; 
    }
  }

  cancelAddingAllergy() {
    this.showAllergyInput = false; 
  }

  confirmChronicDisease() {
    const disease = this.newDisease.value?.trim();
    if (disease) {
      this.confirmedChronicDiseases.push(disease);
      this.newDisease.setValue(''); 
      this.showChronicDiseaseInput = false; 
    }
  }

  cancelAddingDisease() {
    this.showChronicDiseaseInput = false; 
  }

  removeConfirmedAllergy(index: number) {
    this.confirmedAllergies.splice(index, 1);
  }

  removeConfirmedChronicDisease(index: number) {
    this.confirmedChronicDiseases.splice(index, 1);
  }

  formatPhoneNumber(event: any): void {
    let input = event.target.value.replace(/\D/g, ''); 
    input = input.substring(0, 8);
    if (input.length > 8) {
      input = `${input.substring(0, 2)} ${input.substring(2, 5)} ${input.substring(5, 8)}`;
    }
    event.target.value = `${input}`;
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