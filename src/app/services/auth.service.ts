import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';

export interface AuthResponse {
  token?: string;
  user: any; 
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly TOKEN_KEY = 'auth_token';
  private readonly TOKEN_EXPIRY_KEY = 'token_expiry';
  
  private isAuthenticatedSubject = new BehaviorSubject<boolean>(this.hasValidToken());
  public isAuthenticated$ = this.isAuthenticatedSubject.asObservable();

  constructor(
    private http: HttpClient,
    private router: Router
  ) {}

  public setAuthData(response: AuthResponse): void {
    const expiryTime = new Date().getTime() + (10 * 60 * 60 * 1000); 

    if (response.token) {
      localStorage.setItem(this.TOKEN_KEY, response.token);
      localStorage.setItem(this.TOKEN_EXPIRY_KEY, expiryTime.toString());
      this.isAuthenticatedSubject.next(true);
      try {
        const payload = JSON.parse(atob(response.token.split('.')[1]));
        console.log('Token payload:', payload);
      } catch (e) {
        console.error('Error decoding token:', e);
      }
    } else {
      this.clearAuth();
    }
  }

  public logout(): void {
    this.clearAuth();
    this.router.navigate(['/']);
  }

  private clearAuth(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.TOKEN_EXPIRY_KEY);
    this.isAuthenticatedSubject.next(false);
  }
  public getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  public getTokenPayload(): any {
    const token = this.getToken();
    if (!token) return null;
    
    try {
      return JSON.parse(atob(token.split('.')[1]));
    } catch (e) {
      console.error('Error decoding token:', e);
      return null;
    }
  }
  private hasValidToken(): boolean {
    const token = this.getToken();
    const expiryTime = localStorage.getItem(this.TOKEN_EXPIRY_KEY);
    
    if (!token || !expiryTime) {
      return false;
    }

    return new Date().getTime() < parseInt(expiryTime);
  }

  public isAuthenticated(): boolean {
    return this.hasValidToken();
  }


  public login(endpoint: string, credentials: { email: string; password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(endpoint, credentials).pipe(
      tap(response => this.setAuthData(response))
    );
  }
  public signup(endpoint: string, data: { email: string; password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(endpoint, data).pipe(
      tap(response => this.setAuthData(response))
    );
  }
} 