/**
 * Enumeraciones del dominio. La API las envía y las recibe como texto ("Programado", "Conductor"...).
 * Cada una tiene su lista de valores y el texto que se muestra en pantalla.
 */

export type EstadoVehiculo = 'Disponible' | 'EnMantenimiento' | 'FueraDeServicio';
export type TipoEmpleado = 'Pasajero' | 'Conductor';
export type EstadoViaje = 'Programado' | 'EnCurso' | 'Completado' | 'Cancelado';
export type Turno = 'Manana' | 'Tarde' | 'Noche';

export const EstadosVehiculo: Record<EstadoVehiculo, string> = {
  Disponible: 'Disponible',
  EnMantenimiento: 'En mantenimiento',
  FueraDeServicio: 'Fuera de servicio'
};

export const TiposEmpleado: Record<TipoEmpleado, string> = {
  Pasajero: 'Pasajero',
  Conductor: 'Conductor'
};

export const EstadosViaje: Record<EstadoViaje, string> = {
  Programado: 'Programado',
  EnCurso: 'En curso',
  Completado: 'Completado',
  Cancelado: 'Cancelado'
};

export const Turnos: Record<Turno, string> = {
  Manana: 'Mañana',
  Tarde: 'Tarde',
  Noche: 'Noche'
};

/** Convierte una enumeración en opciones para una lista desplegable. */
export function opcionesDe<T extends string>(textos: Record<T, string>): { valor: string; texto: string }[] {
  return (Object.keys(textos) as T[]).map(valor => ({ valor, texto: textos[valor] }));
}
