import { Component, OnInit } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DoctorService } from '../../services/doctor.service';
import { State, Doctor, Gender } from '../../models/doctor.model';
import { CommonModule } from '@angular/common';


@Component({
  selector: 'app-doctor-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './doctor-form.component.html',
  styleUrls: ['./doctor-form.component.css']
})
export class DoctorFormComponent implements OnInit {
  doctorForm: FormGroup;
  currentStep: number = 1;
  states = Object.values(State);
  genders = Object.values(Gender);
  profileImageFile: File | null = null;
  profileImagePreview: string | ArrayBuffer | null = null;
  doctor!: Doctor;
  doctorId!: number;
  existingDoctor!: Doctor;
  daysOfWeek = [
    { name: 'Sunday', value: 0 },
    { name: 'Monday', value: 1 },
    { name: 'Tuesday', value: 2 },
    { name: 'Wednesday', value: 3 },
    { name: 'Thursday', value: 4 },
    { name: 'Friday', value: 5 },
    { name: 'Saturday', value: 6 },
  ];

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private doctorService: DoctorService,
    private router: Router
  ) {

    this.doctorForm = this.fb.group({
      birthDate: ['', Validators.required],
      phoneNumber: ['', [Validators.required, Validators.pattern('^[0-9]{8}$')]],
      yearsExperience: ['', Validators.required],
      gender: ['', Validators.required],
      address: this.fb.group({
        state: ['', Validators.required],
        city: ['', Validators.required],
        postalCode: ['', [Validators.required, Validators.pattern(/^\d{4}$/)]]
      }),
      bio: [''],
      schedule: this.fb.array([])
    });
  }

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.doctorId = +params['id'];
      if (this.doctorId) {
        this.doctorService.getDoctorById(this.doctorId).subscribe(doctor => {
          this.existingDoctor = doctor;
          const address = doctor.address ?? { state: '', city: '', postalCode: '' };
          this.doctorForm.patchValue({
            birthDate: doctor.birthDate ?? '',
            phoneNumber: doctor.phoneNumber ?? '',
            yearsExperience: doctor.yearsExperience ?? '',
            bio: doctor.bio ?? '',
            schedule: this.fb.array([]),
          });
          this.doctorForm.get('address')?.patchValue({
            state: address.state ?? '',
            city: address.city ?? '',
            postalCode: address.postalCode ?? ''
          });
        });
      };

    });
  }
  nextStep(): void {
    if (this.isStepValid()) {
      this.currentStep++;
    }
  }

  prevStep(): void {
    this.currentStep--;
  }

  isStepValid(): boolean {
    if (this.currentStep === 1) {
      return (this.doctorForm.get('phoneNumber')?.valid ?? false) &&
        (this.doctorForm.get('birthDate')?.valid ?? false) &&
        (this.doctorForm.get('gender')?.valid ?? false);
    } else if (this.currentStep === 2) {
      const address = this.doctorForm.get('address');
      return (address?.get('state')?.valid ?? false) &&
        (address?.get('city')?.valid ?? false) &&
        (address?.get('postalCode')?.valid ?? false);
    } else if (this.currentStep === 3) {
      return (this.doctorForm.get('yearsExperience')?.valid ?? false) &&
        (this.doctorForm.get('bio')?.valid ?? false);
    } else if (this.currentStep === 4) {
      return true;
    }
    return false;
  }
  onFileSelected(event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    if (inputElement.files && inputElement.files.length > 0) {
      const file = inputElement.files[0];
      if (file.size > 5000000) {
        console.error('File is too large');
        return;
      }
      this.profileImageFile = file;
      const reader = new FileReader();
      reader.onload = () => {
        this.profileImagePreview = reader.result;
      };
      reader.readAsDataURL(file);
    }
  }
  onSubmit(): void {
    if (this.doctorForm.valid) {
      const updatedDoctor: Doctor = {
        ...this.existingDoctor,
        ...this.doctorForm.value,
        address: this.doctorForm.get('address')?.value 
      };

      this.doctorService.updateDoctor(this.doctorId, updatedDoctor).subscribe(
        () => {
          if (this.profileImageFile) {
            this.doctorService.uploadProfileImage(this.doctorId, this.profileImageFile).subscribe(
              () => {
                console.log('Profile image uploaded successfully.');
                this.router.navigate(['/doctor-dashboard', this.doctorId]);
              },
              error => console.error('Error uploading profile image:', error)
              
            );
          }
        },
        error => console.error('Error updating doctor details:', error)
      );
    }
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
  get schedule(): FormArray {
    return this.doctorForm.get('schedule') as FormArray;
  }
}
