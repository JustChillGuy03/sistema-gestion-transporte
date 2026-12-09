import type { EstadoViaje, TipoEmpleado } from './Enums.js';

// Respuesta de la API (EmpleadoModel)
export interface EmpleadoModel {
  id: number;
  cedula: string;
  nombre: string;
  apellido: string;
  nombreCompleto: string;
  telefono: string | null;
  correo: string | null;
  tipo: TipoEmpleado;
  departamento: string | null;
  puntoRecogida: string | null;
  licenciaConducir: string | null;
}

// Datos para actualizar un empleado (el tipo no cambia después de registrarlo)
export interface EmpleadoDtoUpdate {
  cedula: string | null;
  nombre: string | null;
  apellido: string | null;
  telefono: string | null;
  correo: string | null;
  departamento: string | null;
  puntoRecogida: string | null;
  licenciaConducir: string | null;
}

// Datos para registrar un empleado: los mismos más el tipo
export interface EmpleadoDtoAdd extends EmpleadoDtoUpdate {
  tipo: TipoEmpleado | null;
}

// Una línea del historial: un viaje en el que el empleado fue pasajero o conductor (TrasladoModel)
export interface TrasladoModel {
  viajeId: number;
  rol: TipoEmpleado;
  ruta: string;
  origen: string;
  destino: string;
  fechaHoraSalida: string;
  fechaHoraLlegada: string;
  estado: EstadoViaje;
  placa: string;
  conductor: string;
}
