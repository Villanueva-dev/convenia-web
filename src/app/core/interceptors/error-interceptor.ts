import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, throwError } from 'rxjs';

import { AuthService } from '../services/auth';
import { extractErrorMessage } from '../utils/error';

/**
 * Global HTTP error handler.
 *
 * <p><b>Division of responsibilities:</b></p>
 * <ul>
 *   <li><b>This interceptor</b> handles <i>structural</i> errors that are the
 *       same everywhere: network down, session expired, role denied, server
 *       crashed. Shows a snackbar with a clear actionable message.</li>
 *   <li><b>Each component</b> keeps handling <i>domain</i> errors (400
 *       validation, 404 resource missing in context, 409 state conflict)
 *       because only the screen knows what they mean to the user.</li>
 * </ul>
 *
 * <p>The error is always re-thrown so components can still react (e.g.,
 * clear a saving flag, render inline validation details).</p>
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth     = inject(AuthService);
  const snackBar = inject(MatSnackBar);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      const backendMsg = extractErrorMessage(err, '');

      switch (err.status) {
        case 0:
          // Browser could not reach the server at all — connection dropped,
          // CORS misconfig, or dev proxy down.
          snackBar.open(
            'No se pudo conectar al servidor. Revisa tu conexión y vuelve a intentar.',
            'Cerrar',
            { duration: 5000 },
          );
          break;

        case 401:
          // Token missing/expired. Only react if the user thinks they're
          // logged in; avoids a jarring toast on the login screen itself.
          if (auth.isLoggedIn()) {
            snackBar.open(
              'Tu sesión expiró. Inicia sesión de nuevo.',
              'Cerrar',
              { duration: 5000 },
            );
            auth.logout();   // clears storage + navigates to /login
          }
          break;

        case 403:
          snackBar.open(
            backendMsg || 'No tienes permisos para realizar esta acción.',
            'Cerrar',
            { duration: 5000 },
          );
          break;

        case 502:
          // Our backend maps failures of Documenso / R2 to 502 (see
          // ExternalServiceException). Distinguish from 500 for clearer UX.
          snackBar.open(
            backendMsg || 'Un servicio externo no está disponible. Intenta de nuevo en unos minutos.',
            'Cerrar',
            { duration: 6000 },
          );
          break;

        case 500:
        case 503:
        case 504:
          snackBar.open(
            backendMsg || 'Ocurrió un error interno en el servidor. Si persiste, contacta a soporte.',
            'Cerrar',
            { duration: 6000 },
          );
          break;

        // 400, 404, 409 and any other 4xx intentionally fall through without
        // a toast here — each component surfaces them inline where the user
        // has the right context to act (validation hints, state guards).
      }

      return throwError(() => err);
    }),
  );
};
