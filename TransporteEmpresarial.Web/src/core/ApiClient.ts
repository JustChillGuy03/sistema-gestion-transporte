import { ApiError } from './ApiError.js';

export type ParametrosConsulta = Record<string, string | number | null | undefined>;

/**
 * Cliente HTTP de la API REST. Es la única clase que conoce la dirección de la API:
 * los servicios del cliente web lo reciben en su constructor y solo indican la ruta.
 */
export class ApiClient {
  private readonly urlBase: string;

  constructor(urlBase: string) {
    // Sin dirección se usa la de la página (el servidor web reenvía /api a la API).
    // Se quitan las barras finales: "http://localhost:5180/" -> "http://localhost:5180"
    this.urlBase = (urlBase || window.location.origin).replace(/\/+$/, '');
  }

  get url(): string {
    return this.urlBase;
  }

  // ---------------- Sobrecargas de GET ----------------
  get<T>(ruta: string): Promise<T>;
  get<T>(ruta: string, parametros: ParametrosConsulta): Promise<T>;
  get<T>(ruta: string, parametros?: ParametrosConsulta): Promise<T> {
    return this.enviar<T>('GET', this.construirUrl(ruta, parametros));
  }

  // ---------------- Sobrecargas de POST ----------------
  // Sin cuerpo: POST api/viajes/5/pasajeros/3. Con cuerpo: POST api/rutas { ... }
  post<T>(ruta: string): Promise<T>;
  post<T>(ruta: string, cuerpo: unknown): Promise<T>;
  post<T>(ruta: string, cuerpo?: unknown): Promise<T> {
    return this.enviar<T>('POST', this.construirUrl(ruta), cuerpo);
  }

  put<T>(ruta: string, cuerpo: unknown): Promise<T> {
    return this.enviar<T>('PUT', this.construirUrl(ruta), cuerpo);
  }

  patch<T>(ruta: string, cuerpo: unknown): Promise<T> {
    return this.enviar<T>('PATCH', this.construirUrl(ruta), cuerpo);
  }

  delete(ruta: string): Promise<void> {
    return this.enviar<void>('DELETE', this.construirUrl(ruta));
  }

  private construirUrl(ruta: string, parametros?: ParametrosConsulta): string {
    const url = new URL(`${this.urlBase}/api/${ruta}`);

    // Los parámetros vacíos no se envían (filtros opcionales)
    for (const [nombre, valor] of Object.entries(parametros ?? {})) {
      if (valor !== null && valor !== undefined && valor !== '')
        url.searchParams.set(nombre, String(valor));
    }

    return url.toString();
  }

  private async enviar<T>(metodo: string, url: string, cuerpo?: unknown): Promise<T> {
    const encabezados: Record<string, string> = { Accept: 'application/json' };
    if (cuerpo !== undefined) encabezados['Content-Type'] = 'application/json';

    let respuesta: Response;
    try {
      respuesta = await fetch(url, {
        method: metodo,
        headers: encabezados,
        body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined
      });
    } catch {
      throw ApiError.sinConexion(this.urlBase);
    }

    if (!respuesta.ok)
      throw await ApiError.desdeRespuesta(respuesta);

    // 204 No Content (DELETE) no trae cuerpo
    const texto = await respuesta.text();
    return (texto ? JSON.parse(texto) : undefined) as T;
  }
}
