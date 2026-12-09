import type { EmpleadoService } from '../services/EmpleadoService.js';
import type { RutaService } from '../services/RutaService.js';
import type { VehiculoService } from '../services/VehiculoService.js';
import type { ViajeService } from '../services/ViajeService.js';
import type { Notificador } from './Notificador.js';

/** Servicios del cliente web; se crean una sola vez en main.ts y se comparten entre las páginas. */
export interface Servicios {
  rutas: RutaService;
  vehiculos: VehiculoService;
  empleados: EmpleadoService;
  viajes: ViajeService;
}

/** Dependencias que reciben todas las páginas por su constructor. */
export interface ContextoApp {
  servicios: Servicios;
  notificador: Notificador;
}
