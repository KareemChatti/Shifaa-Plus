import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AvailableSlot } from '../models/doctor.model';
import { Appointment } from '../models/appointment.model';

@Injectable({
    providedIn: 'root'
})
export class AppointmentService {

    private baseUrl = 'http://localhost:8888/api/appointments';

    constructor(private http: HttpClient) { }

    bookAppointment(data: any): Observable<any> {
        return this.http.post(`${this.baseUrl}/book`, data);
    }

    rescheduleAppointment(patientId: number, doctorId: number, data: any): Observable<any> {
        return this.http.put(`${this.baseUrl}/patient/${patientId}/doctor/${doctorId}`, data);
    }

    cancelAppointment(patientId: number, doctorId: number): Observable<any> {
        return this.http.delete(`${this.baseUrl}/patient/${patientId}/doctor/${doctorId}`);
    }

    getDoctorAppointments(doctorId: number): Observable<any> {
        return this.http.get(`${this.baseUrl}/doctor/${doctorId}`);
    }

    getAllAppointments(): Observable<Appointment[]> {
        return this.http.get<Appointment[]>(`${this.baseUrl}`);
    }

    getPatientAppointments(patientId: number): Observable<any> {
        return this.http.get(`${this.baseUrl}/patient/${patientId}`);
    }

    getAvailableSlots(doctorId: number): Observable<AvailableSlot[]> {
        return this.http.get<AvailableSlot[]>(`${this.baseUrl}/available/${doctorId}`);
    }
    MarkAsUnattended(appointmentId: number): Observable<any> {
        return this.http.put(`${this.baseUrl}/mark-unattended/${appointmentId}`, {});
    }
}