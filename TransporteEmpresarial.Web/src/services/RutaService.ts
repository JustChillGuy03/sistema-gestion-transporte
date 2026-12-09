import type { ApiClient } from '../core/ApiClient.js';
import type { RutaDto, RutaModel } from '../models/Ruta.js';
import type { ViajeModel } from '../models/Viaje.js';
import { BaseService } from './BaseService.js';

export class RutaService extends BaseService<RutaModel, RutaDto, RutaDto> {
  constructor(api: ApiClient) {
    super(api, 'rutas');
  }

  // Trazabilidad: qué unidad y qué chofer cubren la ruta en cada viaje
  obtenerViajes(rutaId: number): Promise<ViajeModel[]> {
    return this.api.get<ViajeModel[]>(`${this.recurso}/${rutaId}/viajes`);
  }
}
