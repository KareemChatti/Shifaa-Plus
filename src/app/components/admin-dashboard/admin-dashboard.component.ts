import { Component, OnInit } from '@angular/core';
import { Chart, registerables } from 'chart.js';
import { AdminService } from '../../services/admin.service';
import { AppointmentService } from '../../services/appointments.service';
import { DoctorService } from '../../services/doctor.service';
import { Router, ActivatedRoute } from '@angular/router';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Appointment } from '../../models/appointment.model';
import { AuthService } from '../../services/auth.service';

Chart.register(...registerables);

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [RouterModule, CommonModule],
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.css']
})
export class AdminDashboardComponent implements OnInit {
  totalDoctors: number = 0;
  totalPatients: number = 0;
  totalAppointments: number = 0;
  bookedAppointments: number = 0;
  passedAppointments: number = 0;
  cancelledAppointments: number = 0;
  rescheduledAppointments: number = 0;
  unattendedAppointments: number = 0;
  upcomingAppointments: number = 0;
  monthlyAppointmentData: number[] = Array(12).fill(0);
  isLoading: boolean = true;
  isSigningOut: boolean = false;

  constructor(
    private adminService: AdminService,
    private appointmentService: AppointmentService,
    private doctorService: DoctorService,
    private router: Router,
    private route: ActivatedRoute,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadDashboardData();
  }

  loadDashboardData() {
    this.isLoading = true;
    
    this.adminService.getAllDoctors().subscribe({
      next: (doctors) => {
        this.totalDoctors = doctors.length;
        this.checkLoadingComplete();
      },
      error: (err) => console.error('Failed to load doctors:', err)
    });
    
    this.adminService.getAllPatients().subscribe({
      next: (patients) => {
        this.totalPatients = patients.length;
        this.checkLoadingComplete();
      },
      error: (err) => console.error('Failed to load patients:', err)
    });

    this.doctorService.getAllAppointments().subscribe({
      next: (appointments: Appointment[]) => {
        this.processAppointments(appointments);
        this.checkLoadingComplete();
      },
      error: (err: any) => console.error('Failed to load appointments:', err)
    });
  }

  checkLoadingComplete() {
    if (this.totalDoctors !== 0 && 
        this.totalPatients !== 0 && 
        this.totalAppointments !== 0) {
      this.renderCharts();
      this.isLoading = false;
    }
  }

  processAppointments(appointments: Appointment[]) {
    this.totalAppointments = appointments.length;
    const now = new Date();
    
    appointments.forEach(app => {
      switch(app.status) {
        case 'booked': 
          this.bookedAppointments++;
        
          try {
            const appDate = new Date(app.date);
            if (appDate > now) {
              this.upcomingAppointments++;
            }
          } catch (e) {
            console.warn('Invalid date format:', app.date);
          }
          break;
        case 'passed':
          this.passedAppointments++;
          break;
        case 'rescheduled':
          this.rescheduledAppointments++;
          try {
            const appDate = new Date(app.date);
            if (appDate > now) {
              this.upcomingAppointments++;
            }
          } catch (e) {
            console.warn('Invalid date format:', app.date);
          }
          break;
        case 'unattended':
          this.unattendedAppointments++;
          break;
      }
      try {
        const date = new Date(app.date);
        if (!isNaN(date.getTime())) {
          const month = date.getMonth();
          this.monthlyAppointmentData[month]++;
        }
      } catch (e) {
        console.warn('Invalid date format:', app.date);
      }
    });
  }

  renderCharts() {
    Chart.getChart("usersChart")?.destroy();
    Chart.getChart("appointmentsChart1")?.destroy();
    Chart.getChart("appointmentsChart2")?.destroy();
    Chart.getChart("monthlyAppointmentsChart")?.destroy();
    new Chart("usersChart", {
      type: 'doughnut',
      data: {
        labels: ['Patients', 'Doctors'],
        datasets: [{
          data: [this.totalPatients, this.totalDoctors],
          backgroundColor: ['#36A2EB', '#FF6384'],
          borderWidth: 1
        }]
      },
      options: {
        responsive: false
      }
    });

    
    new Chart("appointmentsChart1", {
      type: 'pie',
      data: {
        labels: ['Booked', 'Rescheduled'],
        datasets: [{
          data: [
            this.bookedAppointments,
            this.rescheduledAppointments
          ],
          backgroundColor: [
            '#FFCE56', 
            '#9966FF'  
          ]
        }]
      },
      options: {
        responsive: false
      }
    });
    new Chart("appointmentsChart2", {
      type: 'pie',
      data: {
        labels: ['Passed', 'Unattended'],
        datasets: [{
          data: [
            this.passedAppointments,
            this.unattendedAppointments
          ],
          backgroundColor: [
            '#4BC0C0', 
            '#808080' 
          ]
        }]
      },
      options: {
        responsive: false
      }
    });

    new Chart("monthlyAppointmentsChart", {
      type: 'bar',
      data: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 
                'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
        datasets: [{
          label: 'Appointments',
          data: this.monthlyAppointmentData,
          backgroundColor: '#36A2EB'
        }]
      }
    });
  }

  viewUsers(): void {
    this.router.navigate(['/admin-dashboard/users']);
  }

  DoctorRequests(): void {
    this.router.navigate(['/admin-dashboard/doctorRequests']);
  }

  signOut(): void {
    this.isSigningOut = true;
    setTimeout(() => {
      this.authService.logout();
    }, 1500);
  }
}