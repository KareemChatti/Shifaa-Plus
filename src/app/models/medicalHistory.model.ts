export interface MedicalHistory {
    _id?: string;
    appointmentId: string;
    patientId: number;
    doctorId: number;
    note: string;
    date: string; 
    time: string; 
    createdAt?: string;
    updatedAt?: string;
}
