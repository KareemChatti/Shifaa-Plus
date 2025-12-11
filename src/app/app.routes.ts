import { Routes } from '@angular/router';
import { provideRouter } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { roleGuard } from './guards/role.guard';

import { LandingPageComponent } from './components/landing-page/landing-page.component';
import { PatientFormComponent } from './components/patient-form/patient-form.component';
import { PatientDashboardComponent } from './components/patient-dashboard/patient-dashboard.component';
import { PatientProfileComponent } from './components/patient-profile/patient-profile.component';
import { SignUpDoctorComponent } from './components/sign-up-doctor/sign-up-doctor.component';
import { DoctorFormComponent } from './components/doctor-form/doctor-form.component';
import { DoctorDashboardComponent } from './components/doctor-dashboard/doctor-dashboard.component';
import { DoctorProfileComponent } from './components/doctor-profile/doctor-profile.component';
import { PatientsDoctorProfileComponent } from './components/patients-doctor-profile/patients-doctor-profile.component';
import { AdminDashboardComponent } from './components/admin-dashboard/admin-dashboard.component';
import { AdminAllUsersComponent } from './components/admin-all-users/admin-all-users.component';
import { AdminDocRequestComponent } from './components/admin-doc-request/admin-doc-request.component';
import { WaitApprovalComponentComponent } from './components/wait-approval-component/wait-approval-component.component';
import { RejectedComponentComponent } from './components/rejected-component/rejected-component.component';
import { DoctorFirstSignUpComponent } from './components/doctor-first-sign-up/doctor-first-sign-up.component';
import { DoctorFirstSignInComponent } from './components/doctor-first-sign-in/doctor-first-sign-in.component';
import { AppointmentCalendarComponent } from './components/appointment-calendar/appointment-calendar.component';
import { DoctorsPatientProfileComponent } from './components/doctors-patient-profile/doctors-patient-profile.component';
import { PatientSignupComponent } from './components/patient-signup/patient-signup.component';
import { PatientSigninComponent } from './components/patient-signin/patient-signin.component';
import { AdminSigninComponent } from './components/admin-signin/admin-signin.component';

export const routes: Routes = [
    // Public routes
    { path: '', component: LandingPageComponent },
    { path: 'patient-signup', component: PatientSignupComponent },
    { path: 'patient-signin', component: PatientSigninComponent },
    { path: 'doctor-first-sign-up', component: DoctorFirstSignUpComponent },
    { path: 'doctor-first-sign-in', component: DoctorFirstSignInComponent },
    { path: 'admin-signin', component: AdminSigninComponent },
    { path: 'wait-approval', component: WaitApprovalComponentComponent },
    { path: 'rejected', component: RejectedComponentComponent },

    // Patient routes
    { 
        path: 'patient-form/:id', 
        component: PatientFormComponent,
        canActivate: [authGuard, () => roleGuard(['PATIENT'])]
    },
    { 
        path: 'patient-dashboard/:id', 
        component: PatientDashboardComponent,
        canActivate: [authGuard, () => roleGuard(['PATIENT'])]
    },
    { 
        path: 'patient-profile/:id', 
        component: PatientProfileComponent,
        canActivate: [authGuard, () => roleGuard(['PATIENT'])]
    },
    { 
        path: 'patient-profile/:id/edit', 
        component: PatientDashboardComponent,
        canActivate: [authGuard, () => roleGuard(['PATIENT'])]
    },
    { 
        path: 'patient-dashboard/:patientId/doctor/:doctorId', 
        component: PatientsDoctorProfileComponent,
        canActivate: [authGuard, () => roleGuard(['PATIENT'])]
    },

        // Doctor routes
    { 
        path: 'sign-up-doctor/:id', 
        component: SignUpDoctorComponent,
        canActivate: [authGuard, () => roleGuard(['DOCTOR'])]
    },
    { 
        path: 'second-form-route/:id', 
        component: DoctorFormComponent,
        canActivate: [authGuard, () => roleGuard(['DOCTOR'])]
    },
    { 
        path: 'doctor-dashboard/:id',
        component: DoctorDashboardComponent,
        canActivate: [authGuard, () => roleGuard(['DOCTOR'])]
    },
    { 
        path: 'doctor-profile/:id',
        component: DoctorProfileComponent,
        canActivate: [authGuard, () => roleGuard(['DOCTOR'])]
    },
    { 
        path: 'doctor-dashboard/:doctorId/patient/:patientId', 
        component: DoctorsPatientProfileComponent,
        canActivate: [authGuard, () => roleGuard(['DOCTOR'])]
    },
    { 
        path: 'doctor/:doctorId', 
        component: PatientsDoctorProfileComponent,
        canActivate: [authGuard]
    },
    { 
        path: 'doctor-calendar/:id', 
        component: AppointmentCalendarComponent,
        canActivate: [authGuard, () => roleGuard(['DOCTOR'])]
    },

    // Admin routes
    { 
        path: 'admin-dashboard', 
        component: AdminDashboardComponent,
        canActivate: [authGuard, () => roleGuard(['ADMIN'])]
    },
    { 
        path: 'admin-dashboard/users', 
        component: AdminAllUsersComponent,
        canActivate: [authGuard, () => roleGuard(['ADMIN'])]
    },
    { 
        path: 'admin-dashboard/doctorRequests', 
        component: AdminDocRequestComponent,
        canActivate: [authGuard, () => roleGuard(['ADMIN'])]
    },

    { path: '**', redirectTo: '' }
];

export const appRouter = provideRouter(routes);
