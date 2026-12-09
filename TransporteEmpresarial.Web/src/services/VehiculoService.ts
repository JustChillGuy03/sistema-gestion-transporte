import type { ApiClient } from '../core/ApiClient.js';
import type { VehiculoDtoAdd, VehiculoDtoUpdate, VehiculoModel } from '../models/Vehiculo.js';
import { BaseService } from './BaseService.js';

export class VehiculoService extends BaseService<VehiculoModel, VehiculoDtoAdd, VehiculoDtoUpdate> {
  constructor(api: ApiClient) {
    super(api, 'vehiculos');
  }

  // Vehículos disponibles y sin viajes que se crucen con el horario indicado
  obtenerDisponibles(desde: string, hasta: string): Promise<VehiculoModel[]> {
    return this.api.get<VehiculoModel[]>(`${this.recurso}/disponibles`, { desde, hasta });
  }
}
