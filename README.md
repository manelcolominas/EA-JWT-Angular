# AI

Claude AI

.admin-page {
    padding: 1rem 0;
}

.admin-header {
    margin-bottom: 2rem;
}

.admin-title {
    font-size: 1.5rem;
    font-weight: 700;
    margin: 0 0 0.25rem;
}

.admin-subtitle {
    font-size: 0.875rem;
    color: #666;
    margin: 0;
}

.section-title {
    font-size: 1rem;
    font-weight: 600;
    margin: 0 0 1rem;
}

/* ─── Alerts ─── */

.alert {
    padding: 0.65rem 1rem;
    border-radius: 8px;
    font-size: 0.875rem;
    margin-bottom: 1.25rem;
}

.alert-success {
    background: #f0fdf4;
    border: 1px solid #bbf7d0;
    color: #166534;
}

.alert-error {
    background: #fef2f2;
    border: 1px solid #fecaca;
    color: #991b1b;
}

/* ─── Table ─── */

.admin-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.875rem;
}

.admin-table th {
    text-align: left;
    padding: 0.5rem 0.75rem;
    border-bottom: 2px solid #e5e7eb;
    font-weight: 600;
    color: #374151;
    font-size: 0.8rem;
    text-transform: uppercase;
    letter-spacing: 0.03em;
}

.admin-table td {
    padding: 0.65rem 0.75rem;
    border-bottom: 1px solid #f3f4f6;
    vertical-align: middle;
}

.admin-table tr:last-child td {
    border-bottom: none;
}

.muted {
    color: #6b7280;
}

/* ─── Role badge ─── */

.role-badge {
    display: inline-block;
    padding: 2px 8px;
    border-radius: 99px;
    font-size: 0.75rem;
    font-weight: 600;
    background: #f3f4f6;
    color: #374151;
}

.role-badge.admin {
    background: #ede9fe;
    color: #6d28d9;
}

/* ─── Delete button ─── */

.btn-delete {
    padding: 4px 12px;
    border-radius: 6px;
    border: 1px solid #fecaca;
    background: white;
    color: #dc2626;
    font-size: 0.8rem;
    cursor: pointer;
    transition: background 0.15s;
}

.btn-delete:hover:not(:disabled) {
    background: #fef2f2;
}

.btn-delete:disabled {
    opacity: 0.4;
    cursor: not-allowed;
}

.loading-text,
.empty-text {
    color: #9ca3af;
    font-size: 0.875rem;
}


<div class="admin-page">
    <div class="admin-header">
        <h1 class="admin-title">Admin Panel</h1>
        <p class="admin-subtitle">Logged in as <strong>{{ authService.currentUser()?.name }}</strong> · role: <span class="role-badge">{{ authService.currentUser()?.role }}</span></p>
    </div>

    @if (successMessage()) {
        <div class="alert alert-success">✓ {{ successMessage() }}</div>
    }
    @if (errorMessage()) {
        <div class="alert alert-error">✗ {{ errorMessage() }}</div>
    }

    <section class="admin-section">
        <h2 class="section-title">All Users</h2>

        @if (loading()) {
            <p class="loading-text">Loading users…</p>
        } @else if (users().length === 0) {
            <p class="empty-text">No users found.</p>
        } @else {
            <table class="admin-table">
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Organization</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    @for (user of users(); track user._id) {
                        <tr>
                            <td>{{ user.name }}</td>
                            <td class="muted">{{ user.email }}</td>
                            <td>
                                <span class="role-badge" [class.admin]="user.role === 'admin'">
                                    {{ user.role }}
                                </span>
                            </td>
                            <td class="muted">{{ orgName(user.organization) }}</td>
                            <td>
                                <button
                                    class="btn-delete"
                                    (click)="deleteUser(user._id, user.name)"
                                    [disabled]="user._id === authService.currentUser()?._id"
                                    [title]="user._id === authService.currentUser()?._id ? 'Cannot delete yourself' : 'Delete user'"
                                >
                                    Delete
                                </button>
                            </td>
                        </tr>
                    }
                </tbody>
            </table>
        }
    </section>
</div>

import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = () => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (authService.isAuthenticated()) return true;

    router.navigate(['/login']);
    return false;
};

export const guestGuard: CanActivateFn = () => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.isAuthenticated()) return true;

    router.navigate(['/organizations']);
    return false;
};

export const adminGuard: CanActivateFn = () => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.isAuthenticated()) {
        router.navigate(['/login']);
        return false;
    }

    if (authService.currentUser()?.role === 'admin') return true;

    // Authenticated but not admin — send back to organizations
    router.navigate(['/organizations']);
    return false;
};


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


# MiniSpa

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 21.2.0.

## Structure

```
src/
├── environments/
│   └── environment.ts
├── index.html
├── main.server.ts
├── main.ts
├── server.ts
└── app/
    ├── app.ts
    ├── app.spec.ts
    ├── app.config.ts
    ├── app.config.server.ts
    ├── app.html
    ├── app.css
    ├── app.routes.ts
    ├── app.routes.server.ts
    │
    ├── models/
    │   ├── organization.model.ts
    │   └── user.model.ts
    │
    ├── services/
    │   ├── organization.service.ts
    |   ├── user.service.ts
    |   ├── user.spec.ts
    |   └── organization.spec.ts
    │
    ├── organization-list/
    │   ├── organization-list.css
    │   ├── organization-list.html
    │   ├── organization-list.spec.ts
    │   └── organization-list.ts
    │
    ├── organization-user-manager/
    │   ├── organization-user-manager.css
    │   ├── organization-user-manager.html
    │   └── organization-user-manager.ts
    │
    ├── user-list/
    │   ├── user-list.html
    │   ├── user-list.ts
    │   └── user-list.css
    │
    └── confirm-dialog/
        ├── confirm-dialog.css
        ├── confirm-dialog.html
        ├── confirm-dialog.ts
        └── confirm-dialog.spec.ts
```

---

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

To generate a new interface (models), run:

```bash
ng generate interface interface-name
```

To generate a new service, run:

```bash
ng generate service service-name
```

To generate a new pipe, run:

```bash
ng generate pipe pipe-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
