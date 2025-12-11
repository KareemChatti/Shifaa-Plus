import { ActivatedRoute, Router } from '@angular/router';
import { DoctorService } from '../../services/doctor.service';
import { AvailableDay, Doctor } from '../../models/doctor.model';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import moment from 'moment-timezone';
import { AppointmentService } from '../../services/appointments.service';
import { PatientService } from '../../services/patient.service';
import { MedicalHistoryService } from '../../services/medicalHistory.service';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Patient } from '../../models/patient.model';
import { Chart } from 'chart.js';
import { Appointment } from '../../models/appointment.model';
import { io, Socket } from 'socket.io-client';
import { AuthService } from '../../services/auth.service';
import { ToastrService } from 'ngx-toastr';


@Component({
  selector: 'app-doctor-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './doctor-dashboard.component.html',
  styleUrls: ['./doctor-dashboard.component.css']
})
export class DoctorDashboardComponent implements OnInit, OnDestroy {
  doctor!: Doctor;
  doctorId!: number;
  averageRating: number = 0;
  totalRatings: number = 0;
  ratingPercentages: { [key: number]: number } = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  showScheduleReminder = false;
  showScheduleModal = false;
  consultationDuration: number = 30;
  isUpdateMode: boolean = false;
  todayIndex = new Date().getDay();
  todayFormatted: string = '';
  weekDays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  appointments: any[] = [];
  bookedAppointments: any[] = [];
  patientDataMap: any = {};
  todaySchedule: any;
  todayName: string = '';
  schedule = this.weekDays.map(() => ({
    active: false,
    slot1: { startTime: "", endTime: "" },
    slot2: { startTime: "", endTime: "" },
  }));
  noScheduleYet: boolean = false;
  pastAppointmentsWithoutNotes: any[] = [];
  passedAppointments: any[] = [];
  chart: any;
    patient: Patient | null = null;
    patientId!: number;
    profileImageUrl: string = '';
    isModalOpen = false;
    selectedRating: number = 0;
    feedback: string = '';
    showFeedbackBox: boolean = false;
    stars = new Array(5);
    rating: number = 0;
    existingReview: any = null;
    allReviews: any[] = [];
    showReviewsModal: boolean = false;
    highestRatedReview: any = null;
    ratingsCount: number = 0;
    fiveStarPercentage: number = 0;
  notifications: any[] = [];
  unreadCount = 0;
  isModalOpen1 = false;
  hovering: boolean = false;
 newNotification: any = null;
  socket: Socket | undefined; 
  isSigningOut: boolean = false;
  showBanner: boolean = true;

  
  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private doctorService: DoctorService,
    private appointmentService: AppointmentService,
    private patientService: PatientService,
    private medicalHistoryService: MedicalHistoryService,
    private toastr: ToastrService,
    private http: HttpClient,
    private authService: AuthService
  ) { }

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.doctorId = +params['id'];
      console.log('Doctor ID:', this.doctorId);
      this.doctorService.getDoctorById(this.doctorId).subscribe({
        next: (doctor) => {
          this.doctor = doctor;
        },
        error: (error) => {
          console.error('Error fetching doctor details:', error);
        }
      });
    });


    this.fetchDoctorRatings();
    const now = moment().tz('Africa/Tunis');

    this.todayIndex = now.day();
    this.todayName = this.weekDays[this.todayIndex];
    const today = new Date().toLocaleString('en-US', { timeZone: 'Africa/Tunis' });
    const date = new Date(today);
    this.checkDoctorSchedule();
    const todayFormatted = now.format('MMMM Do YYYY');
    this.todayFormatted = todayFormatted;

    this.doctorService.getDoctorSchedule(this.doctorId).subscribe({
      next: (data) => {
        this.schedule = this.initializeScheduleWithData(data.availableDays);
        this.todaySchedule = this.schedule[this.todayIndex];
      },
      error: (error) => {
        console.error('Error fetching schedule:', error);
      }
    });
    this.appointmentService.getDoctorAppointments(this.doctorId).subscribe({
      next: (data) => {
        this.appointments = data;
        this.bookedAppointments = this.appointments.filter((appt: any) =>
          appt.status === 'booked' || appt.status === 'rescheduled'
        );

        this.bookedAppointments.forEach(appt => {
          if (!this.patientDataMap[appt.patientId]) {
            this.patientService.getPatientById(appt.patientId).subscribe({
              next: (patient) => {
                this.patientDataMap[appt.patientId] = {
                  id: patient.id,
                  firstName: patient.firstName,
                  lastName: patient.lastName,
                  profileImage: patient.profileImage
                };
              },
              error: (error) => {
                console.error('Error fetching patient ${ appt.patientId }', error);
                this.patientDataMap[appt.patientId] = {
                  firstName: 'Unknown',
                  lastName: '',
                  profileImage: ''
                };
              }
            });
          }
        });
      },
      error: (error) => console.error('Error fetching appointments:', error)
    });

    this.medicalHistoryService.getPassedAppointmentsWithoutNote(this.doctorId).subscribe({
      next: (response: any) => {
        const appointments = response.appointments || [];
        appointments.forEach((appointment: { patientId: number; description: any; _id: any; date: any; time: any; }) => {
          this.patientService.getPatientById(appointment.patientId).subscribe({
            next: (patient) => {
              const appointmentDetails = {
                patientName: `${patient.firstName} ${patient.lastName}`,
                description: appointment.description,
                note: '', 
                appointmentId: appointment._id, 
                patientId: patient.id,
                doctorId: this.doctorId,
                date: appointment.date,
                time: appointment.time
              };
              this.passedAppointments.push(appointmentDetails);
            },
            error: (error) => console.error(`Error fetching patient data for appointment ${appointment._id}`, error)
          });
        });
      },
      error: (error) => console.error('Error fetching past appointments without notes:', error)
    });
  

    this.appointmentService.getDoctorAppointments(this.doctorId).subscribe(
      (appointments: Appointment[]) => {
        this.appointments = appointments;
        const weekdayCounts = this.getAppointmentsCountByWeekday(this.appointments);

        const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const labels = weekdays;
        const data = weekdays.map(day => weekdayCounts[day] || 0); 

        this.createChart(labels, data);
      },
      (error) => {
        console.error('Error fetching appointments:', error);
      }
    );
  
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

  getAppointmentsCountByWeekday(appointments: Appointment[]) {
    let appointmentCount: { [key: string]: number } = {};

    appointments.forEach(appt => {
      const date = new Date(appt.date);
      const weekday = date.toLocaleString('en-US', { weekday: 'long' }); 
      appointmentCount[weekday] = (appointmentCount[weekday] || 0) + 1;
    });

    return appointmentCount;
  }

  createChart(labels: string[], data: number[]) {
    this.chart = new Chart('appointmentsChart', {
      type: 'bar', 
      data: {
        labels: labels, 
        datasets: [{
          label: 'Appointments Count',
          data: data,  
          backgroundColor: '#007bff',  
          borderColor: '#007bff', 
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        scales: {
          x: {
            beginAtZero: true,
            ticks: {
              font: {
                size: 38, 
              }
            }
          },
          y: {
            beginAtZero: true,
            ticks: {
              font: {
                size: 40,  
              }
            }
          }
        },
        plugins: {
          legend: {
            labels: {
              font: {
                size: 50, 
              }
            }
          }
        }
      }
    });

    const chartContainer = document.getElementById('appointmentsChart');
    if (chartContainer) {
      chartContainer.style.width = '470px';  
      chartContainer.style.height = '300px'; 
      chartContainer.style.marginLeft = '45%'; 
   
     chartContainer.style.position = 'absolute';
    }
  }


  addNoteToAppointment(appointmentId: string, note: string): void {
    const noteData = {
      appointmentId: appointmentId,
      note: note,
      doctorId: this.doctorId,
      date: moment().format('YYYY-MM-DD'),
      time: moment().format('HH:mm')
    };

    this.medicalHistoryService.addMedicalHistory(noteData).subscribe({
      next: (response) => {
        console.log('Note added successfully:', response);
        location.reload();
      },
      error: (error) => console.error('Error adding note:', error)
    });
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

  getProfileImageUrl(): string {
    if (this.doctor?.profileImage) {
      return `http://localhost:8888/api/doctors/${this.doctor.id}/profile-image`;
    }
    return 'assets/default.jpg';
  }

  checkDoctorSchedule(): void {
    this.doctorService.getDoctorSchedule(this.doctorId).subscribe({
      next: (schedule) => {
        this.showScheduleReminder = !schedule?.availableDays?.length;
        this.noScheduleYet = !schedule?.availableDays?.length;
      },
      error: (error) => {
        if (error.status === 404) {
          this.showScheduleReminder = true;
          this.noScheduleYet = true;
        } else {
          console.error('Error fetching schedule:', error);
        }
      },
    });
  }
  openScheduleModal() {
    this.showScheduleModal = true;
  }

  closeModal() {
    this.showScheduleModal = false;
  }
  saveSchedule() {
    const availableDays = this.schedule
      .map((day, index) =>
        day.active
          ? {
            dayOfWeek: index,
            slots: [
              ...(day.slot1.startTime && day.slot1.endTime
                ? [{ startTime: day.slot1.startTime, endTime: day.slot1.endTime }]
                : []),
              ...(day.slot2.startTime && day.slot2.endTime
                ? [{ startTime: day.slot2.startTime, endTime: day.slot2.endTime }]
                : []),
            ],
          }
          : null
      )
      .filter(day => day !== null) as AvailableDay[]; 

    const request$ = this.isUpdateMode
      ? this.doctorService.updateDoctorSchedule(this.doctorId, availableDays, this.consultationDuration)
      : this.doctorService.addDoctorSchedule(this.doctorId, availableDays, this.consultationDuration);

    request$.subscribe({
      next: () => {
        this.showScheduleModal = false;
        location.reload();
      },
      error: (err) => {
        console.error("Error saving schedule:", err);

        if (err.error && err.error.errors) {
          err.error.errors.forEach((errorMessage: string) => {
            this.toastr.error(`${errorMessage}`);
          });
        } else if (err.error && err.error.message) {
          this.toastr.error(`${err.error.message}`);
        } else {
          this.toastr.error('An unknown error occurred while saving the schedule.');
        }
      }
    });
  }


  openUpdateSchedule() {
    this.doctorService.getDoctorSchedule(this.doctorId).subscribe({
      next: (data) => {
        this.isUpdateMode = true;
        this.schedule = this.initializeScheduleWithData(data.availableDays);
        this.consultationDuration = data.duration;
        this.showScheduleModal = true;
      },
      error: (err) => {
        if (err.status === 404) {
          this.isUpdateMode = false;
          this.schedule = this.initializeScheduleWithData([]);
          this.consultationDuration = 30;
          this.showScheduleModal = true;
        } else {
          console.error('Error fetching schedule:', err);
        }
      }
    });
  }

  initializeScheduleWithData(availableDays: any[]): any[] {
    const schedule = Array(7).fill(null).map(() => ({
      active: false,
      slot1: { startTime: '', endTime: '' },
      slot2: { startTime: '', endTime: '' }
    }));

    availableDays.forEach(day => {
      const dayIndex = day.dayOfWeek;
      schedule[dayIndex].active = true;

      if (day.slots.length > 0) {
        if (day.slots[0]) {
          schedule[dayIndex].slot1.startTime = day.slots[0].startTime;
          schedule[dayIndex].slot1.endTime = day.slots[0].endTime;
        }
        if (day.slots[1]) {
          schedule[dayIndex].slot2.startTime = day.slots[1].startTime;
          schedule[dayIndex].slot2.endTime = day.slots[1].endTime;
        }
      }
    });

    return schedule;
  }

  get todaySlot1() {
    return this.schedule[this.todayIndex]?.slot1 || {};
  }

  get todaySlot2() {
    return this.schedule[this.todayIndex]?.slot2 || {};
  }

  isWorkingToday(): boolean {
    const day = this.schedule[this.todayIndex];
    this.todaySchedule = day; 

    if (!day || !day.active) {
      return false; 
    }

    const hasSlot1 = day?.slot1.startTime && day?.slot1.endTime;
    const hasSlot2 = day?.slot2.startTime && day?.slot2.endTime;

    return !!hasSlot1 || !!hasSlot2;   
  }
  getProfileImageUrlpatient(patientId: number): string {
    let patient = this.patientDataMap[patientId];
    if (!patient) {
      this.patientService.getPatientById(patientId).subscribe({
        next: (data) => {
          this.patientDataMap[patientId] = {
            id: data.id,
            firstName: data.firstName,
            lastName: data.lastName,
            profileImage: data.profileImage
          };
        },
        error: (error) => {
          console.error('Error fetching patient data', error);
          this.patientDataMap[patientId] = {
            firstName: 'Unknown',
            lastName: '',
            profileImage: ''
          };
        }
      });
      return 'assets/default.jpg';  
    }
    if (patient?.profileImage) {
      return patient.profileImage.startsWith('http')
        ? patient.profileImage
        : `http://localhost:8080/api/patients/${patient.id}/profileImage`;
    }

    return 'assets/default.jpg';
  }

  
  onAppointmentClick(appt: any): void {
    const patientId = appt.patientId;
    const doctorId = this.doctorId;
    this.router.navigate([`doctor-dashboard/${doctorId}/patient/${patientId}`]);
  }
  cancelAppointment(patientId: number, doctorId: number): void {
    const confirmation = window.confirm('Are you sure you want to cancel this appointment?');

    if (confirmation) {
      this.appointmentService.cancelAppointment(patientId, doctorId).subscribe(
        () => {
          this.bookedAppointments = this.bookedAppointments.filter(
            (appt) => appt.patientId !== patientId
          );
          this.toastr.success('Appointment cancelled successfully');
          console.log('Appointment cancelled successfully');
        },
        (error) => {
         this.toastr.error('Error cancelling appointment. Please try again later.');
          console.error('Error cancelling appointment:', error);
        }
      );
    } else {
      console.log('Appointment cancellation was cancelled by the user.');
    }
  }
  fetchDoctorRatings(): void {
    this.http.get<any[]>(`http://localhost:8888/api/ratings/${this.doctorId}`)
      .subscribe(reviews => {
        this.allReviews = reviews; 
        this.totalRatings = reviews.length;

        if (reviews.length > 0) {
          let sum = 0;
          let counts: { [key: number]: number } = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

          reviews.forEach(review => {
            const value = review.rating;
            sum += value;
            counts[value] = counts[value] ? counts[value] + 1 : 1;
          });

          this.averageRating = Math.round((sum / reviews.length) * 100) / 100;

          for (let star = 1; star <= 5; star++) {
            this.ratingPercentages[star] = Math.round((counts[star] / reviews.length) * 100);
          }
          this.highestRatedReview = reviews.reduce((prev, current) =>
            current.rating > prev.rating ? current : prev
          );

        } else {
          this.averageRating = 0;
          for (let star = 1; star <= 5; star++) {
            this.ratingPercentages[star] = 0;
          }
          this.highestRatedReview = null;
        }
      }, error => {
        console.error('Error fetching doctor ratings:', error);
      });
  }

  markAsUnattended(appointment: any) {
    this.appointmentService.MarkAsUnattended(appointment.appointmentId).subscribe({
      next: (response) => {
        console.log("Appointment marked as Unattended:", response);
        appointment.status = 'unattended'; 
        this.passedAppointments = this.passedAppointments.filter(a => a.appointmentId !== appointment.appointmentId);
      },
      error: (error) => {
        console.error("Error marking appointment as Unattended:", error);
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