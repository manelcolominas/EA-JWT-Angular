import {
    HttpInterceptorFn,
    HttpRequest,
    HttpHandlerFn,
    HttpErrorResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

let isRefreshing = false;

export const authInterceptor: HttpInterceptorFn = (
    req: HttpRequest<unknown>,
    next: HttpHandlerFn
) => {
    const authService = inject(AuthService);

    // Skip attaching token to auth endpoints (login, signup, refresh, logout)
    const isAuthEndpoint =
        req.url.includes('/auth/login') ||
        req.url.includes('/auth/signup') ||
        req.url.includes('/auth/refresh') ||
        req.url.includes('/auth/logout');

    const token = authService.accessToken();

    const authReq =
        token && !isAuthEndpoint
            ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
            : req;

    return next(authReq).pipe(
        catchError((error: HttpErrorResponse) => {
            // Only attempt refresh on 401 for non-auth endpoints
            if (error.status === 401 && !isAuthEndpoint && !isRefreshing) {
                isRefreshing = true;

                return authService.refreshToken().pipe(
                    switchMap((res) => {
                        isRefreshing = false;
                        // Retry the original request with the new token
                        const retried = req.clone({
                            setHeaders: { Authorization: `Bearer ${res.accessToken}` },
                        });
                        return next(retried);
                    }),
                    catchError((refreshError) => {
                        isRefreshing = false;
                        // refreshToken() already calls clearSession() + redirects to /login
                        return throwError(() => refreshError);
                    })
                );
            }

            return throwError(() => error);
        })
    );
};
