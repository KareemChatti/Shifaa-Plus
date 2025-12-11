import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Doctor } from '../../models/doctor.model';
import { ActivatedRoute, Router } from '@angular/router';
import { DoctorService } from '../../services/doctor.service';
import { HttpClient } from '@angular/common/http';
import { PatientService } from '../../services/patient.service';
import { Patient } from '../../models/patient.model';
import { AppointmentService } from '../../services/appointments.service';
import { forkJoin } from 'rxjs';
import { MedicalHistoryService } from '../../services/medicalHistory.service';
import { MedicalHistory } from '../../models/medicalHistory.model';
import { io, Socket } from 'socket.io-client';

@Component({
  selector: 'app-doctors-patient-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './doctors-patient-profile.component.html',
  styleUrls: ['./doctors-patient-profile.component.css']
})
export class DoctorsPatientProfileComponent implements OnInit {
  doctor!: Doctor | undefined;
  doctorId!: number;
  patient!: Patient;
  patientId!: number;
  doctorProfileImageUrl: string = '';
  patientProfileImageUrl: string = '';
  passedWithDoctor: number = 0;
  passedWithSameSpecialty: number = 0;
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
  notifications: any[] = [];
  unreadCount = 0;
  isModalOpen1 = false;
  hovering: boolean = false;

   newNotification: any = null;
    socket: Socket | undefined; 

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private doctorService: DoctorService,
    private patientService: PatientService,
    private appointmentService: AppointmentService,
    private medicalHistoryService: MedicalHistoryService,
    private http: HttpClient
  ) { }

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.doctorId = +params['doctorId'];
      this.patientId = +params['patientId'];
      this.loadDoctorAndPatientDetails();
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
  loadDoctorAndPatientDetails() {
    const doctorRequest = this.doctorService.getDoctorById(this.doctorId);
    const patientRequest = this.patientService.getPatientById(this.patientId);

    forkJoin([doctorRequest, patientRequest]).subscribe({
      next: ([doctor, patient]) => {
        this.doctor = doctor;
        this.patient = patient;
        this.doctorProfileImageUrl = this.getDoctorImageUrl();
        this.patientProfileImageUrl = this.getPatientImageUrl();
        this.fetchAppointmentStats();
        this.fetchMedicalHistoryWithDoctorInfo();
      },
      error: (error) => {
        console.error('Error fetching doctor or patient details:', error);
      }
    });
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

  fetchAppointmentStats() {
    this.appointmentService.getDoctorAppointments(this.doctorId).subscribe((doctorAppointments: any[]) => {
      if (doctorAppointments.length > 0) {
        this.doctorService.getDoctorById(this.doctorId).subscribe({
          next: (doctor) => {
            this.doctorSpecialty = doctor.specialty;
            this.passedWithDoctor = doctorAppointments.filter(app => {
              const status = app.status?.toLowerCase().trim();
              const isMatching = status === 'passed' && app.patientId === this.patientId;
              return isMatching;
            }).length;

            this.appointmentService.getPatientAppointments(this.patientId).subscribe((patientAppointments: any[]) => {
              let passedWithSameSpecialtyCount = 0;

              patientAppointments.forEach((app) => {
                const status = app.status?.toLowerCase().trim();
                if (status === 'passed') {
                  this.doctorService.getDoctorById(app.doctorId).subscribe({
                    next: (doctor) => {
                      if (doctor.specialty === this.doctorSpecialty) {
                        passedWithSameSpecialtyCount++;
                      }
                    },
                    error: (error) => {
                      console.error(`Error fetching doctor details for appointment with doctor ID ${app.doctorId}:`, error);
                    }
                  });
                }
              });
              setTimeout(() => {
                this.passedWithSameSpecialty = passedWithSameSpecialtyCount;
              }, 500);
            });
          },
          error: (error) => {
            console.error('Error fetching doctor details:', error);
          }
        });
      }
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
  getDoctorImageUrl(): string {
    return this.doctor?.profileImage
      ? `http://localhost:8888/api/doctors/${this.doctor.id}/profile-image`
      : 'assets/default.jpg';
  }

  getDoctorImageUrlById(doctorId: string): string {
    return `http://localhost:8888/api/doctors/${doctorId}/profile-image`;
  }
  isArrayWithItems(array: any[] | undefined): boolean {
    return Array.isArray(array) && array.length > 0;
  }

  getPatientImageUrl(): string {
    if (this.patient?.profileImage) {
      return this.patient.profileImage.startsWith('http')
        ? this.patient.profileImage
        : `http://localhost:8888/api/patients/${this.patient.id}/profileImage`;
    }
    return 'assets/default.jpg';
  }

  get age(): number | null {
    if (!this.patient?.birthDate) return null;
    const birthDate = new Date(this.patient.birthDate);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  }
}
