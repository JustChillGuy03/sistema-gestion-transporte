import type { ContextoApp } from '../core/ContextoApp.js';
import { CrudPage, type NombreEntidad } from '../core/CrudPage.js';
import { boton, h } from '../core/Dom.js';
import type { CampoFormulario, ValoresFormulario } from '../core/Formulario.js';
import type { Columna } from '../core/Tabla.js';
import { EstadosViaje, Turnos, type EstadoViaje } from '../models/Enums.js';
import type { ViajeDto, ViajeModel } from '../models/Viaje.js';
import type { ViajeService } from '../services/ViajeService.js';
import { Formato } from '../utils/Formato.js';
import { barraOcupacion, insigniaEstadoViaje } from '../utils/Insignias.js';

export class ViajesPage extends CrudPage<ViajeModel, ViajeDto, ViajeDto> {
  private filtroFecha: string | null = null;
  private filtroEstado: EstadoViaje | null = null;

  constructor(contexto: ContextoApp) {
    super(contexto);
  }

  get titulo(): string { return 'Viajes'; }
  get seccion(): string { return 'viajes'; }

  protected get entidad(): NombreEntidad {
    return { singular: 'viaje', plural: 'viajes', femenino: false };
  }

  protected get servicio(): ViajeService {
    return this.servicios.viajes;
  }

  protected override descripcion(): string {
    return 'Cada viaje une una ruta, un vehículo y un conductor en una fecha y hora. La API valida el cupo y los cruces de horario.';
  }

  protected override textoBotonNuevo(): string {
    return 'Programar viaje';
  }

  protected override textoBotonEditar(): string {
    return 'Reprogramar';
  }

  protected override cargarDatos(): Promise<ViajeModel[]> {
    return this.filtroFecha || this.filtroEstado
      ? this.servicio.obtenerTodos({ fecha: this.filtroFecha, estado: this.filtroEstado })
      : this.servicio.obtenerTodos();
  }

  protected override filtros(): HTMLElement {
    const fecha = h('input', { type: 'date', id: 'filtro-fecha' });
    const estado = h('select', { id: 'filtro-estado' },
      h('option', { value: '' }, 'Todos'),
      ...Object.entries(EstadosViaje).map(([valor, texto]) => h('option', { value: valor }, texto)));

    const aplicar = () => {
      this.filtroFecha = fecha.value || null;
      this.filtroEstado = (estado.value || null) as EstadoViaje | null;
      void this.recargar();
    };

    fecha.addEventListener('change', aplicar);
    estado.addEventListener('change', aplicar);

    const limpiar = boton('Limpiar filtros', () => {
      fecha.value = '';
      estado.value = '';
      aplicar();
    }, 'enlace');

    return h('div', { clase: 'barra-filtros' },
      h('label', { for: 'filtro-fecha' }, 'Fecha de salida'), fecha,
      h('label', { for: 'filtro-estado' }, 'Estado'), estado,
      limpiar);
  }

  protected columnas(): Columna<ViajeModel>[] {
    return [
      { titulo: 'N.º', valor: v => h('a', { href: `#/viajes/${v.id}` }, `#${v.id}`) },
      { titulo: 'Ruta', valor: v => h('strong', {}, v.ruta), clase: 'columna-ruta' },
      {
        titulo: 'Salida',
        valor: v => h('div', { clase: 'apilado' }, Formato.fechaHora(v.fechaHoraSalida),
          h('span', { clase: 'tenue' }, `Llega ${Formato.hora(v.fechaHoraLlegada)} · Turno ${Turnos[v.turno]}`))
      },
      {
        titulo: 'Asignación',
        valor: v => h('div', { clase: 'apilado' }, h('strong', {}, v.placa), h('span', { clase: 'tenue' }, v.conductor))
      },
      { titulo: 'Ocupación', valor: v => barraOcupacion(v.pasajerosInscritos, v.capacidad) },
      { titulo: 'Estado', valor: v => insigniaEstadoViaje(v.estado) }
    ];
  }

  /** Listas de rutas, vehículos y conductores para elegir; se consultan al abrir el formulario. */
  protected async camposFormulario(viaje?: ViajeModel): Promise<CampoFormulario[]> {
    const [rutas, vehiculos, conductores] = await Promise.all([
      this.servicios.rutas.obtenerTodos(),
      this.servicios.vehiculos.obtenerTodos(),
      this.servicios.empleados.obtenerTodos('Conductor')
    ]);

    // Solo se ofrecen vehículos Disponibles (y el que ya tiene asignado, al reprogramar)
    const vehiculosElegibles = vehiculos.filter(v => v.estado === 'Disponible' || v.id === viaje?.vehiculoId);

    return [
      {
        nombre: 'rutaId', etiqueta: 'Ruta', tipo: 'seleccion', requerido: true, numerico: true, anchoCompleto: true,
        opciones: rutas.map(r => ({ valor: r.id, texto: `${r.nombre} (${Formato.duracion(r.duracionEstimadaMinutos)})` }))
      },
      {
        nombre: 'vehiculoId', etiqueta: 'Vehículo', tipo: 'seleccion', requerido: true, numerico: true,
        opciones: vehiculosElegibles.map(v => ({ valor: v.id, texto: `${v.placa} · ${v.marca} ${v.modelo} · ${v.capacidad} asientos` }))
      },
      {
        nombre: 'conductorId', etiqueta: 'Conductor', tipo: 'seleccion', requerido: true, numerico: true,
        opciones: conductores.map(c => ({ valor: c.id, texto: c.nombreCompleto }))
      },
      {
        nombre: 'fechaHoraSalida', etiqueta: 'Fecha y hora de salida', tipo: 'fechaHora', requerido: true,
        ayuda: 'La llegada y el turno se calculan con la duración de la ruta.', anchoCompleto: true
      }
    ];
  }

  protected valoresDe(v: ViajeModel): ValoresFormulario {
    return {
      rutaId: v.rutaId, vehiculoId: v.vehiculoId, conductorId: v.conductorId,
      fechaHoraSalida: Formato.paraFechaHoraLocal(v.fechaHoraSalida)
    };
  }

  protected crearDtoAdd(valores: ValoresFormulario): ViajeDto {
    return {
      rutaId: valores.rutaId as number | null,
      vehiculoId: valores.vehiculoId as number | null,
      conductorId: valores.conductorId as number | null,
      fechaHoraSalida: valores.fechaHoraSalida as string | null
    };
  }

  protected crearDtoUpdate(valores: ValoresFormulario): ViajeDto {
    return this.crearDtoAdd(valores);
  }

  protected descripcionDe(v: ViajeModel): string {
    return `#${v.id} ${v.ruta} - ${Formato.fechaHora(v.fechaHoraSalida)}`;
  }

  // Reglas de la API: solo se reprograman viajes Programados; solo se eliminan Programados o Cancelados
  protected override puedeEditar(v: ViajeModel): boolean {
    return v.estado === 'Programado';
  }

  protected override puedeEliminar(v: ViajeModel): boolean {
    return v.estado === 'Programado' || v.estado === 'Cancelado';
  }

  protected override accionesExtra(v: ViajeModel): HTMLElement[] {
    return [boton('Detalle', () => this.navegar(`/viajes/${v.id}`), 'primario pequeno', 'Pasajeros y estado del viaje')];
  }
}
