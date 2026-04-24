# CHANGELOG — convenia-web

Registro del estado del frontend. Cada sección describe qué existe, qué falta y qué bugs se conocen para que Claude pueda retomar sin re-explorar el código.

---

## [0.1.0] — Estado inicial del proyecto

### Stack

- Angular 21, standalone components, `ChangeDetectionStrategy.OnPush`, signals
- Angular Material 21 (tema azure/blue, light mode)
- TypeScript ~5.9, RxJS ~7.8
- API base: `http://localhost:8080`

---

### Infraestructura core

| Archivo | Qué hace |
|---|---|
| `app.config.ts` | Registra router, `HttpClient` con `authInterceptor` + `errorInterceptor`, animaciones async |
| `app.routes.ts` | Todas las rutas con lazy loading; shell protegido con `canActivate: [authGuard]` |
| `core/guards/auth-guard.ts` | Redirige a `/login` si `auth.isLoggedIn()` es false |
| `core/interceptors/auth-interceptor.ts` | Clona cada request añadiendo `Authorization: Bearer <token>` |
| `core/interceptors/error-interceptor.ts` | 401 → logout; 403 → snackbar "sin permiso"; 500 → snackbar "error servidor" |

---

### Modelos (`core/models/`)

#### `auth.models.ts`
```
LoginRequest      { email, password }
RegisterRequest   { email, password, universityId, fullName?, documentNumber?, phoneNumber?, academicProgramId?, currentSemester? }
AuthResponse      { token, type, email, role, universityId }
AcademicProgram   { id, name }
```

#### `agreement.models.ts`
```
AgreementStatus   = 'DRAFT' | 'ADMIN_REVIEW' | 'COORDINATION_REVIEW' | 'PENDING_SIGNATURE' | 'ACTIVE' | 'COMPLETED' | 'REJECTED'
AGREEMENT_STATUS_LABELS  — mapa AgreementStatus → etiqueta en español
AgreementSummary  { id, studentName, companyName, status, startDate, endDate, createdAt }
Agreement         { id, universityId, studentId, studentName, companyId, companyName,
                    academicAdvisorId, academicAdvisorEmail, companyRepId, companyRepEmail,
                    practiceModality, contractType, startDate, endDate, weeklyHours,
                    monthlyStipend, status, rejectionReason?, documensoDocumentId?,
                    createdAt, updatedAt }
CreateAgreementRequest { studentId, companyId, academicAdvisorId, companyRepId,
                         practiceModality, contractType, startDate, endDate,
                         weeklyHours, monthlyStipend }
StudentSummary    { id, fullName, documentNumber, email, academicProgram, currentSemester }
UserSummary       { id, email, role }
```

#### `company.models.ts`
```
Company              { id, legalName, nit, representativeName, representativeEmail }
CreateCompanyRequest { legalName, nit, representativeName, representativeEmail }
```

---

### Servicios (`core/services/`)

#### `AuthService` — base `http://localhost:8080`
```
user          signal<AuthResponse | null>  (cargado desde localStorage al inicio)
isLoggedIn    computed(() => !!user())
role          computed(() => user()?.role ?? null)
universityId  computed(() => user()?.universityId ?? null)

login(req)                    → POST /auth/login          → guarda token y user en localStorage
register(req, role)           → POST /auth/register/{role}→ guarda token y user en localStorage
getPrograms(universityId)     → GET  /auth/programs/{universityId}
logout()                      → limpia localStorage, navega a /login
getToken()                    → string | null desde localStorage
```
Claves localStorage: `convenia_token`, `convenia_user`.

#### `AgreementService` — base `http://localhost:8080/api/v1`
```
list()                  → GET  /agreements
get(id)                 → GET  /agreements/:id
create(req)             → POST /agreements
submit(id)              → POST /agreements/:id/submit       body: {}
approve(id)             → POST /agreements/:id/approve      body: {}
reject(id, reason)      → POST /agreements/:id/reject       body: { reason }
endorse(id)             → POST /agreements/:id/endorse      body: {}
complete(id)            → POST /agreements/:id/complete     body: {}
downloadDocument(id)    → GET  /agreements/:id/document     responseType: 'blob'
getStudents()           → GET  /students
getUsersByRole(role)    → GET  /users?role={role}
```

#### `CompanyService` — base `http://localhost:8080/api/v1`
```
list()        → GET  /companies
create(req)   → POST /companies
```

#### `ThemeService`
```
isDark   signal<boolean>  (cargado desde localStorage; fallback: prefers-color-scheme)
toggle() → alterna isDark y persiste en localStorage ('convenia_theme')
```
Aplica/quita la clase CSS `dark` en `document.documentElement`.

---

### Features implementadas

#### `layout/shell/` — Shell
- `MatSidenav` con nav links: Convenios (`/agreements`), Empresas (`/companies`)
- Toolbar con badge de rol del usuario autenticado
- Botón logout
- Toggle de tema dark/light (vía `ThemeService`)

#### `features/auth/login/` — Login
- Formulario email + password (Reactive Forms, validaciones `required` + `email`)
- Señales `loading` y `error`
- Navega a `/agreements` al éxito

#### `features/auth/register/` — Register
- Selector de rol: `student`, `advisor`, `company-rep`
- Campos condicionales (solo para estudiante): `fullName`, `documentNumber`, `phoneNumber`, `academicProgramId`, `currentSemester`
- `isStudent = computed(() => role === 'student')`
- Carga programas académicos con `getPrograms(1)` al iniciar
- `universityId` hardcodeado a `1` en el formulario

#### `features/agreements/agreement-list/` — AgreementList
- `MatTable` con columnas: estudiante, empresa, estado, fecha inicio, fecha fin, acciones
- Estado con chip de color; etiquetas desde `AGREEMENT_STATUS_LABELS`
- Link a detalle por id
- Spinner durante carga

#### `features/agreements/agreement-create/` — AgreementCreate
- Dropdowns cargados al inicio: estudiantes (`getStudents()`), empresas (`companySvc.list()`), asesores académicos (`getUsersByRole('ACADEMIC_ADVISOR')`), representantes de empresa (`getUsersByRole('COMPANY_REP')` — **ver bug #1**)
- Campos: `practiceModality` (default `PROFESSIONAL`), `contractType` (default `EMPLOYMENT`), `startDate`, `endDate`, `weeklyHours` (default 30), `monthlyStipend` (default `'2500000'`)
- Al crear, navega a `/agreements/:id`
- Spinner durante envío

#### `features/agreements/agreement-detail/` — AgreementDetail
- Muestra todos los campos del modelo `Agreement`
- Botones de workflow condicionados por **rol + estado** simultáneamente:

| Condición | Botón |
|---|---|
| `status === 'DRAFT' && canSubmit()` | "Enviar a revisión" |
| `status === 'ADMIN_REVIEW' && canApprove()` | "Aprobar" + "Rechazar" + campo motivo |
| `status === 'COORDINATION_REVIEW' && canEndorse()` | "Avalar y enviar a firma" + "Rechazar" + campo motivo |
| `status === 'ACTIVE' && canComplete()` | "Marcar como completado" |
| `documensoDocumentId` presente | "Descargar PDF firmado" |

Computed signals de permisos:
```
canSubmit  = role in ['STUDENT', 'SECRETARY']
canApprove = role in ['ADMIN', 'SECRETARY']
canEndorse = role === 'COORDINATOR'
canComplete= role in ['ADMIN', 'COORDINATOR']
```

#### `features/companies/company-list/` — CompanyList
- `MatTable` con columnas: razón social, NIT, representante, email representante
- Botón "Nueva empresa" que muestra formulario inline
- Formulario: `legalName`, `nit`, `representativeName`, `representativeEmail`
- Al crear, añade la empresa a la lista local sin recargar

---

### Rutas configuradas

```
/login              → Login               (público)
/register           → Register            (público)
/ (Shell, authGuard)
  /agreements       → AgreementList
  /agreements/new   → AgreementCreate
  /agreements/:id   → AgreementDetail
  /companies        → CompanyList
  (vacío)           → redirect a /agreements
**                  → redirect a /agreements
```

---

### Bugs conocidos

**~~Bug #1 — Rol incorrecto para representante de empresa~~** ✓ Resuelto
- `agreement-create.ts:60` — cambiado `'COMPANY_REP'` → `'COMPANY_TUTOR'`

**~~Bug #2 — `universityId` hardcodeado~~** ✓ Resuelto
- `register.ts` — extraído número mágico `1` a constante de módulo `UNIVERSITY_ID = 1`; usado en `getPrograms()` y en el valor por defecto del form

---

### Pendiente / No implementado

| Item | Detalle |
|---|---|
| Dark mode Angular Material | `ThemeService` aplica clase CSS `dark` al `<html>` pero Material no reacciona sin configurar CSS variables o un tema alternativo en `styles.scss` |
| Empty states | Listas vacías no muestran mensaje amigable; solo aparece la tabla sin filas |
| Paginación | Sin `MatPaginator` en `AgreementList` ni `CompanyList` |
| Skeleton loaders | Solo `mat-spinner` genérico; sin placeholders de contenido |
| Filtros / búsqueda | Sin `MatSort` ni campo de búsqueda en las listas |
| Guard de rol en navegación lateral | El sidenav muestra los mismos links para todos los roles |
| Evaluaciones de práctica | No existe feature ni endpoint backend para esto |
