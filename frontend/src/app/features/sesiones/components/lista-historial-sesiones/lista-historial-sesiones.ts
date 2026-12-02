import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { SesionHistorialResponse } from '../../models/sesion.model';

export const MENSAJE_HISTORIAL_VACIO =
  'No se encontraron sesiones de entrenamiento para el período seleccionado';

// Componente presentacional de solo lectura para CU9 (CA-009.4, CA-009.6, R7).
@Component({
  selector: 'app-lista-historial-sesiones',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './lista-historial-sesiones.html',
  styleUrl: './lista-historial-sesiones.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListaHistorialSesionesComponent {
  readonly sesiones = input.required<readonly SesionHistorialResponse[]>();
  readonly cargando = input<boolean>(false);
  readonly mensajeVacio = MENSAJE_HISTORIAL_VACIO;
}
