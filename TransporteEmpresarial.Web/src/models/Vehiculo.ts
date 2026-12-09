import type { EstadoVehiculo } from './Enums.js';

// Respuesta de la API (VehiculoModel)
export interface VehiculoModel {
  id: number;
  placa: string;
  marca: string;
  modelo: string;
  anio: number;
  capacidad: number;
  estado: EstadoVehiculo;
}

// Datos para registrar un vehículo (entra siempre como Disponible)
export interface VehiculoDtoAdd {
  placa: string | null;
  marca: string | null;
  modelo: string | null;
  anio: number | null;
  capacidad: number | null;
}

// Datos para actualizar un vehículo: además permite cambiar el estado
export interface VehiculoDtoUpdate extends VehiculoDtoAdd {
  estado: EstadoVehiculo | null;
}
