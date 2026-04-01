import { Injectable, signal, computed, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import {
    LoginRequest,
    SignupRequest,
    LoginResponse,
    SignupResponse,
    RefreshResponse,
    AuthUser,
} from '../models/auth.model';

@Injectable({
    providedIn: 'root',
})
export class AuthService {
    private readonly apiUrl = environment.apiUrl;
    private readonly TOKEN_KEY = 'access_token';
    private readonly USER_KEY = 'auth_user';

    private platformId = inject(PLATFORM_ID);
    private isBrowser = isPlatformBrowser(this.platformId);

    private _accessToken = signal<string | null>(this.loadToken());
    private _currentUser = signal<AuthUser | null>(this.loadUser());

    readonly isAuthenticated = computed(() => !!this._accessToken());
    readonly currentUser = computed(() => this._currentUser());
    readonly accessToken = computed(() => this._accessToken());

    constructor(private http: HttpClient, private router: Router) {}

    // ─── Auth Actions ───────────────────────────────────────────────────────────

    login(credentials: LoginRequest): Observable<LoginResponse> {
        return this.http
            .post<LoginResponse>(`${this.apiUrl}/auth/login`, credentials, {
                withCredentials: true,
            })
            .pipe(
                tap((res) => this.setSession(res.accessToken, res.usuario)),
                catchError(this.handleError)
            );
    }

    signup(data: SignupRequest): Observable<SignupResponse> {
        return this.http
            .post<SignupResponse>(`${this.apiUrl}/auth/signup`, data, {
                withCredentials: true,
            })
            .pipe(
                tap((res) => this.setSession(res.accessToken, res.user)),
                catchError(this.handleError)
            );
    }

    logout(): void {
        this.http
            .post(`${this.apiUrl}/auth/logout`, {}, { withCredentials: true })
            .subscribe({
                complete: () => this.clearSession(),
                error: () => this.clearSession(),
            });
    }

    refreshToken(): Observable<RefreshResponse> {
        return this.http
            .post<RefreshResponse>(`${this.apiUrl}/auth/refresh`, {}, { withCredentials: true })
            .pipe(
                tap((res) => {
                    this._accessToken.set(res.accessToken);
                    if (this.isBrowser) {
                        localStorage.setItem(this.TOKEN_KEY, res.accessToken);
                    }
                }),
                catchError((err) => {
                    this.clearSession();
                    return throwError(() => err);
                })
            );
    }

    // ─── Session Helpers ────────────────────────────────────────────────────────

    private setSession(token: string, user: AuthUser): void {
        if (this.isBrowser) {
            localStorage.setItem(this.TOKEN_KEY, token);
            localStorage.setItem(this.USER_KEY, JSON.stringify(user));
        }
        this._accessToken.set(token);
        this._currentUser.set(user);
    }

    private clearSession(): void {
        if (this.isBrowser) {
            localStorage.removeItem(this.TOKEN_KEY);
            localStorage.removeItem(this.USER_KEY);
        }
        this._accessToken.set(null);
        this._currentUser.set(null);
        this.router.navigate(['/login']);
    }

    private loadToken(): string | null {
        if (!isPlatformBrowser(this.platformId ?? 'server')) return null;
        return localStorage.getItem(this.TOKEN_KEY);
    }

    private loadUser(): AuthUser | null {
        if (!isPlatformBrowser(this.platformId ?? 'server')) return null;
        const stored = localStorage.getItem(this.USER_KEY);
        return stored ? JSON.parse(stored) : null;
    }

    private handleError(error: any): Observable<never> {
        return throwError(() => error);
    }
}
