import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { MedicalHistory } from '../models/medicalHistory.model';

@Injectable({
    providedIn: 'root'
})
export class MedicalHistoryService {

    private apiUrl = 'http://localhost:8888/api/medical-history'; 

    constructor(private http: HttpClient) { }

    addMedicalHistory(data: any): Observable<any> {
        return this.http.post(`${this.apiUrl}/note`, data);
    }

    getMedicalHistoryForPatient(appointmentId: string, patientId: number): Observable<any> {
        return this.http.get(`${this.apiUrl}/patient/${appointmentId}/${patientId}`);
    }

    getAllMedicalHistoriesForPatient(patientId: number): Observable<any> {
        return this.http.get(`${this.apiUrl}/all/patient/${patientId}`);
    }

    getMedicalHistoryForDoctor(doctorId: number): Observable<any> {
        return this.http.get(`${this.apiUrl}/doctor/${doctorId}`);
    }

   // getPassedAppointmentsBetweenDoctorAndPatient(doctorId: number, patientId: number): Observable<any> {
      //  return this.http.get(`${this.apiUrl}/appointments/passed/${doctorId}/${patientId}`);}

    getPassedAppointmentsWithoutNote(doctorId: number): Observable<any> {
        return this.http.get(`${this.apiUrl}/appointments/passed-without-note/${doctorId}`);
    }
}
