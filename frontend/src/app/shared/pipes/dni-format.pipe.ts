import { Pipe, PipeTransform } from '@angular/core';

// Transforma un DNI numerico al formato visual con puntos de miles
// (ej. "44305331" -> "44.305.331", "7123456" -> "7.123.456").
// Solo presentacion (AGENTS.md 6.1): la BD y la API conservan digitos sin puntos.
@Pipe({
  name: 'dniFormat',
  standalone: true,
  pure: true,
})
export class DniFormatPipe implements PipeTransform {
  transform(value: string | number | null | undefined): string {
    if (value === null || value === undefined) {
      return '';
    }

    const raw = String(value).trim();
    if (!raw) {
      return '';
    }

    const onlyDigits = raw.replace(/\./g, '');
    if (!/^\d+$/.test(onlyDigits)) {
      return raw;
    }

    return onlyDigits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }
}
