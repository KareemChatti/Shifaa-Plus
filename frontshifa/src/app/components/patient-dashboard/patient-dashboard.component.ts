import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { PatientService } from '../../services/patient.service';
import { Patient } from '../../models/patient.model';
import { DoctorService } from '../../services/doctor.service';
import { AvailableSlot, Doctor } from '../../models/doctor.model';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { AppointmentService } from '../../services/appointments.service';
import { Appointment } from '../../models/appointment.model';
import moment from 'moment';
import { MedicalHistoryService } from '../../services/medicalHistory.service';
import { MedicalHistory } from '../../models/medicalHistory.model';
import { AuthService } from '../../services/auth.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-patient-dashboard',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, CommonModule],
  templateUrl: './patient-dashboard.component.html',
  styleUrls: ['./patient-dashboard.component.css']
})
export class PatientDashboardComponent implements OnInit {
  patient: Patient | null = null;
  patientId!: number;
  doctorId!: number;
  searchTerm: string = '';
  filteredDoctors: Doctor[] = [];
  loading: boolean = false;
  errorMessage: string = '';
  doctorsInArea: Doctor[] = [];
  ratings: Map<number, { totalRatings: number, averageRating: number }> = new Map();
  appointments: Appointment[] = [];
  doctors: { id: number; fullName: string }[] = [];
  isRescheduleMode: boolean = false; 
   selectedSlot: AvailableSlot | null = null;
  description: string = '';
  showAppointmentsModal: boolean = false;
  doctorSpecialty: string = '';
  medicalHistories: {
    doctorName: string;
    doctorSpecialty?: string;
    appointmentDescription: string;
    note: string;
    date: string;
    time: string;
    doctorId: number;
  }[] = [];
  showAllMedicalHistories = false;
  isSigningOut: boolean = false;
  showConfirmPopup = false;
  appointmentToCancel: Appointment | null = null;

  
  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private patientService: PatientService,
    private doctorService: DoctorService,
    private appointmentService:  AppointmentService,
    private medicalHistoryService: MedicalHistoryService,
    private toastr: ToastrService,
    private authService: AuthService
  ) { }

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.patientId = +params['id'];
      if (!this.patientId) return;

      this.patientService.getPatientById(this.patientId).subscribe({
        next: (patient) => {
          this.patient = patient;
          this.getDoctorsInArea();
        },
        error: (error) => console.error('Error fetching patient details:', error)
      });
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
  
    this.loadAppointments();
    this.loadDoctors();
    this.fetchMedicalHistoryWithDoctorInfo();
  }
  formatDate(date: string): string {
    return moment(date).format('dddd, MMMM Do YYYY');
  }
  formatDate1(date: string): string {
    return moment(date).format('MMMM Do YYYY');
  }
  loadAppointments(): void {
    this.appointmentService.getPatientAppointments(this.patientId).subscribe({
      next: (data: Appointment[]) => {
        this.appointments = data
          .filter((a: Appointment) =>
            ['booked', 'rescheduled'].includes(a.status)
          )
          .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      },
      error: (err) => {
        console.error('Failed to load appointments', err);
      }
    });
  }
  closeModal(): void {
    this.showAppointmentsModal = false;
  }

  loadDoctors(): void {
    this.doctorService.getAllDoctors().subscribe({
      next: (doctors) => {
        this.doctors = doctors.map((d: Doctor) => ({
          id: d.id,
          fullName: `${d.firstName} ${d.lastName}`
        }));
      },
      error: (err) => {
        console.error('Error loading doctors:', err);
      }
    });
  }
 

  cancelAppointmentClicked(appointment: Appointment) {
    this.appointmentToCancel = appointment;
    this.showConfirmPopup = true;
  }

  confirmCancel() {
    if (!this.appointmentToCancel) return;

    this.appointmentService.cancelAppointment(this.appointmentToCancel.patientId, this.appointmentToCancel.doctorId).subscribe({
      next: () => {
        this.toastr.success('Appointment cancelled successfully.');
        this.loadAppointments();
      },
      error: (err) => {
        console.error('Error cancelling appointment:', err);
        this.toastr.error('Failed to cancel appointment.');
      }
    });

    this.closePopup();
  }

  closePopup() {
    this.showConfirmPopup = false;
    this.appointmentToCancel = null;
  }
  
  rescheduleAppointment(appointment: Appointment): void {
    this.router.navigate([
      '/patient-dashboard',
      appointment.patientId,
      'doctor',
      appointment.doctorId
    ]);
  }
  getDoctorName(doctorId: number): string {
    const doctor = this.doctors.find(d => d.id === doctorId);
    return doctor ? doctor.fullName : 'Unknown Doctor';
  }
  getDoctorRatings(doctorId: number): void {
    this.doctorService.getDoctorRatings(doctorId).subscribe({
      next: (ratingsData) => {
        const totalRatings = ratingsData.length;
        const averageRating = ratingsData.reduce((sum: number, rating: any) => sum + rating.rating, 0) / totalRatings;
        this.ratings.set(doctorId, { totalRatings, averageRating });
      },
      error: (error) => console.error('Error fetching doctor ratings:', error)
    });
  }

  searchDoctors(): void {
    if (!this.searchTerm.trim()) {
      this.filteredDoctors = [];
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    this.doctorService.searchDoctors(this.searchTerm).subscribe({
      next: (data) => {
        this.filteredDoctors = data;
        this.filteredDoctors.forEach(doctor => {
          if (doctor.id) { 
            this.getDoctorRatings(doctor.id); 
          }
        });

        this.loading = false;
      },
      error: (error) => {
        this.errorMessage = 'Search failed. Please try again.';
        console.error(error);
        this.loading = false;
      }
    });
  }

  goToDoctorProfile(doctorId: number) {
    console.log(doctorId); 
    this.router.navigate([`/patient-dashboard/${this.patientId}/doctor/${doctorId}`]);
  }
  getDoctorImageUrlById(doctorId: string): string {
    return `http://localhost:8888/api/doctors/${doctorId}/profile-image`;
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
  getProfileImageUrl(): string {
    return this.patient?.profileImage
      ? (this.patient.profileImage.startsWith('http')
        ? this.patient.profileImage
        : `http://localhost:8888/api/patients/${this.patient.id}/profileImage`)
      : 'assets/default.jpg';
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

  getDoctorsInArea() {
    if (this.patient?.address?.state) {
      this.doctorService.getDoctorsByState(this.patient.address.state).subscribe({
        next: (doctors) => this.doctorsInArea = doctors,
        error: (error) => console.error('Error fetching doctors:', error)
      });
    }
  }
 fetchMedicalHistoryWithDoctorInfo() {
    this.medicalHistoryService.getAllMedicalHistoriesForPatient(this.patientId).subscribe({
      next: (res: any) => {
        const histories: MedicalHistory[] = res.histories;

        if (Array.isArray(histories)) {
          this.appointmentService.getPatientAppointments(this.patientId).subscribe({
            next: (appointments: any[]) => {
              const enrichedHistory$ = histories.map(async history => {
                const matchedAppointment = appointments.find(
                  app => String(app._id) === String(history.appointmentId)
                );

                const doctor = await this.doctorService.getDoctorById(history.doctorId).toPromise();

                return {
                  doctorName: doctor ? `${doctor.firstName} ${doctor.lastName}` : 'Unknown Doctor',
                  doctorSpecialty: doctor?.specialty || 'Unknown Specialty',
                  appointmentDescription: matchedAppointment?.description || 'No Description Found',
                  note: history.note,
                  date: history.date,
                  time: history.time,
                  doctorId: history.doctorId,
                };
              });

              Promise.all(enrichedHistory$).then(results => {
                const doctorSpecialty = this.doctorSpecialty || 'Unknown Specialty';

                const matchingSpecialty = results.filter(h => h.doctorSpecialty === doctorSpecialty);
                const otherSpecialties = results.filter(h => h.doctorSpecialty !== doctorSpecialty);

                const sortByDate = (a: any, b: any) =>
                  new Date(b.date).getTime() - new Date(a.date).getTime();

                matchingSpecialty.sort(sortByDate);
                otherSpecialties.sort(sortByDate);

                this.medicalHistories = [...matchingSpecialty, ...otherSpecialties];
                console.log("Filtered + Sorted Medical Histories:", this.medicalHistories);
              });
            },
            error: err => {
              console.error("Error fetching appointments:", err);
            }
          });
        }
      },
      error: err => {
        console.error("Error fetching medical histories:", err);
      }
    });
  }
  
  signOut(): void {
    this.isSigningOut = true;
    setTimeout(() => {
      this.authService.logout();
    }, 1500); 
  }
}
