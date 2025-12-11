import { Component, OnInit } from '@angular/core';
import { AdminService } from '../../services/admin.service';
import { Patient } from '../../models/patient.model';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { RouterModule } from '@angular/router';
import { Doctor } from '../admin-doc-request/admin-doc-request.component';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-admin-all-users',
  templateUrl: './admin-all-users.component.html',
  standalone: true,
  imports: [RouterModule, CommonModule],
  styleUrls: ['./admin-all-users.component.css']
})
export class AdminAllUsersComponent implements OnInit {
  patients: Patient[] = [];
  doctors: Doctor[] = [];
  selectedSpeciality: string = '';
  filteredDoctors: any[] = [];
  specialities: string[] = [];
  isSigningOut: boolean = false;
  activeTab: string = 'patients';


  constructor(
    private adminService: AdminService,
    private router: Router,
    private route: ActivatedRoute,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadPatients();
    this.loadDoctors();
  }

  loadPatients(): void {
    this.adminService.getAllPatients().subscribe({
      next: (data) => this.patients = data,
      error: (err) => console.error('Error fetching patients:', err)
    });
  }

  loadDoctors(): void {
    this.adminService.getAllDoctors().subscribe({
      next: (data) => {
        this.doctors = data;
        const allSpecialities = this.doctors.map(doc => doc.specialty);
        this.specialities = Array.from(new Set(allSpecialities));
        this.filteredDoctors = this.doctors;
      },
      error: (err) => {
        console.error('Error fetching doctors:', err);
      }
    });
  }

  deletePatient(id: number): void {
    if (confirm('Are you sure you want to delete this patient\'s account?')) {
      this.adminService.deletePatientById(id).subscribe({
        next: () => {
          this.patients = this.patients.filter(patient => patient.id !== id);
        },
        error: (err) => console.error('Error deleting patient:', err)
      });
    }
  }

  deleteDoctor(id: number): void {
    if (confirm('Are you sure you want to delete this doctor\'s account?')) {
      this.adminService.deleteDoctor(id).subscribe({
        next: () => {
          this.doctors = this.doctors.filter(doctor => doctor.id !== id);
          this.filteredDoctors = this.filteredDoctors.filter(doctor => doctor.id !== id);
        },
        error: (err) => console.error('Error deleting doctor:', err)
      });
    }
  }

  viewUsers(): void {
    this.router.navigate(['/admin-dashboard/users']);
  }

  ViewDashboard(): void {
    this.router.navigate(['/admin-dashboard']);
  }

  DoctorRequests(): void {
    this.router.navigate(['/admin-dashboard/doctorRequests']);
  }

  selectSpeciality(speciality: string) {
    this.selectedSpeciality = speciality;
    this.filteredDoctors = this.doctors.filter(doc => doc.specialty === speciality);
  }

  clearFilter() {
    this.selectedSpeciality = '';
    this.filteredDoctors = this.doctors;
  }

  signOut(): void {
    this.isSigningOut = true;
    setTimeout(() => {
      this.authService.logout();
    }, 1500);
  }
}