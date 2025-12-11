import { Component, OnInit } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormControl, FormsModule, FormArray } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { BloodType, Gender, Patient, State } from '../../models/patient.model';
import { PatientService } from '../../services/patient.service';

@Component({
  selector: 'app-patient-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './patient-form.component.html',
  styleUrls: ['./patient-form.component.css']
})
export class PatientFormComponent implements OnInit {
  patientForm: FormGroup;
  genders = Object.values(Gender);
  bloodTypes = Object.values(BloodType);
  states = Object.values(State);
  selectedFile: File | null = null;
  currentStep: number = 1;
  confirmedAllergies: string[] = [];
  confirmedChronicDiseases: string[] = [];
  allergiesAnswered = false;
  chronicDiseasesAnswered = false;
  profileImage: string | ArrayBuffer | null = null;
  imagePreviewUrl: string | null = null;
  patientId: number | null = null;

  constructor(
    private fb: FormBuilder,
    private patientService: PatientService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.patientForm = this.fb.group({
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      birthDate: ['', Validators.required],
      gender: ['', Validators.required],
      phoneNumber: ['', [Validators.required, Validators.pattern('^[0-9]{8}$')]],
      bloodType: ['', Validators.required],
      allergies: this.fb.array([]),
      chronicDiseases: this.fb.array([]),
      address: this.fb.group({
        state: ['', Validators.required],
        city: ['', Validators.required],
        postalCode: ['', [Validators.required, Validators.pattern('^[1-9][0-9]{3}$')]]
      })
    });
  }

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      const id = params['id'];
      if (id) {
        this.patientService.getPatientById(+id).subscribe({
          next: (patient) => {
            this.patientId = patient.id!;
            this.populateForm(patient);
          },
          error: (error) => {
            console.error('Error fetching patient:', error);
          }
        });
      }
    });
  }

  private populateForm(patient: Patient): void {
    this.patientForm.patchValue({
      firstName: patient.firstName,
      lastName: patient.lastName,
      birthDate: patient.birthDate?.toString().split('T')[0],
      gender: patient.gender,
      phoneNumber: patient.phoneNumber,
      bloodType: patient.bloodType,
      address: {
        state: patient.address?.state,
        city: patient.address?.city,
        postalCode: patient.address?.postalCode
      }
    });

    this.confirmedAllergies = patient.allergies || [];
    this.confirmedChronicDiseases = patient.chronicDiseases || [];
    // this.imagePreviewUrl = patient.profileImageUrl;
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    this.selectedFile = file ? file : null;
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        this.profileImage = reader.result;
      };
      reader.readAsDataURL(file);
    }
  }

  onSubmit(): void {
    if (this.patientForm.valid) {
      const patientData: Patient = {
        ...this.patientForm.value,
        id: this.patientId ?? undefined,
        allergies: this.confirmedAllergies,
        chronicDiseases: this.confirmedChronicDiseases,
        address: this.patientForm.value.address
      };

      if (this.patientId) {
        this.patientService.updatePatient(patientData).subscribe({
          next: () => {
            this.handleImageUpload(this.patientId!);
          },
          error: (error) => {
            console.error('Error updating patient:', error);
            alert('Error updating patient details.');
          }
        });
      } else {
        this.patientService.addPatient(patientData).subscribe({
          next: (response) => {
            const newPatientId = response.id!;
            this.handleImageUpload(newPatientId);
          },
          error: (error) => {
            console.error('Error adding patient:', error);
            alert('Error submitting patient form.');
          }
        });
      }
    }
  }

  private handleImageUpload(patientId: number): void {
    if (this.selectedFile) {
      const formData = new FormData();
      formData.append('file', this.selectedFile);
      
      const upload$ = this.patientId 
        ? this.patientService.updateProfileImage(patientId, formData)
        : this.patientService.uploadProfileImage(patientId, this.selectedFile);

      upload$.subscribe({
        next: () => {
          this.router.navigate([`/patient-dashboard/${patientId}`]);
        },
        error: (error) => {
          console.error('Error uploading image:', error);
          this.router.navigate([`/patient-dashboard/${patientId}`]);
        }
      });
    } else {
      this.router.navigate([`/patient-dashboard/${patientId}`]);
    }
  }

  nextStep() {
    if (this.isStepValid()) {
      this.currentStep++;
    }
  }

  prevStep() {
    this.currentStep--;
  }

  isStepValid(): boolean {
    if (this.currentStep === 1) {
      return this.isFieldValid('firstName') &&
        this.isFieldValid('lastName') &&
        this.isFieldValid('birthDate') &&
        this.isFieldValid('gender');
    } else if (this.currentStep === 2) {
      return this.isFieldValid('phoneNumber') &&
        this.isFieldValid('address.city') &&
        this.isFieldValid('address.postalCode');
    } else if (this.currentStep === 3) {
      return this.isFieldValid('bloodType');
    }
    return true;
  }

  isFieldValid(fieldName: string): boolean {
    const control = this.patientForm.get(fieldName);
    return control ? control.valid && (control.dirty || control.touched) : false;
  }

  get allergies(): FormArray {
    return this.patientForm.get('allergies') as FormArray;
  }

  get chronicDiseases(): FormArray {
    return this.patientForm.get('chronicDiseases') as FormArray;
  }

  addAllergy() {
    this.allergies.push(this.fb.control('', Validators.required));
  }

  removeAllergy(index: number) {
    this.allergies.removeAt(index);
  }

  addChronicDisease() {
    this.chronicDiseases.push(this.fb.control('', Validators.required));
  }

  removeChronicDisease(index: number) {
    this.chronicDiseases.removeAt(index);
  }

  confirmAllergy(index: number) {
    const allergy = this.allergies.controls[index].value;
    if (allergy && !this.confirmedAllergies.includes(allergy)) {
      this.confirmedAllergies.push(allergy);
      this.allergies.removeAt(index);
    }
  }

  confirmChronicDisease(index: number) {
    const disease = this.chronicDiseases.controls[index].value;
    if (disease && !this.confirmedChronicDiseases.includes(disease)) {
      this.confirmedChronicDiseases.push(disease);
      this.chronicDiseases.removeAt(index);
    }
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
    event.target.value = input;
  }

  formatPostalCode(event: any): void {
    let input = event.target.value.replace(/\D/g, '');
    if (input.length > 4) {
      input = input.substring(0, 4);
    }
    event.target.value = input;
  }
}