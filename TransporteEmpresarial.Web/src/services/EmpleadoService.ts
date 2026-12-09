import type { ApiClient } from '../core/ApiClient.js';
import type { EmpleadoDtoAdd, EmpleadoDtoUpdate, EmpleadoModel, TrasladoModel } from '../models/Empleado.js';
import type { TipoEmpleado } from '../models/Enums.js';
import { BaseService } from './BaseService.js';

export class EmpleadoService extends BaseService<EmpleadoModel, EmpleadoDtoAdd, EmpleadoDtoUpdate> {
  constructor(api: ApiClient) {
    super(api, 'empleados');
  }

  // Sobrecarga: sin parámetros devuelve todos; con un tipo, solo los pasajeros o solo los conductores
  override obtenerTodos(): Promise<EmpleadoModel[]>;
  override obtenerTodos(tipo: TipoEmpleado): Promise<EmpleadoModel[]>;
  override obtenerTodos(tipo?: TipoEmpleado): Promise<EmpleadoModel[]> {
    return tipo
      ? this.api.get<EmpleadoModel[]>(this.recurso, { tipo })
      : super.obtenerTodos();
  }

  // Traslados como pasajero y viajes como conductor
  obtenerHistorial(empleadoId: number): Promise<TrasladoModel[]> {
    return this.api.get<TrasladoModel[]>(`${this.recurso}/${empleadoId}/historial`);
  }
}
