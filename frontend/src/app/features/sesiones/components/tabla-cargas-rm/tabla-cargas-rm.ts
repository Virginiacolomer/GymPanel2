import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { EquivalenciaRM } from '../../models/calculadora-1rm.model';

@Component({
  selector: 'app-tabla-cargas-rm',
  standalone: true,
  templateUrl: './tabla-cargas-rm.html',
  styleUrl: './tabla-cargas-rm.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TablaCargasRmComponent {
  readonly equivalencias = input.required<readonly EquivalenciaRM[]>();
  readonly repeticionesIngresadas = input<number | null>(null);
}
