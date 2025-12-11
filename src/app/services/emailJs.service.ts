import { Injectable } from '@angular/core';
import emailjs from 'emailjs-com';
import { Doctor } from '../models/doctor.model'; // Import Doctor model

@Injectable({
    providedIn: 'root'
})
export class EmailService {
    private serviceId = 'service_2';
    private userId = 'Zzw0pGRrsVLvLxAdJ';

    constructor() { }

    sendEmail(templateId: string, templateParams: any) {
        emailjs.send(this.serviceId, templateId, templateParams, this.userId)
            .then((response) => {
                console.log('Email sent successfully:', response);
            }, (error) => {
                console.error('Email sending failed:', error);
            });
    }

    sendApprovalEmail(doctor: Doctor) {
        const templateParams = {
            to_email: doctor.email,
            name: `${doctor.firstName} ${doctor.lastName}`,  
            status: 'Approved',
            from_name: 'shifaa+', 
            from_email: 'shifaa+@gmail.com', 
        };
        console.log('Sending email with the following parameters:', templateParams); 

        this.sendEmail('template_9bgmc34', templateParams); 
    }

    sendRejectionEmail(doctor: Doctor) {
        const templateParams = {
            to_email: doctor.email,
            name: `${doctor.firstName} ${doctor.lastName}`,  
            status: 'Rejected',
            from_name: 'shifaa+', 
            from_email: 'shifaa+@gmail.com', 
        };
        this.sendEmail('template_zw95g0i', templateParams);
    }
}
