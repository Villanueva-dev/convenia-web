import { Component, computed, inject, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuthService } from '../../core/services/auth';
import { ThemeService } from '../../core/services/theme';

/** Human-friendly labels for the role badge in the sidenav. */
const ROLE_DISPLAY: Record<string, string> = {
  ADMIN:            'Administrador',
  SECRETARY:        'Secretaría',
  COORDINATOR:      'Coordinación',
  ACADEMIC_ADVISOR: 'Asesor académico',
  COMPANY_TUTOR:    'Tutor de empresa',
  STUDENT:          'Estudiante',
};

@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterOutlet, RouterLink, RouterLinkActive,
    MatToolbarModule, MatSidenavModule, MatListModule,
    MatIconModule, MatButtonModule, MatTooltipModule,
  ],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  auth = inject(AuthService);
  theme = inject(ThemeService);

  readonly canManageUsers = computed(() =>
    ['COORDINATOR', 'ADMIN'].includes(this.auth.role() ?? ''),
  );

  readonly canManageCompanies = computed(() =>
    ['COORDINATOR', 'ADMIN'].includes(this.auth.role() ?? ''),
  );

  /** First letter of the user's email, uppercased — for the avatar circle. */
  readonly userInitial = computed(() => {
    const email = this.auth.user()?.email ?? '';
    return email.charAt(0).toUpperCase() || '?';
  });

  /** Local-part of the email (before `@`) — shown as the display name. */
  readonly userLabel = computed(() => {
    const email = this.auth.user()?.email ?? '';
    const at = email.indexOf('@');
    return at > 0 ? email.slice(0, at) : email;
  });

  readonly roleLabel = computed(() => {
    const role = this.auth.role();
    return role ? (ROLE_DISPLAY[role] ?? role) : '';
  });
}
