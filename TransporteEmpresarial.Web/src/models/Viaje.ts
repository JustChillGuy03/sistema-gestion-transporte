import type { EstadoViaje, Turno } from './Enums.js';

// Respuesta de la API (ViajeModel): incluye la ruta, la unidad y el chofer asignados
export interface ViajeModel {
  id: number;
  rutaId: number;
  ruta: string;
  vehiculoId: number;
  placa: string;
  conductorId: number;
  conductor: string;
  fechaHoraSalida: string;
  fechaHoraLlegada: string;
  turno: Turno;
  estado: EstadoViaje;
  capacidad: number;
  pasajerosInscritos: number;
  cuposDisponibles: number;
}

// Datos para programar o reprogramar un viaje (la llegada y el turno los calcula la API)
export interface ViajeDto {
  rutaId: number | null;
  vehiculoId: number | null;
  conductorId: number | null;
  fechaHoraSalida: string | null;
}

// Cambio de estado: EnCurso, Completado o Cancelado
export interface ViajeDtoCambiarEstado {
  estado: EstadoViaje;
}

// Filtros opcionales de la lista de viajes
export interface FiltroViajes {
  fecha?: string | null;
  estado?: EstadoViaje | null;
}

// Pasajero inscrito en un viaje (PasajeroModel)
export interface PasajeroModel {
  empleadoId: number;
  cedula: string;
  nombreCompleto: string;
  departamento: string | null;
  puntoRecogida: string | null;
  fechaInscripcion: string;
}
