import { Component, OnInit } from '@angular/core';
import { AppointmentService } from '../../services/appointments.service';
import { AvailableSlot, Doctor } from '../../models/doctor.model';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DoctorService } from '../../services/doctor.service';
import moment from 'moment';
import { PatientService } from '../../services/patient.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-appointment-calendar',
  imports: [CommonModule, FormsModule],
  templateUrl: './appointment-calendar.component.html',
  styleUrls: ['./appointment-calendar.component.css']
})
export class AppointmentCalendarComponent implements OnInit {
  doctor!: Doctor;
  doctorId!: number;
  slotsByDate: { [date: string]: AvailableSlot[] } = {};
  slotDuration: number = 60;
  patientInfo: { [patientId: number]: { firstName: string, lastName: string } } = {};
  patient: any;
  isSigningOut: boolean = false;

  constructor(
    private appointmentsService: AppointmentService,
    private doctorService: DoctorService,
    private patientService: PatientService,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService
  ) { }

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const doctorId = +params.get('id')!;
      this.doctorId = doctorId;
      this.loadSlots();
      this.loadAppointments();
    });
  }
  getProfileImageUrl(patient: any): string {
    const imageUrl = patient?.profileImage
      ? (patient.profileImage.startsWith('http')
        ? patient.profileImage
        : `http://localhost:8888/api/patients/${patient.id}/profileImage`)
      : 'assets/default.jpg';
    console.log('Image URL:', imageUrl);
    return imageUrl;
  }

  loadAppointments(): void {
    this.appointmentsService.getDoctorAppointments(this.doctorId).subscribe(appointments => {
      for (const date in this.slotsByDate) {
        const slots = this.slotsByDate[date];

        for (const slot of slots) {
          if (slot.status === 'booked' || slot.status === 'rescheduled' || slot.status === 'passed'|| slot.status === 'unattended') {
            const matchingAppointment = appointments.find((appointment: { date: string; time: string; }) =>
              appointment.date === date && appointment.time === slot.time
            );

            if (matchingAppointment) {
              const patientId = matchingAppointment.patientId;
              if (patientId) {
                this.patientService.getPatientById(patientId).subscribe(patient => {
                  slot.patientName = `${patient.firstName} ${patient.lastName}`;
                  slot.patientImage = this.getProfileImageUrl(patient);
                  console.log(`Patient Image URL for ${slot.patientName}: ${slot.patientImage}`);
                });
              }
            }
          }
        }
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

  getDayName(date: string): string {
    return moment(date).format('dddd');
  }

  loadSlots(): void {
    this.doctorService.getDoctorSchedule(this.doctorId).subscribe(schedule => {
      this.slotDuration = schedule?.duration || 60;
      console.log('Doctor Slot Duration:', this.slotDuration);

      this.appointmentsService.getAvailableSlots(this.doctorId).subscribe(slots => {
        this.slotsByDate = this.groupSlotsByDate(slots);
        this.addMissingSlots();
        this.loadAppointments(); 
      });
    });
  }


  groupSlotsByDate(slots: AvailableSlot[]): { [date: string]: AvailableSlot[] } {
    return slots.reduce((acc, slot) => {
      if (!acc[slot.date]) acc[slot.date] = [];
      acc[slot.date].push(slot);
      return acc;
    }, {} as { [date: string]: AvailableSlot[] });
  }

  generateFullDaySlots(date: Date): AvailableSlot[] {
    const slots: AvailableSlot[] = [];
    const startTime = 8;
    const endTime = 18;
    for (let hour = startTime; hour < endTime; hour++) {
      for (let minute = 0; minute < 60; minute += this.slotDuration) {
        const timeString = `${hour < 10 ? '0' : ''}${hour}:${minute === 0 ? '00' : minute}`;
        slots.push({
          date: date.toISOString().split('T')[0],
          time: timeString,
          status: 'available'
        });
      }
    }

    return slots;
  }

  addMissingSlots(): void {
    const today = new Date();
    const backendDates = Object.keys(this.slotsByDate);
    const knownDatesSet = new Set(backendDates);
    for (let i = 0; i < 28; i++) {
      const currentDate = new Date(today);
      currentDate.setDate(today.getDate() + i);
      const dateString = currentDate.toISOString().split('T')[0];

      if (!knownDatesSet.has(dateString)) {
        this.slotsByDate[dateString] = this.generateDayOffSlots(currentDate);
      } else {
        const slots = this.slotsByDate[dateString];
        const fullSlots = this.generateFullDaySlots(currentDate);

        fullSlots.forEach(fullSlot => {
          const exists = slots.some(slot => slot.time === fullSlot.time);
          if (!exists) {
            slots.push({ ...fullSlot, status: 'break' });
          }
        });
      }
    }
    this.sortSlotsByTime();
  }
  sortSlotsByTime(): void {
    Object.keys(this.slotsByDate).forEach(date => {
      this.slotsByDate[date].sort((a, b) => {
        const timeA = a.time.split(":").map(Number);
        const timeB = b.time.split(":").map(Number);
        return timeA[0] - timeB[0] || timeA[1] - timeB[1];
      });
    });
  }

  generateDayOffSlots(date: Date): AvailableSlot[] {
    return [];
  }

  isDayOff(date: string): boolean {
    const slots = this.slotsByDate[date];
    return !slots || slots.every(slot => slot.status === 'day off');
  }

  getDates(): string[] {
    return Object.keys(this.slotsByDate).sort();
  }

  getTimeSlots(): string[] {
    for (let date of this.getDates()) {
      if (this.slotsByDate[date]?.length) {
        return this.slotsByDate[date].map(slot => slot.time);
      }
    }
    return []; 
  }

  getSlotForTime(date: string, time: string) {
    return this.slotsByDate[date]?.find(slot => slot.time === time);
  }

  signOut(): void {
    this.isSigningOut = true;
    setTimeout(() => {
      this.authService.logout();
    }, 1500);
  }
}
