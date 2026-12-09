import { h, insignia } from '../core/Dom.js';
import {
  EstadosVehiculo, EstadosViaje, TiposEmpleado,
  type EstadoVehiculo, type EstadoViaje, type TipoEmpleado
} from '../models/Enums.js';

// Colores: verde = bien, ámbar = atención, rojo = detenido, azul/gris = informativo
const coloresViaje: Record<EstadoViaje, string> = {
  Programado: 'azul', EnCurso: 'ambar', Completado: 'verde', Cancelado: 'gris'
};

const coloresVehiculo: Record<EstadoVehiculo, string> = {
  Disponible: 'verde', EnMantenimiento: 'ambar', FueraDeServicio: 'rojo'
};

export function insigniaEstadoViaje(estado: EstadoViaje): HTMLSpanElement {
  return insignia(EstadosViaje[estado], coloresViaje[estado]);
}

export function insigniaEstadoVehiculo(estado: EstadoVehiculo): HTMLSpanElement {
  return insignia(EstadosVehiculo[estado], coloresVehiculo[estado]);
}

export function insigniaTipoEmpleado(tipo: TipoEmpleado): HTMLSpanElement {
  return insignia(TiposEmpleado[tipo], tipo === 'Conductor' ? 'morado' : 'celeste');
}

/** Barra de ocupación de un viaje: "8 / 14" con el porcentaje de asientos ocupados. */
export function barraOcupacion(inscritos: number, capacidad: number): HTMLElement {
  const porcentaje = capacidad > 0 ? Math.min(100, Math.round((inscritos / capacidad) * 100)) : 0;
  const nivel = porcentaje >= 100 ? 'llena' : porcentaje >= 75 ? 'alta' : 'normal';

  const relleno = h('span', { clase: `relleno ${nivel}` });
  relleno.style.width = `${porcentaje}%`;

  return h('div', { clase: 'ocupacion', title: `${inscritos} de ${capacidad} asientos ocupados` },
    h('span', { clase: 'barra' }, relleno),
    h('span', { clase: 'cifra' }, `${inscritos} / ${capacidad}`));
}
