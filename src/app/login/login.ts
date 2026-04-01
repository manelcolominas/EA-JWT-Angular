import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
    selector: 'app-login',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterLink],
    templateUrl: './login.html',
    styleUrl: './login.css',
})
export class LoginComponent {
    email = '';
    password = '';

    loading = signal(false);
    errorMessage = signal<string | null>(null);

    constructor(private authService: AuthService, private router: Router) {}

    onSubmit(): void {
        if (!this.email || !this.password) return;

        this.loading.set(true);
        this.errorMessage.set(null);

        this.authService.login({ email: this.email, password: this.password }).subscribe({
            next: () => {
                this.loading.set(false);
                this.router.navigate(['/organizations']);
            },
            error: (err) => {
                this.loading.set(false);
                const msg =
                    err?.error?.message ||
                    (err?.status === 401 ? 'Invalid email or password.' : 'Login failed. Try again.');
                this.errorMessage.set(msg);
            },
        });
    }
}
