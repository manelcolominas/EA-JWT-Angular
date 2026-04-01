import { Component, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../services/auth.service';
import { environment } from '../../environments/environment';

interface Organization {
    _id: string;
    name: string;
}

@Component({
    selector: 'app-signup',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterLink],
    templateUrl: './signup.html',
    styleUrl: './signup.css',
})
export class SignupComponent implements OnInit {
    name = '';
    email = '';
    password = '';
    organizationId = '';

    organizations = signal<Organization[]>([]);
    loading = signal(false);
    errorMessage = signal<string | null>(null);

    constructor(
        private authService: AuthService,
        private http: HttpClient,
        private router: Router
    ) {}

    ngOnInit(): void {
        // Load available organizations for the dropdown
        this.http
            .get<Organization[]>(`${environment.apiUrl}/organizations`)
            .subscribe({
                next: (orgs) => this.organizations.set(orgs),
                error: () => this.errorMessage.set('Could not load organizations.'),
            });
    }

    onSubmit(): void {
        if (!this.name || !this.email || !this.password || !this.organizationId) return;

        this.loading.set(true);
        this.errorMessage.set(null);

        this.authService
            .signup({
                name: this.name,
                email: this.email,
                password: this.password,
                organization: this.organizationId,
            })
            .subscribe({
                next: () => {
                    this.loading.set(false);
                    this.router.navigate(['/organizations']);
                },
                error: (err) => {
                    this.loading.set(false);
                    const msg =
                        err?.error?.message || 'Signup failed. Please try again.';
                    this.errorMessage.set(msg);
                },
            });
    }
}
