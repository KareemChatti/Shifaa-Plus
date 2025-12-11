import { HttpInterceptorFn, HttpRequest, HttpHandlerFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (
  request: HttpRequest<unknown>,
  next: HttpHandlerFn
) => {
  const authService = inject(AuthService);
  const router = inject(Router);


  const publicEndpoints = [
    '/api/patients/signin',
    '/api/patients/signup',
    '/api/doctors/signin',
    '/api/doctors/signup',
    '/api/doctors',
    '/api/doctors/search',
    '/api/doctors/by-state',
  /^\/api\/doctors\/\d+\/profile-image$/,
  /^\/api\/patients\/\d+\/profileImage$/,
  /^\/api\/ratings\/\d+$/ 
  ];

  if (
  publicEndpoints.some(publicUrl =>
    typeof publicUrl === 'string'
      ? request.url.endsWith(publicUrl)
      : publicUrl.test(new URL(request.url, window.location.origin).pathname)
  )
) {
  return next(request);
}


  const token = authService.getToken();

  if (token) {
    console.log('Making request to:', request.url);
    console.log('Token payload:', authService.getTokenPayload());
    request = request.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      console.error('HTTP Error:', error.status, error.statusText);
      console.error('Request URL:', request.url);

      if (error.status === 401) {
        console.log('Token invalid/expired, logging out');
        authService.logout();
        router.navigate(['/']);
      } else if (error.status === 403) {
        console.log('Access forbidden - role/permission issue');
        const payload = authService.getTokenPayload();
        console.log('Current user role:', payload?.role);
        if (payload?.role === 'DOCTOR') {
          router.navigate(['/doctor-dashboard']);
        } else if (payload?.role === 'PATIENT') {
          router.navigate(['/patient-dashboard']);
        } else if (payload?.role === 'ADMIN') {
          router.navigate(['/admin-dashboard']);
        } else {
          router.navigate(['/']);
        }
      }
      return throwError(() => error);
    })
  );
};
