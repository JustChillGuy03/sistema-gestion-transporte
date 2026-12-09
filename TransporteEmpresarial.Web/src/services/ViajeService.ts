import type { ApiClient } from '../core/ApiClient.js';
import type { EstadoViaje } from '../models/Enums.js';
import type { FiltroViajes, PasajeroModel, ViajeDto, ViajeDtoCambiarEstado, ViajeModel } from '../models/Viaje.js';
import { BaseService } from './BaseService.js';

export class ViajeService extends BaseService<ViajeModel, ViajeDto, ViajeDto> {
  constructor(api: ApiClient) {
    super(api, 'viajes');
  }

  // Sobrecarga: sin filtro devuelve todos los viajes; con filtro, por fecha y/o estado
  override obtenerTodos(): Promise<ViajeModel[]>;
  override obtenerTodos(filtro: FiltroViajes): Promise<ViajeModel[]>;
  override obtenerTodos(filtro?: FiltroViajes): Promise<ViajeModel[]> {
    return filtro
      ? this.api.get<ViajeModel[]>(this.recurso, { fecha: filtro.fecha, estado: filtro.estado })
      : super.obtenerTodos();
  }

  cambiarEstado(viajeId: number, estado: EstadoViaje): Promise<ViajeModel> {
    const dto: ViajeDtoCambiarEstado = { estado };
    return this.api.patch<ViajeModel>(`${this.recurso}/${viajeId}/estado`, dto);
  }

  obtenerPasajeros(viajeId: number): Promise<PasajeroModel[]> {
    return this.api.get<PasajeroModel[]>(`${this.recurso}/${viajeId}/pasajeros`);
  }

  // La API valida el cupo del vehículo y los cruces de horario del pasajero
  inscribirPasajero(viajeId: number, empleadoId: number): Promise<ViajeModel> {
    return this.api.post<ViajeModel>(`${this.recurso}/${viajeId}/pasajeros/${empleadoId}`);
  }

  quitarPasajero(viajeId: number, empleadoId: number): Promise<void> {
    return this.api.delete(`${this.recurso}/${viajeId}/pasajeros/${empleadoId}`);
  }
}
