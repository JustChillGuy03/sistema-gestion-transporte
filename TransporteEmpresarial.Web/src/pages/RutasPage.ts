import type { ContextoApp } from '../core/ContextoApp.js';
import { CrudPage, type NombreEntidad } from '../core/CrudPage.js';
import { boton, h } from '../core/Dom.js';
import type { CampoFormulario, ValoresFormulario } from '../core/Formulario.js';
import { Modal } from '../core/Modal.js';
import { Tabla, type Columna } from '../core/Tabla.js';
import type { RutaDto, RutaModel } from '../models/Ruta.js';
import type { ViajeModel } from '../models/Viaje.js';
import type { RutaService } from '../services/RutaService.js';
import { Formato } from '../utils/Formato.js';
import { barraOcupacion, insigniaEstadoViaje } from '../utils/Insignias.js';

export class RutasPage extends CrudPage<RutaModel, RutaDto, RutaDto> {
  constructor(contexto: ContextoApp) {
    super(contexto);
  }

  get titulo(): string { return 'Rutas'; }
  get seccion(): string { return 'rutas'; }

  protected get entidad(): NombreEntidad {
    return { singular: 'ruta', plural: 'rutas', femenino: true };
  }

  protected get servicio(): RutaService {
    return this.servicios.rutas;
  }

  protected override descripcion(): string {
    return 'Trayectos que cubre el servicio de transporte: origen, destino, paradas y duración estimada.';
  }

  protected columnas(): Columna<RutaModel>[] {
    return [
      { titulo: 'Nombre', valor: r => h('strong', {}, r.nombre) },
      { titulo: 'Origen', valor: r => r.origen },
      { titulo: 'Destino', valor: r => r.destino },
      {
        titulo: 'Paradas intermedias',
        valor: r => r.paradasIntermedias.length === 0
          ? h('span', { clase: 'tenue' }, 'Sin paradas')
          : h('ol', { clase: 'paradas' }, ...r.paradasIntermedias.map(p => h('li', {}, p)))
      },
      { titulo: 'Duración', valor: r => Formato.duracion(r.duracionEstimadaMinutos), clase: 'nowrap' }
    ];
  }

  protected camposFormulario(): CampoFormulario[] {
    return [
      { nombre: 'nombre', etiqueta: 'Nombre de la ruta', tipo: 'texto', requerido: true, placeholder: 'Ruta Norte - Villa Mella', anchoCompleto: true },
      { nombre: 'origen', etiqueta: 'Origen', tipo: 'texto', requerido: true },
      { nombre: 'destino', etiqueta: 'Destino', tipo: 'texto', requerido: true },
      {
        nombre: 'paradasIntermedias', etiqueta: 'Paradas intermedias', tipo: 'lista',
        ayuda: 'Una parada por línea, en el orden del recorrido (máximo 20).'
      },
      { nombre: 'duracionEstimadaMinutos', etiqueta: 'Duración estimada (minutos)', tipo: 'numero', requerido: true, min: 5, max: 600 }
    ];
  }

  protected valoresDe(ruta: RutaModel): ValoresFormulario {
    return {
      nombre: ruta.nombre,
      origen: ruta.origen,
      destino: ruta.destino,
      paradasIntermedias: ruta.paradasIntermedias,
      duracionEstimadaMinutos: ruta.duracionEstimadaMinutos
    };
  }

  protected crearDtoAdd(valores: ValoresFormulario): RutaDto {
    return {
      nombre: valores.nombre as string | null,
      origen: valores.origen as string | null,
      destino: valores.destino as string | null,
      paradasIntermedias: valores.paradasIntermedias as string[],
      duracionEstimadaMinutos: valores.duracionEstimadaMinutos as number | null
    };
  }

  protected crearDtoUpdate(valores: ValoresFormulario): RutaDto {
    return this.crearDtoAdd(valores);
  }

  protected descripcionDe(ruta: RutaModel): string {
    return ruta.nombre;
  }

  protected override accionesExtra(ruta: RutaModel): HTMLElement[] {
    return [boton('Viajes', () => void this.mostrarViajes(ruta), 'secundario pequeno', 'Qué vehículo y qué conductor cubren esta ruta')];
  }

  // Trazabilidad: viajes de la ruta con la unidad y el chofer asignados
  private async mostrarViajes(ruta: RutaModel): Promise<void> {
    let viajes: ViajeModel[];
    try {
      viajes = await this.servicio.obtenerViajes(ruta.id);
    } catch (error) {
      this.notificador.error(error);
      return;
    }

    const columnas: Columna<ViajeModel>[] = [
      { titulo: 'Viaje', valor: v => `#${v.id}` },
      { titulo: 'Salida', valor: v => Formato.fechaHora(v.fechaHoraSalida), clase: 'nowrap' },
      { titulo: 'Vehículo', valor: v => v.placa },
      { titulo: 'Conductor', valor: v => v.conductor },
      { titulo: 'Ocupación', valor: v => barraOcupacion(v.pasajerosInscritos, v.capacidad) },
      { titulo: 'Estado', valor: v => insigniaEstadoViaje(v.estado) }
    ];

    const contenido = viajes.length === 0
      ? this.mensajeVacio('Esta ruta todavía no tiene viajes.')
      : new Tabla(columnas, viajes, v => [boton('Ver', () => { modal.cerrar(); this.navegar(`/viajes/${v.id}`); }, 'secundario pequeno')]).elemento;

    const modal = new Modal(`Viajes de ${ruta.nombre}`, contenido, true);
    modal.agregarBoton({ texto: 'Cerrar', clase: 'secundario', alPulsar: () => modal.cerrar() });
    modal.abrir();
  }
}
