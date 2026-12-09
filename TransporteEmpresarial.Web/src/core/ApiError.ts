/**
 * Formato de error que devuelve la API (ProblemDetails / ValidationProblemDetails de ASP.NET Core).
 */
interface ProblemDetails {
  title?: string;
  detail?: string;
  status?: number;
  errors?: Record<string, string[]>;
}

/**
 * Error de una llamada a la API. Conserva el código HTTP, el título, el mensaje
 * y los errores de validación agrupados por campo (respuesta 400).
 */
export class ApiError extends Error {
  readonly estado: number;
  readonly titulo: string;
  readonly errores: Record<string, string[]>;

  constructor(estado: number, titulo: string, mensaje: string, errores: Record<string, string[]> = {}) {
    super(mensaje);
    this.name = 'ApiError';
    this.estado = estado;
    this.titulo = titulo;
    this.errores = errores;
  }

  get esErrorDeConexion(): boolean {
    return this.estado === 0;
  }

  get tieneErroresPorCampo(): boolean {
    return Object.keys(this.errores).length > 0;
  }

  /** Crea el error a partir de una respuesta HTTP fallida (400, 404, 409, 500). */
  static async desdeRespuesta(respuesta: Response): Promise<ApiError> {
    let cuerpo: ProblemDetails | null = null;
    try {
      cuerpo = (await respuesta.json()) as ProblemDetails;
    } catch {
      // La respuesta no trae JSON: se usa solo el código HTTP
    }

    const titulo = cuerpo?.title ?? `Error ${respuesta.status}`;
    return new ApiError(respuesta.status, titulo, cuerpo?.detail ?? titulo, cuerpo?.errors ?? {});
  }

  /** La API no respondió (no está en ejecución o la URL es incorrecta). */
  static sinConexion(urlApi: string): ApiError {
    return new ApiError(0, 'Sin conexión',
      `No se pudo conectar con la API (${urlApi}). Verifique que esté en ejecución.`);
  }
}

/** Mensaje legible de cualquier error. */
export function mensajeDeError(error: unknown): string {
  if (error instanceof Error) return error.message;
  return 'Ocurrió un error inesperado.';
}
