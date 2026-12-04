import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { PageHeaderCompactComponent } from '../../shared/page-header-compact/page-header-compact';
import { PageBgComponent } from '../../shared/page-bg/page-bg';
import { AuthService, LoginResponse } from '../../core/services/auth.service';
import { AuthStateService } from '../../core/services/auth-state.service';

@Component({
  standalone: true,
  imports: [RouterLink, PageHeaderCompactComponent, PageBgComponent, ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private readonly authService = inject(AuthService);
  private readonly authStateService = inject(AuthStateService);
  private readonly router = inject(Router);

  readonly form = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  readonly loading = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  onSubmit(): void {
    this.errorMessage.set('');
    this.successMessage.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    const { email, password } = this.form.getRawValue();

    this.authService
      .login({ email: email.trim().toLowerCase(), password })
      .subscribe({
        next: (response: LoginResponse) => {
          this.loading.set(false);
          this.authStateService.setSession(response.user, response.accessToken);
          this.successMessage.set('¡Login exitoso! Redirigiendo...');

          setTimeout(() => {
            if (response.user.role === 'ENTRENADOR') {
              this.router.navigate(['/menu-entrenador']);
            } else {
              this.router.navigate(['/menu-cliente']);
            }
          }, 500);
        },
        error: (err) => {
          this.loading.set(false);
          // El interceptor (auth.interceptor.ts) ya maneja 401/403 globalmente.
          // Aqui mostramos el mensaje que devuelve el backend directamente.
          this.errorMessage.set(
            err?.error?.message ?? err?.message ?? 'No se pudo iniciar sesion. Intenta nuevamente.',
          );
        },
      });
  }
}

