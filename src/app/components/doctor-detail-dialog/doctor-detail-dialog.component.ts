import { Component, Inject, OnInit, OnDestroy } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { AdminService } from '../../services/admin.service';
import { EmailService } from '../../services/emailJs.service'; 
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Doctor } from '../../models/doctor.model';
import { MatDialogModule } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatButtonModule } from '@angular/material/button';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-doctor-detail-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatProgressSpinnerModule,
    MatButtonModule
  ],
  templateUrl: './doctor-detail-dialog.component.html',
  styleUrls: ['./doctor-detail-dialog.component.css'],
   providers: [EmailService]
})
export class DoctorDetailDialogComponent implements OnInit, OnDestroy {
  pdfUrl: SafeResourceUrl | null = null;
  isLoading = true;
  errorMessage = '';
  objectUrl: string | null = null;

  constructor(
    public dialogRef: MatDialogRef<DoctorDetailDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public doctor: Doctor,
    private adminService: AdminService,
    private emailService: EmailService, 
    public sanitizer: DomSanitizer
  ) { }

  ngOnInit(): void {
    console.log('Loading doctor details:', this.doctor);
    this.loadPdfDocument();
  }

  loadPdfDocument(): void {
    this.isLoading = true;
    this.errorMessage = '';

    if (!this.doctor || !this.doctor.id) {
      this.errorMessage = 'Doctor information is missing';
      this.isLoading = false;
      return;
    }

    console.log('Fetching PDF for doctor ID:', this.doctor.id);
    this.adminService.getDoctorDocumentUrl(this.doctor.id).subscribe({
      next: (blob: Blob) => {
        console.log('PDF blob received:', blob);
        if (blob.size === 0) {
          this.errorMessage = 'Document is empty';
          this.isLoading = false;
          return;
        }
        this.objectUrl = URL.createObjectURL(blob);
        this.pdfUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.objectUrl);
        this.isLoading = false;
        console.log('PDF URL created:', this.objectUrl);
      },
      error: (error) => {
        console.error('Error loading PDF:', error);
        this.errorMessage = 'Failed to load document: ' + (error.message || 'Unknown error');
        this.isLoading = false;
      }
    });
  }

  approveDoctor(): void {
    this.adminService.approveDoctor(this.doctor.id).subscribe({
      next: (updatedDoctor) => {
        this.dialogRef.close({ action: 'approved', doctor: updatedDoctor });
        this.emailService.sendApprovalEmail(updatedDoctor); 
      },
      error: (err) => {
        console.error('Error approving doctor:', err);
      }
    });
  }

  rejectDoctor(): void {
    this.adminService.rejectDoctor(this.doctor.id).subscribe({
      next: (updatedDoctor) => {
        this.dialogRef.close({ action: 'rejected', doctor: updatedDoctor });
        this.emailService.sendRejectionEmail(updatedDoctor);
      },
      error: (err) => {
        console.error('Error rejecting doctor:', err);
      }
    });
  }


  onCancel(): void {
    this.dialogRef.close();
  }

  ngOnDestroy(): void {
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
    }
  }
}
