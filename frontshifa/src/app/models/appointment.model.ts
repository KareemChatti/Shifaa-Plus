export interface Appointment {
    _id?: string;
    doctorId: number;
    patientId: number;
    description: string;
    isReturningPatient: boolean;
    date: string; // YYYY-MM-DD
    time: string; // HH:MM
    status: 'booked' | 'cancelled' | 'rescheduled' | 'passed' | 'unattended' ;
    createdAt?: string;
    updatedAt?: string;
}
