import { Component, OnInit } from '@angular/core';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { AdminService } from '../../services/admin.service';
import { CommonModule } from '@angular/common';
import { MatDialog } from '@angular/material/dialog';
import { DoctorDetailDialogComponent } from '../../components/doctor-detail-dialog/doctor-detail-dialog.component';
import { MatDialogModule } from '@angular/material/dialog';
import { AuthService } from '../../services/auth.service';

// Create an interface for Doctor (optional, but recommended for clarity)
export interface Doctor {
  id: number;
  firstName: string;
  lastName: string;
  specialty: string;
}

@Component({
  selector: 'app-admin-doc-request',
  templateUrl: './admin-doc-request.component.html',
  standalone: true,
  imports: [CommonModule, RouterModule, MatDialogModule],
  styleUrls: ['./admin-doc-request.component.css']
})
export class AdminDocRequestComponent implements OnInit {
  pendingDoctors: Doctor[] = [];
  isLoading = false;
  errorMessage = '';
  isSigningOut: boolean = false;

  constructor(
    private router: Router, 
    private adminService: AdminService,
    private dialog: MatDialog,
    private route: ActivatedRoute,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.fetchPendingDoctorRequests();
  }

  fetchPendingDoctorRequests(): void {
    this.isLoading = true;
    this.adminService.getPendingDoctorRequests().subscribe({
      next: (doctors: Doctor[]) => {
        this.pendingDoctors = doctors;
        this.isLoading = false;
      },
      error: (error: any) => {
        console.error('Error fetching pending doctor requests:', error);
        this.errorMessage = 'Failed to load pending doctor requests. Please try again later.';
        this.isLoading = false;
      }
    });
  }

  viewDashboard(): void {
    this.router.navigate(['/admin-dashboard']);
  }

  viewUsers(): void {
    this.router.navigate(['/admin-dashboard/users']);
  }

  DoctorRequests(): void {
    this.router.navigate(['/admin-dashboard/doctorRequests']);
  }
  approveDoctor(doctorId: number, event?: Event): void {
    if (event) {
      event.stopPropagation(); // Prevent opening the dialog when clicking the button
    }
    
    if (confirm('Are you sure you want to approve this doctor?')) {
      this.adminService.approveDoctor(doctorId).subscribe({
        next: () => {
          this.pendingDoctors = this.pendingDoctors.filter(d => d.id !== doctorId);
        },
        error: (err) => {
          console.error('Error approving doctor:', err);
        }
      });
    }
  }

  rejectDoctor(doctorId: number, event?: Event): void {
    if (event) {
      event.stopPropagation(); 
    }
    
    if (confirm('Are you sure you want to reject this doctor?')) {
      this.adminService.rejectDoctor(doctorId).subscribe({
        next: () => {
          this.pendingDoctors = this.pendingDoctors.filter(d => d.id !== doctorId);
        },
        error: (err) => {
          console.error('Error rejecting doctor:', err);
        }
      });
    }
  }

  openDoctorDetail(doctor: Doctor): void {
    const dialogRef = this.dialog.open(DoctorDetailDialogComponent, {
      width: '600px',
      data: doctor
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result && (result.action === 'approved' || result.action === 'rejected')) {
        this.pendingDoctors = this.pendingDoctors.filter(d => d.id !== doctor.id);
      }
    });
  }
  viewDocument(doctorId: number, event?: Event): void {
    if (event) {
      event.stopPropagation(); // Prevent opening the dialog when clicking the button
    }
    
    this.adminService.getDoctorDocumentUrl(doctorId).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        window.open(url, '_blank');
      },
      error: (err) => {
        console.error('Error fetching doctor document:', err);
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