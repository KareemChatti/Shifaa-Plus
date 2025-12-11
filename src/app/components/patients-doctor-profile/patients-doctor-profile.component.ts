import { Component, Input, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { PatientService } from '../../services/patient.service';
import { DoctorService } from '../../services/doctor.service';
import { Doctor, Schedule, AvailableDay, Slot, AvailableSlot } from '../../models/doctor.model';
import { Patient } from '../../models/patient.model';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { AppointmentService } from '../../services/appointments.service';
import moment from 'moment';
import { Appointment } from '../../models/appointment.model';
import { ToastrService } from 'ngx-toastr';


@Component({
  selector: 'app-patients-doctor-profile',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, CommonModule],
  templateUrl: './patients-doctor-profile.component.html',
  styleUrls: ['./patients-doctor-profile.component.css']
})
export class PatientsDoctorProfileComponent implements OnInit {
  patient: Patient | null = null;
  patientId!: number;
  doctor: Doctor | null = null;
  profileImageUrl: string = '';
  isModalOpen = false;
  selectedRating: number = 0;
  feedback: string = '';
  showFeedbackBox: boolean = false;
  doctorId: number = 1;
  stars = new Array(5);
  rating: number = 0;
  existingReview: any = null;
  allReviews: any[] = [];
  showReviewsModal: boolean = false;
  highestRatedReview: any = null;
  ratingsCount: number = 0;
  fiveStarPercentage: number = 0;
  description: string = '';
  isReturningPatient: boolean = false;
  nearestAvailableDate: string | null = null;
  availableSlots: string[] = [];
  availableDates: string[] = []; 
  availableSlotsByDate: AvailableSlot[] = [];
  slotsByDay: { [day: string]: AvailableSlot[] } = {};
  selectedSlot: AvailableSlot | null = null;
  currentAppointment: any = null; 
  isRescheduleModalVisible: boolean = false;
  isModal: boolean = false;
  isModalVisible: boolean = false;
  canRate: boolean = false; 


  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private patientService: PatientService,
    private doctorService: DoctorService,
    private appointmentService: AppointmentService,
        private toastr: ToastrService,
    private http: HttpClient
  ) { }


  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.patientId = +params['patientId'];
      this.doctorId = +params['doctorId'];
      if (!this.patientId || !this.doctorId) return;

      this.doctorService.getDoctorById(this.doctorId).subscribe({
        next: (doctor) => {
          this.doctor = doctor;
          this.profileImageUrl = this.getDoctorProfileImageUrl(doctor);
        },
        error: () => { }
      });

      this.patientService.getPatientById(this.patientId).subscribe({
        next: (patient) => {
          this.patient = patient;
        },
        error: () => { }
      });

      this.fetchAvailableSlots();
      this.loadDoctorSchedule();
      this.fetchExistingReview();
      this.fetchDoctorRatings();
      this.fetchPatientAppointments(this.patientId);
      this.hasPassedAppointment();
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
  hasPassedAppointment() {
    this.appointmentService.getPatientAppointments(this.patientId)
      .subscribe(appointments => {
        const appointmentWithDoctor = appointments.find((appointment: { doctorId: number; status: string; }) =>
          appointment.doctorId === this.doctorId && appointment.status === 'passed');

        if (appointmentWithDoctor) {
          this.canRate = true;
        } else {
          this.canRate = false;
        }
      }, (error) => {
        console.error('Error fetching appointments:', error);
        this.canRate = false; 
      });
  }

  selectPatientType(type: string): void {
    this.isReturningPatient = type === 'returning';
  }

  bookAppointment(): void {
    const appointmentData = {
      doctorId: this.doctorId,
      patientId: this.patientId,
      description: this.description,
      isReturningPatient: this.isReturningPatient,
      date: this.selectedSlot?.date,
      time: this.selectedSlot?.time,
      status: 'booked',
    };

    this.appointmentService.bookAppointment(appointmentData).subscribe({
      next: () => {
        this.close();
        this.fetchAvailableSlots();
      },
      error: (error) => {
        if (error.status === 400) {
          const errorMessage = error.error.message;
          if (errorMessage.includes("You already have an active appointment with this doctor")) {
            this.toastr.error("You already have an active appointment with this doctor. Please finish your current appointment before booking another one.");
          } else if (errorMessage.includes("You already have an appointment at this time with another doctor")) {
            this.toastr.error("You already have an appointment at this time with another doctor. Please choose a different time.");
          } else {
            this.toastr.error(errorMessage);
          }
        } else {
          this.toastr.error('An unexpected error occurred, please try again.');
        }
      }
    });
  }

  fetchPatientAppointments(patientId: number): void {
    this.appointmentService.getPatientAppointments(patientId).subscribe({
      next: (appointments) => {
        this.currentAppointment = appointments.find(
          (appointment: Appointment) =>
            appointment.doctorId === this.doctorId &&
            (appointment.status === 'booked' || appointment.status === 'rescheduled')
        );
      },
      error: () => { }
    });
  }


  selectSlot(slot: AvailableSlot): void {
    this.selectedSlot = slot;
    if (this.currentAppointment) {
      this.isRescheduleModalVisible = true;
    } else {
      if (!this.description || this.description.trim() === '') {
        this.toastr.info('Please provide a description before selecting a slot.');
        return;
      }
      this.open();
      this.closeModal();
    }
  }

  rescheduleAppointment(): void {
    const rescheduleData = {
      newDate: this.selectedSlot?.date,
      newTime: this.selectedSlot?.time,
      status: 'booked',
      description: this.description
    };

    this.appointmentService.rescheduleAppointment(this.patientId, this.doctorId, rescheduleData).subscribe({
      next: () => {
        this.closeModal();
        this.fetchAvailableSlots();
        this.currentAppointment = null;
      },
      error: (error) => {
        const errorMessage = error?.error?.message || 'Failed to reschedule appointment.';
        this.closeModal();
        if (error.status === 400) {
          if (errorMessage.includes("You already have an appointment at this time with another doctor")) {
            this.toastr.error("You already have an appointment at this time with another doctor. Please choose a different time.");
          } else {
            this.toastr.error( errorMessage);
          }
        } else {
          this.toastr.error("🚨 Something went wrong while rescheduling. Please try again later.");
        }
      }
    });
  }

  fetchAvailableSlots(): void {
    this.appointmentService.getAvailableSlots(this.doctorId).subscribe((slots: AvailableSlot[]) => {
      this.availableSlotsByDate = slots;
      this.setNearestAvailableDate(slots);
      this.groupSlotsByDate(slots);
    });
  }
  groupSlotsByDate(slots: AvailableSlot[]): void {
    this.slotsByDay = {};
    slots.forEach(slot => {
      if (!this.slotsByDay[slot.date]) {
        this.slotsByDay[slot.date] = [];
      }
      this.slotsByDay[slot.date].push(slot);
    });

    const today = new Date().toISOString().split('T')[0];
    this.availableDates = Object.keys(this.slotsByDay).filter(date => date !== today);
  }


  openModal(): void {
    this.isModalVisible = true;
  }

  closeModal(): void {
    this.isModalVisible = false;
    this.isRescheduleModalVisible = false;
  }

  open(): void {
    this.isModal = true;
  }

  close(): void {
    this.isModal = false;
  }

  loadDoctorSchedule(): void {
    this.doctorService.getDoctorSchedule(this.doctorId).subscribe();
  }

  setNearestAvailableDate(slots: AvailableSlot[]): void {
    if (slots.length === 0) {
      this.nearestAvailableDate = null;
      this.availableSlotsByDate = [];
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    const filteredSlots = slots.filter(slot => slot.date !== today);


    if (filteredSlots.length === 0) {
      this.nearestAvailableDate = null;
      this.availableSlotsByDate = [];
      return;
    }

    const sorted = [...filteredSlots].sort((a, b) => {
      const aDateTime = new Date(`${a.date}T${a.time}`);
      const bDateTime = new Date(`${b.date}T${b.time}`);
      return aDateTime.getTime() - bDateTime.getTime();
    });

    const nearest = sorted[0];
    this.nearestAvailableDate = moment(nearest.date).format('dddd, MMMM Do YYYY');
    this.availableSlots = sorted.filter(s => s.date === nearest.date).map(s => s.time);
    this.availableSlotsByDate = sorted.filter(s => s.date === nearest.date);
  }
  get formattedCurrentAppointmentDate(): string {
    if (!this.currentAppointment?.date || !this.currentAppointment?.time) return '';
    return moment(`${this.currentAppointment.date} ${this.currentAppointment.time}`, 'YYYY-MM-DD HH:mm')
      .format('dddd, MMMM Do YYYY [at] h:mm A');
  }

  get formattedSelectedSlotDate(): string {
    if (!this.selectedSlot?.date || !this.selectedSlot?.time) return '';
    return moment(`${this.selectedSlot.date} ${this.selectedSlot.time}`, 'YYYY-MM-DD HH:mm')
      .format('dddd, MMMM Do YYYY [at] h:mm A');
  }


  fetchExistingReview() {
    this.http.get(`http://localhost:8888/api/ratings/${this.doctorId}/patient/${this.patientId}`)
      .subscribe((review: any) => {
        if (review) {
          this.existingReview = review;
          this.selectedRating = review.rating;
          this.feedback = review.feedback;
          this.rating = review.rating;
        }
      }, (error) => console.error('Error fetching existing review:', error));
  }
  
  fetchDoctorRatings() {
    this.http.get<any[]>(`http://localhost:8888/api/ratings/${this.doctorId}`)
      .subscribe((ratings: any[]) => {
        console.log('Fetched doctor ratings:', ratings);
        if (ratings && ratings.length > 0) {
          this.ratingsCount = ratings.length;
          this.allReviews = ratings.sort((a, b) => {
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          });
          this.highestRatedReview = ratings.reduce((prev, current) =>
            (prev.rating >= current.rating ? prev : current)
          );
          const fiveStarCount = ratings.filter(rating => rating.rating === 5).length;
          this.fiveStarPercentage = Math.round((fiveStarCount / ratings.length) * 100);
        } else {
          this.ratingsCount = 0;
          this.highestRatedReview = null;
          this.fiveStarPercentage = 0;
          this.allReviews = [];
        }
      }, (error) => console.error('Error fetching doctor ratings:', error));
  }

  openReviewsModal(): void {
    this.showReviewsModal = true;
  }

  closeReviewsModal(): void {
    this.showReviewsModal = false;
  }

  submitRating() {
    const ratingData = {
      doctor: { id: this.doctorId },
      patient: { id: this.patientId },
      rating: this.selectedRating,
      feedback: this.feedback
    };

    this.http.post('http://localhost:8888/api/ratings', ratingData)
      .subscribe(response => {
        console.log(this.existingReview ? 'Rating updated successfully!' : 'Rating submitted successfully!', response);
        this.existingReview = response;
        this.fetchDoctorRatings();
      }, error => {
        console.error('Error submitting/updating rating:', error);
      });
  }

  setRating(value: number) {
    this.rating = value;
    this.selectedRating = value;
    this.showFeedbackBox = value > 0;
  }

  getDoctorProfileImageUrl(doctor: Doctor): string {
    if (!doctor?.profileImage) return 'assets/default-profile.png';

    if (doctor.profileImage instanceof Blob) {
      return URL.createObjectURL(doctor.profileImage);
    }

    if (typeof doctor.profileImage === 'string' && doctor.profileImage.startsWith('http')) {
      return doctor.profileImage;
    }

    return `data:${doctor.profileImageContentType};base64,${doctor.profileImage}`;
  }
  getProfileImageUrl(): string {
    return this.patient?.profileImage
      ? (this.patient.profileImage.startsWith('http')
        ? this.patient.profileImage
        : `http://localhost:8888/api/patients/${this.patient.id}/profileImage`)
      : 'assets/default.jpg';
  }

 
  viewProfile(): void {
    this.router.navigate([`/patient-profile/${this.patientId}`]);
  }
  viewDashboard(): void {
    this.router.navigate([`/patient-dashboard/${this.patientId}`]);
  }
}

