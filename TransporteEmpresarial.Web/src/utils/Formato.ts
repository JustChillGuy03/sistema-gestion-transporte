/**
 * Formato de fechas para mostrar en pantalla y para los controles de los formularios.
 * La API envía las fechas sin zona horaria ("2026-12-15T07:30:00"): se interpretan como hora local.
 */
export class Formato {
  private static readonly fechaHoraLarga = new Intl.DateTimeFormat('es-DO', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true
  });

  private static readonly soloHora = new Intl.DateTimeFormat('es-DO', {
    hour: '2-digit', minute: '2-digit', hour12: true
  });

  // Sobrecargas: acepta el texto que envía la API o un objeto Date
  static fechaHora(valor: string): string;
  static fechaHora(valor: Date): string;
  static fechaHora(valor: string | Date): string {
    const fecha = typeof valor === 'string' ? new Date(valor) : valor;
    return Number.isNaN(fecha.getTime()) ? '—' : Formato.fechaHoraLarga.format(fecha);
  }

  static hora(valor: string): string {
    const fecha = new Date(valor);
    return Number.isNaN(fecha.getTime()) ? '—' : Formato.soloHora.format(fecha);
  }

  /** Valor para un <input type="datetime-local">: "2026-12-15T07:30". */
  static paraFechaHoraLocal(valor: string | Date): string {
    const fecha = typeof valor === 'string' ? new Date(valor) : valor;
    const dos = (n: number) => String(n).padStart(2, '0');
    return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}T${dos(fecha.getHours())}:${dos(fecha.getMinutes())}`;
  }

  /** Duración en minutos como texto: 75 -> "1 h 15 min". */
  static duracion(minutos: number): string {
    if (minutos < 60) return `${minutos} min`;
    const horas = Math.floor(minutos / 60);
    const resto = minutos % 60;
    return resto === 0 ? `${horas} h` : `${horas} h ${resto} min`;
  }
}
