import { Injectable } from '@angular/core';

import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { catchError, Observable, throwError } from 'rxjs';
import { AvailableDay, Doctor, Schedule } from '../models/doctor.model';
import { Rating } from '../models/rating.model';
import { AuthService, AuthResponse } from './auth.service';
import { Appointment } from '../models/appointment.model';

@Injectable({
  providedIn: 'root',
})
export class DoctorService {
  private apiUrl = 'http://localhost:8888/api/doctors';
  private ratingUrl = 'http://localhost:8888/api/ratings';
  private scheduleUrl = 'http://localhost:8888/api/schedule'; 
  private appointmentsUrl = 'http://localhost:8888/api/appointments';

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

 
  getDoctorById(id: number): Observable<Doctor> {
    return this.http.get<Doctor>(`${this.apiUrl}/${id}`);
  }

  getAllDoctors(): Observable<Doctor[]> {
    return this.http.get<Doctor[]>(this.apiUrl);
  }
  createDoctor(doctor: Doctor): Observable<Doctor> {
    return this.http.post<Doctor>(this.apiUrl, doctor);
  }
 searchDoctors(searchTerm: string): Observable<any[]> {
        const params = new HttpParams()
            .set('name', searchTerm)
            .set('specialty', searchTerm)
            .set('state', searchTerm);

        return this.http.get<any[]>(`${this.apiUrl}/search`, { params });
    }
  createDoctorWithFiles(
    doctorData: Doctor,
    documentPdf: File
  ): Observable<Doctor> {
    const formData = new FormData();
    
    formData.append('doctorData', JSON.stringify(doctorData));
    if (documentPdf) {
      formData.append('documentPdf', documentPdf);
    }
    return this.http.post<Doctor>(`${this.apiUrl}/with-files`, formData);
  }
updateDoctor(id: number, updatedDoctor: Doctor): Observable<Doctor> {
  return this.http.put<Doctor>(`${this.apiUrl}/${id}`, updatedDoctor).pipe(
    catchError((error) => {
      console.error('Detailed error:', error.error);
      return throwError(() => new Error('Update failed. Check console for details'));
    })
  );
}

  uploadProfileImage(id: number, file: File): Observable<Doctor> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.put<Doctor>(`${this.apiUrl}/${id}/profile-image`, formData);
  }
  uploadDocumentPdf(id: number, file: File): Observable<Doctor> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.put<Doctor>(`${this.apiUrl}/${id}/document`, formData);
  }

  getProfileImageUrl(id: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${id}/profile-image`, { responseType: 'blob' });
  }
  downloadDocumentPdf(id: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${id}/document`, { responseType: 'blob' });
  }

  deleteDoctor(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
  getDoctorsByState(state: string): Observable<any[]> {
        return this.http.get<any[]>(`${this.apiUrl}/by-state?state=${state}`);
  }
  getDoctorRatings(doctorId: number): Observable<any> {
    return this.http.get<any>(`${this.ratingUrl}/${doctorId}`);
  }
  getDoctorSchedule(doctorId: number): Observable<Schedule> {
    return this.http.get<Schedule>(`${this.scheduleUrl}/${doctorId}`);
  }

  
  getAllSchedules(): Observable<Schedule[]> {
    return this.http.get<Schedule[]>(this.scheduleUrl);
  }
 
  addDoctorSchedule(doctorId: number, availableDays: AvailableDay[], duration: number): Observable<Schedule> {
    return this.http.post<Schedule>(`${this.scheduleUrl}/${doctorId}`, { availableDays, duration });
  }

  updateDoctorSchedule(doctorId: number, availableDays: AvailableDay[], duration: number): Observable<Schedule> {
    return this.http.put<Schedule>(`${this.scheduleUrl}/${doctorId}`, { availableDays , duration});
  }

  deleteDoctorSchedule(doctorId: number): Observable<void> {
    return this.http.delete<void>(`${this.scheduleUrl}/${doctorId}`);
  }

  signup(data: { email: string; password: string }): Observable<AuthResponse> {
    return this.authService.signup(`${this.apiUrl}/signup`, data);
  }

  signIn(credentials: { email: string; password: string }): Observable<AuthResponse> {
    return this.authService.login(`${this.apiUrl}/signin`, credentials);
  }

  resetPassword(doctorId: number, currentPassword: string, newPassword: string, confirmPassword: string): Observable<any> {
  const payload = {
    currentPassword,
    newPassword,
    confirmPassword
  };

  return this.http.put(
    `${this.apiUrl}/${doctorId}/resetPassword`, 
    payload, 
    {
      responseType: 'text' as 'json', 
      headers: new HttpHeaders({
        'Content-Type': 'application/json'
      }),
      withCredentials: true
    }
  ).pipe(
    catchError(error => {
      console.error('API Error:', error);
      return throwError(() => error);
    })
  );
}
  
  getAllAppointments(): Observable<Appointment[]> {
    return this.http.get<Appointment[]>(this.appointmentsUrl);
  }
}


