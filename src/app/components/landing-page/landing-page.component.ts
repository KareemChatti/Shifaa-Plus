import { Component } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { Doctor } from '../../models/doctor.model';
import { DoctorService } from '../../services/doctor.service';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { NavbarComponent } from '../navbar/navbar.component';

@Component({
  selector: 'app-landing-page',
  imports: [RouterModule, FormsModule, ReactiveFormsModule, CommonModule, NavbarComponent],
  templateUrl: './landing-page.component.html',
  styleUrls: ['./landing-page.component.css']
})
export class LandingPageComponent {
  filteredDoctors: Doctor[] = [];
  ratings: Map<number, { totalRatings: number, averageRating: number }> = new Map();
  doctorsRatingsLoaded: number = 0;
  specialties: string[] = [];
  filteredDoctorsBySpecialty: Doctor[] = []; 
  isModalOpen = false; 
  isSearchModalOpen = false; 
  allDoctors: Doctor[] = []; 
  filteredSearchResults: Doctor[] = []; 


  constructor(
    private router: Router,
    private doctorService: DoctorService
  ) { }

  ngOnInit(): void {
    this.loadTopDoctors();
  }

  

  dashDoctor(): void {
    this.router.navigate(['/doctor-dashboard']);
  }

  loadTopDoctors(): void {
    this.doctorService.getAllDoctors().subscribe({
      next: (data) => {
        this.allDoctors = data;
        console.log("All doctors:", this.allDoctors);

        this.ratings.clear();
        this.doctorsRatingsLoaded = 0;

        this.allDoctors.forEach(doctor => {
          if (doctor.id) {
            this.getDoctorRatings(doctor.id);
          }
        });
      },
      error: (error) => {
        console.error('Error fetching doctors:', error);
      }
    });
  }

  getDoctorRatings(doctorId: number): void {
    this.doctorService.getDoctorRatings(doctorId).subscribe({
      next: (ratingsData) => {
        const totalRatings = ratingsData.length;
        const averageRating = ratingsData.reduce((sum: number, rating: any) => sum + rating.rating, 0) / totalRatings;
        this.ratings.set(doctorId, { totalRatings, averageRating });
        console.log(`Doctor ${doctorId} ratings:`, { totalRatings, averageRating });

        this.doctorsRatingsLoaded++;

        if (this.doctorsRatingsLoaded === this.allDoctors.length) {
          this.sortAndLimitDoctors();
        }
      },
      error: (error) => {
        console.error('Error fetching doctor ratings:', error);
      }
    });
  }

  sortAndLimitDoctors(): void {
    this.allDoctors.sort((a, b) => {
      const ratingA = this.ratings.get(a.id || 0);
      const ratingB = this.ratings.get(b.id || 0);
      const avgRatingA = ratingA ? ratingA.averageRating : 0;
      const avgRatingB = ratingB ? ratingB.averageRating : 0;
      const totalRatingsA = ratingA ? ratingA.totalRatings : 0;
      const totalRatingsB = ratingB ? ratingB.totalRatings : 0;

      if (avgRatingB !== avgRatingA) {
        return avgRatingB - avgRatingA;
      }
      return totalRatingsB - totalRatingsA;
    });

    this.filteredDoctors = this.allDoctors.slice(0, 3);

    this.specialties = [...new Set(this.allDoctors.map(doctor => doctor.specialty))];

    if (this.specialties.length > 0) {
      this.filterDoctorsBySpecialty(this.specialties[0]);
    }
  }

  getDoctorProfileImageUrl(doctor: Doctor): string {
    if (!doctor?.profileImage) return 'assets/default.jpg';

    if (typeof doctor.profileImage === 'string') {
      return doctor.profileImage.startsWith('http')
        ? doctor.profileImage
        : `data:${doctor.profileImageContentType};base64,${doctor.profileImage}`;
    } else if (doctor.profileImage instanceof Blob) {
      return URL.createObjectURL(doctor.profileImage);
    }

    return 'assets/default.jpg';
  }
  openDoctorsModal(): void {
    this.isModalOpen = true;
    this.doctorsRatingsLoaded = 0;
    this.ratings.clear();
    this.allDoctors.forEach(doctor => {
      if (doctor.id) {
        this.getDoctorRatings(doctor.id);
      }
    });

    if (this.specialties.length > 0) {
      this.filterDoctorsBySpecialty(this.specialties[0]);
    }
  }

  closeModal(): void {
    this.isModalOpen = false;
  }

  filterDoctorsBySpecialty(specialty: string): void {
    this.filteredDoctorsBySpecialty = this.allDoctors.filter(doctor => doctor.specialty === specialty);
  }

  openSearchModal(query: string): void {
    if (!query.trim()) {
      this.isSearchModalOpen = false;
      this.filteredSearchResults = [];
      return;
    }

    this.isSearchModalOpen = true;

    this.doctorService.searchDoctors(query).subscribe({
      next: (data: Doctor[]) => {
        this.filteredSearchResults = data;
        this.filteredSearchResults.forEach(doctor => {
          if (doctor.id) {
            this.getDoctorRatings(doctor.id);
          }
        });
      },
      error: (error) => {
        console.error('Search failed:', error);
      }
    });
  }

  closeSearchModal(): void {
    this.isSearchModalOpen = false;
  }
  bookAppointment(): void {
    this.router.navigate(['/patient-signin']);
  }
  
  getStarted(): void {
    this.router.navigate(['/patient-signup']);
  }
}
