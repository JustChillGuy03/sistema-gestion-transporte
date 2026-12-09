// Respuesta de la API (RutaModel)
export interface RutaModel {
  id: number;
  nombre: string;
  origen: string;
  destino: string;
  paradasIntermedias: string[];
  duracionEstimadaMinutos: number;
}

// Datos para registrar o actualizar una ruta (RutaDtoAdd / RutaDtoUpdate)
export interface RutaDto {
  nombre: string | null;
  origen: string | null;
  destino: string | null;
  paradasIntermedias: string[];
  duracionEstimadaMinutos: number | null;
}
