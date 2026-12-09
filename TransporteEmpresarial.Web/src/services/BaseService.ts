import type { ApiClient } from '../core/ApiClient.js';

/**
 * Operaciones CRUD comunes contra un recurso de la API (api/rutas, api/vehiculos...).
 * Cada servicio concreto hereda de esta clase, indica su recurso en el constructor
 * y agrega las operaciones propias de su entidad.
 */
export abstract class BaseService<TModel, TDtoAdd, TDtoUpdate> {
  protected readonly api: ApiClient;
  protected readonly recurso: string;

  protected constructor(api: ApiClient, recurso: string) {
    this.api = api;
    this.recurso = recurso;
  }

  obtenerTodos(): Promise<TModel[]> {
    return this.api.get<TModel[]>(this.recurso);
  }

  obtenerPorId(id: number): Promise<TModel> {
    return this.api.get<TModel>(`${this.recurso}/${id}`);
  }

  registrar(dto: TDtoAdd): Promise<TModel> {
    return this.api.post<TModel>(this.recurso, dto);
  }

  actualizar(id: number, dto: TDtoUpdate): Promise<TModel> {
    return this.api.put<TModel>(`${this.recurso}/${id}`, dto);
  }

  eliminar(id: number): Promise<void> {
    return this.api.delete(`${this.recurso}/${id}`);
  }
}
