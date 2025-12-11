import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Patient } from '../models/patient.model';
import { Doctor } from '../models/doctor.model';
import { Appointment } from '../models/appointment.model';
import { Admin } from '../models/admin.model';
import { AuthService, AuthResponse } from './auth.service';

@Injectable({
  providedIn: 'root',
})
export class AdminService {
  private apiUrl = 'http://localhost:8888/api/admin';

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  getPendingDoctorRequests(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/doctors/pending`);
  }

  approveDoctor(id: number): Observable<any> {
    const url = `${this.apiUrl}/doctors/${id}/approve`;
    return this.http.put<any>(url, {});
  }

  rejectDoctor(id: number): Observable<any> {
    const url = `${this.apiUrl}/doctors/${id}/reject`;
    return this.http.put<any>(url, {});
  }

  getAllPatients(): Observable<Patient[]> {
    return this.http.get<Patient[]>(`${this.apiUrl}/patients`);
  }

  deletePatientById(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}/patients`);
  }

  getDoctorById(id: number): Observable<Doctor> {
    return this.http.get<Doctor>(`${this.apiUrl}/doctors/${id}`);
  }

  getAllDoctors(): Observable<Doctor[]> {
    return this.http.get<Doctor[]>(`${this.apiUrl}/doctors`);
  }

  deleteDoctor(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}/doctors`);
  }

  getDoctorDocumentUrl(doctorId: number): Observable<Blob> {
    const url = `http://localhost:8888/api/admin/doctors/${doctorId}/document`;
    return this.http.get(url, { responseType: 'blob' });
  }

  signIn(credentials: { email: string; password: string }): Observable<AuthResponse> {
    return this.authService.login(`${this.apiUrl}/signin`, credentials);
  }
}
