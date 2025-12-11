import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { catchError, Observable, throwError } from 'rxjs';
import { AuthService, AuthResponse } from './auth.service';
import { Patient } from '../models/patient.model';

@Injectable({
    providedIn: 'root'
})
export class PatientService {
    private apiUrl = 'http://localhost:8888/api/patients';

    constructor(
        private http: HttpClient,
        private authService: AuthService
    ) {}

    addPatient(patient: Patient): Observable<Patient> {
        return this.http.post<Patient>(this.apiUrl, patient);
    }

    uploadProfileImage(patientId: number, file: File): Observable<any> {
        const formData = new FormData();
        formData.append('file', file);
        return this.http.post(`${this.apiUrl}/${patientId}/uploadProfileImage`, formData);
    }

    getPatientById(id: number): Observable<Patient> {
        return this.http.get<Patient>(`${this.apiUrl}/${id}`);
    }

    updatePatient(patient: Patient): Observable<Patient> {
        return this.http.put<Patient>(`${this.apiUrl}/${patient.id}`, patient);
    }

    updateProfileImage(patientId: number, formData: FormData) {
        return this.http.put<{ message: string }>(
            `${this.apiUrl}/${patientId}/updateProfileImage`,
            formData
        );
    }  

    signup(data: { email: string; password: string }): Observable<AuthResponse> {
        return this.authService.signup(`${this.apiUrl}/signup`, data);
    }

    signIn(credentials: { email: string; password: string }): Observable<AuthResponse> {
        return this.authService.login(`${this.apiUrl}/signin`, credentials);
    }

    resetPassword(patientId: number, currentPassword: string, newPassword: string, confirmPassword: string): Observable<any> {
      const payload = {
        currentPassword,
        newPassword,
        confirmPassword
      };
    
      return this.http.put(
        `${this.apiUrl}/${patientId}/resetPassword`, 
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
}