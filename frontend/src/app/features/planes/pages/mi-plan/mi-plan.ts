import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, finalize, map, of, switchMap } from 'rxjs';
import { AuthStateService } from '../../../../core/services/auth-state.service';
import { PageBgComponent } from '../../../../shared/page-bg/page-bg';
import { PageHeaderCompactComponent } from '../../../../shared/page-header-compact/page-header-compact';
import { CatalogoGrupoMuscular } from '../../../ejercicios/models/ejercicio.model';
import { EjercicioService } from '../../../ejercicios/services/ejercicio.service';
import { EditorSemanaComponent } from '../../components/editor-semana/editor-semana';
import {
  PlanDayConfig,
  PlanEntrenamientoResponse,
  UserPlanResponse,
  extraerMensajeErrorBackend,
} from '../../models/plan.model';
import { PlanService, resolverDescripcionEjercicio } from '../../services/plan.service';

interface CurrentPlanUser {
  nombre: string;
  apellido: string;
}

const MENSAJE_SIN_PLAN = 'Todavía no tenés un plan asignado por tu entrenador.';

@Component({
  standalone: true,
  imports: [RouterLink, PageHeaderCompactComponent, PageBgComponent, EditorSemanaComponent],
  templateUrl: './mi-plan.html',
  styleUrl: './mi-plan.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MiPlan implements OnInit {
  private readonly authStateService = inject(AuthStateService);
  private readonly planService = inject(PlanService);
  private readonly ejercicioService = inject(EjercicioService);

  private readonly exerciseNameById = new Map<number, string>();
  private readonly exerciseImageById = new Map<number, string | null>();
  private readonly exerciseDescById = new Map<number, string | null>();

  readonly days = signal<PlanDayConfig[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly hasPlan = signal<boolean>(false);
  readonly sinPlanAsignado = signal<boolean>(false);
  readonly errorMessage = signal<string>('');
  readonly planName = signal<string>('');
  readonly planDescription = signal<string>('');
  readonly currentUser = signal<CurrentPlanUser | null>(null);
  readonly authenticatedUserId = signal<number | null>(null);
  readonly mensajeSinPlan = MENSAJE_SIN_PLAN;

  ngOnInit(): void {
    this.loadUserPlan();
  }

  loadUserPlan(): void {
    const user = this.authStateService.getCurrentUser();

    if (!user) {
      this.resetPlanState();
      this.currentUser.set(null);
      this.authenticatedUserId.set(null);
      this.errorMessage.set('Usuario no autenticado.');
      return;
    }

    this.currentUser.set({
      nombre: user.nombre ?? '',
      apellido: user.apellido ?? '',
    });

    this.resetPlanState();
    this.isLoading.set(true);

    this.planService
      .getMyPlan()
      .pipe(
        switchMap((planData: UserPlanResponse) => {
          if (!planData.plan) {
            return of({ planData, catalogo: [] as CatalogoGrupoMuscular[] });
          }
          return this.ejercicioService.getCatalogoGruposMusculares().pipe(
            catchError(() => of([] as CatalogoGrupoMuscular[])),
            map((catalogo) => ({ planData, catalogo })),
          );
        }),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: ({ planData, catalogo }) => {
          this.authenticatedUserId.set(planData.userId ?? null);

          if (!planData.plan) {
            this.hasPlan.set(false);
            this.days.set([]);
            this.planName.set('');
            this.planDescription.set('');

            if (planData.planEntrenamientoId) {
              this.sinPlanAsignado.set(false);
              this.errorMessage.set('Tenés un plan asignado, pero no se pudo cargar su contenido.');
            } else {
              // CA-007.2 (E13): cliente activo sin plan asignado.
              this.sinPlanAsignado.set(true);
            }
            return;
          }

          this.buildExerciseMaps(catalogo);
          this.planName.set(planData.plan.nombre);
          this.planDescription.set(planData.plan.descripcion?.trim() ?? '');
          this.days.set(this.mapPlanToDays(planData.plan));
          this.hasPlan.set(true);
          this.sinPlanAsignado.set(false);
          this.errorMessage.set('');
        },
        error: (err: unknown) => {
          this.resetPlanState();

          // CA-007.2 (E13): 404 Not Found se interpreta de forma controlada como ausencia de plan.
          if (err instanceof HttpErrorResponse && err.status === 404) {
            this.sinPlanAsignado.set(true);
            return;
          }

          // CA-007.4 / CA-007.5 (R8): 403 (cliente BAJA o acceso ajeno) muestra error literal del back.
          if (err instanceof HttpErrorResponse && err.status === 403) {
            this.errorMessage.set(
              extraerMensajeErrorBackend(err, 'No tenés permiso para consultar este plan.'),
            );
            return;
          }

          this.errorMessage.set(
            extraerMensajeErrorBackend(err, 'No se pudo cargar tu plan en este momento.'),
          );
        },
      });
  }

  toggleDay(index: number): void {
    this.days.update((current) =>
      current.map((day, dayIndex) => ({
        ...day,
        expanded: dayIndex === index ? !day.expanded : day.expanded,
      })),
    );
  }

  async downloadPdf(): Promise<void> {
    if (!this.hasPlan()) {
      return;
    }

    const { jsPDF } = await import('jspdf');
    const document = new jsPDF({ unit: 'mm', format: 'a4' });
    const pageWidth = document.internal.pageSize.getWidth();
    const pageHeight = document.internal.pageSize.getHeight();
    const margin = 16;
    const contentWidth = pageWidth - margin * 2;
    let cursorY = 60;

    const ensureSpace = (requiredHeight: number) => {
      if (cursorY + requiredHeight <= pageHeight - margin) {
        return;
      }

      document.addPage();
      cursorY = 24;
    };

    const addParagraph = (text: string, fontSize = 11, extraGap = 4) => {
      const lines = document.splitTextToSize(text, contentWidth);
      document.setFontSize(fontSize);
      document.text(lines, margin, cursorY);
      cursorY += lines.length * (fontSize * 0.45) + extraGap;
    };

    document.setFillColor(16, 19, 20);
    document.rect(0, 0, pageWidth, 46, 'F');

    const logoDataUrl = await this.loadLogoDataUrl();

    if (logoDataUrl) {
      try {
        document.addImage(logoDataUrl, 'PNG', margin, 10, 28, 28);
      } catch {
        // Si el logo falla, el PDF se genera igual solo con tipografia.
      }
    }

    document.setTextColor(57, 133, 244);
    document.setFont('helvetica', 'bold');
    document.setFontSize(24);
    document.text('GymPanel', logoDataUrl ? 50 : margin, 22);

    document.setTextColor(237, 241, 243);
    document.setFont('helvetica', 'normal');
    document.setFontSize(11);
    document.text('Plan personalizado de entrenamiento', logoDataUrl ? 50 : margin, 30);

    document.setDrawColor(57, 133, 244);
    document.setLineWidth(0.8);
    document.line(margin, 46, pageWidth - margin, 46);

    document.setTextColor(16, 19, 20);
    document.setFont('helvetica', 'normal');
    addParagraph(`Plan: ${this.planName()}`, 13, 2);

    const user = this.currentUser();
    if (user) {
      addParagraph(`Alumno: ${user.nombre} ${user.apellido}`, 11, 2);
    }

    if (this.planDescription()) {
      addParagraph(`Descripción: ${this.planDescription()}`, 11, 6);
    } else {
      cursorY += 2;
    }

    const currentDays = this.days();
    if (currentDays.length === 0) {
      addParagraph('Este plan aún no tiene ejercicios cargados.', 11, 0);
    }

    for (const day of currentDays) {
      ensureSpace(18);
      document.setFont('helvetica', 'bold');
      document.setFontSize(14);
      const dayHeading = day.description ? `${day.label} - ${day.description}` : day.label;
      const dayHeadingLines = document.splitTextToSize(dayHeading, contentWidth);
      document.text(dayHeadingLines, margin, cursorY);
      cursorY += dayHeadingLines.length * 5 + 2;

      document.setFont('helvetica', 'normal');
      document.setFontSize(11);

      if (day.rows.length === 0) {
        addParagraph('Sin ejercicios cargados.', 11, 3);
        continue;
      }

      for (const [index, exercise] of day.rows.entries()) {
        const line = `${index + 1}. ${exercise.exercise} - ${exercise.workload}`;
        const lines = document.splitTextToSize(line, contentWidth);
        ensureSpace(lines.length * 6 + 2);
        document.text(lines, margin + 2, cursorY);
        cursorY += lines.length * 5 + 2;
      }

      cursorY += 4;
    }

    const safePlanName =
      this.planName()
        .toLowerCase()
        .replace(/[^a-z0-9]+/gi, '-')
        .replace(/^-+|-+$/g, '') || 'plan-entrenamiento';

    document.save(`${safePlanName}.pdf`);
  }

  private resetPlanState(): void {
    this.hasPlan.set(false);
    this.sinPlanAsignado.set(false);
    this.days.set([]);
    this.planName.set('');
    this.planDescription.set('');
    this.errorMessage.set('');
  }

  private mapPlanToDays(plan: PlanEntrenamientoResponse): PlanDayConfig[] {
    const dayDescriptions = this.extractDayDescriptions(plan);

    return Array.from({ length: plan.cantidadDias }, (_, dayIndex) => {
      const ejerciciosDia = plan.ejercicios[dayIndex];
      const repeticionesDia = plan.repeticiones[dayIndex];
      const descripcionDia = dayDescriptions[dayIndex] ?? '';

      if (!Array.isArray(ejerciciosDia) || ejerciciosDia.length === 0) {
        return {
          label: `Día ${dayIndex + 1}`,
          expanded: dayIndex === 0,
          description: descripcionDia || undefined,
          rows: [],
        };
      }

      return {
        label: `Día ${dayIndex + 1}`,
        expanded: dayIndex === 0,
        description: descripcionDia || undefined,
        rows: ejerciciosDia.map((id, exerciseIndex) => ({
          exercise: this.exerciseNameById.get(id) ?? `Ejercicio ${id}`,
          workload: Array.isArray(repeticionesDia) ? (repeticionesDia[exerciseIndex] ?? '') : '',
          descripcion: this.exerciseDescById.get(id) ?? null,
          imagenUrl: this.exerciseImageById.get(id) ?? null,
        })),
      };
    });
  }

  private extractDayDescriptions(plan: PlanEntrenamientoResponse): string[] {
    const raw = plan as unknown as Record<string, unknown>;
    const candidate =
      raw['descripciones_dias'] ??
      raw['descripcionesDias'] ??
      raw['descripcionesdias'] ??
      null;

    let parsed: unknown = candidate;
    if (typeof parsed === 'string') {
      try {
        parsed = JSON.parse(parsed);
      } catch {
        parsed = [];
      }
    }

    if (Array.isArray(parsed)) {
      return parsed.map((item) => (typeof item === 'string' ? item.trim() : ''));
    }

    if (parsed && typeof parsed === 'object') {
      return Object.entries(parsed)
        .sort(([a], [b]) => Number(a) - Number(b))
        .map(([, value]) => (typeof value === 'string' ? value.trim() : ''));
    }

    return [];
  }

  private buildExerciseMaps(grupos: CatalogoGrupoMuscular[]): void {
    this.exerciseNameById.clear();
    this.exerciseImageById.clear();
    this.exerciseDescById.clear();
    for (const grupo of grupos) {
      for (const ejercicio of grupo.ejercicios) {
        this.exerciseNameById.set(ejercicio.id, ejercicio.nombre);
        this.exerciseImageById.set(ejercicio.id, ejercicio.imagenUrl ?? null);
        const descripcion =
          this.planService.resolverDescripcionEjercicio?.(
            ejercicio.nombre,
            ejercicio.descripcion,
          ) ?? resolverDescripcionEjercicio(ejercicio.nombre, ejercicio.descripcion);
        this.exerciseDescById.set(ejercicio.id, descripcion);
      }
    }
  }

  private async loadLogoDataUrl(): Promise<string | null> {
    try {
      const response = await fetch('/images/gympanel-mark.png');
      if (!response.ok) {
        return null;
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);

      try {
        const image = await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error('No se pudo leer el logo.'));
          img.src = objectUrl;
        });

        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          return null;
        }
        ctx.drawImage(image, 0, 0, size, size);
        return canvas.toDataURL('image/png');
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    } catch {
      return null;
    }
  }
}
