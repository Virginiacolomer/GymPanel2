import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  EvaluacionFisicaResponse,
  ResumenEvolucionResponse,
} from '../../models/evaluacion-fisica.model';

interface BarraEvolucion {
  readonly id: number;
  readonly fecha: string;
  readonly pesoKg: number;
  readonly alturaPct: number;
  readonly esUltima: boolean;
}

// Componente presentacional OnPush para graficar y resumir la evolucion fisica (CU11, KR 1.3).
@Component({
  selector: 'app-grafico-evolucion-fisica',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './grafico-evolucion-fisica.html',
  styleUrl: './grafico-evolucion-fisica.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GraficoEvolucionFisicaComponent {
  readonly evaluaciones = input.required<readonly EvaluacionFisicaResponse[]>();
  readonly resumen = input.required<ResumenEvolucionResponse>();

  readonly barras = computed<readonly BarraEvolucion[]>(() => {
    const lista = this.evaluaciones();
    if (lista.length === 0) {
      return [];
    }

    const pesos = lista.map((e) => e.peso_corporal_kg);
    const maxPeso = Math.max(...pesos);
    const minPeso = Math.min(...pesos);
    const rango = maxPeso - minPeso;

    return lista.map((ev, index) => {
      // Escala proporcional entre 38% y 100% para resaltar variaciones pequeñas (ej. 1.7 kg).
      const alturaPct =
        rango === 0 ? 75 : Math.round(38 + ((ev.peso_corporal_kg - minPeso) / rango) * 62);
      return {
        id: ev.id,
        fecha: ev.fecha,
        pesoKg: ev.peso_corporal_kg,
        alturaPct,
        esUltima: index === lista.length - 1,
      };
    });
  });

  readonly evaluacionesDescendentes = computed(() => [...this.evaluaciones()].reverse());

  formatearDelta(valor: number | null, unidad: string): string {
    if (valor === null) {
      return 'Primera medición';
    }
    const signo = valor > 0 ? '+' : '';
    return `${signo}${valor} ${unidad}`;
  }
}
