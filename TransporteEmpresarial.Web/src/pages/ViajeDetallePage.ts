import { BasePage } from '../core/BasePage.js';
import type { ContextoApp } from '../core/ContextoApp.js';
import { boton, h } from '../core/Dom.js';
import { Modal } from '../core/Modal.js';
import { Tabla, type Columna } from '../core/Tabla.js';
import type { EmpleadoModel } from '../models/Empleado.js';
import { EstadosViaje, Turnos, type EstadoViaje } from '../models/Enums.js';
import type { PasajeroModel, ViajeModel } from '../models/Viaje.js';
import { Formato } from '../utils/Formato.js';
import { barraOcupacion, insigniaEstadoViaje } from '../utils/Insignias.js';

/** Cambios de estado permitidos (los mismos que valida la API). */
const transiciones: Record<EstadoViaje, { estado: EstadoViaje; texto: string; clase: string }[]> = {
  Programado: [
    { estado: 'EnCurso', texto: 'Iniciar viaje', clase: 'primario' },
    { estado: 'Cancelado', texto: 'Cancelar viaje', clase: 'peligro' }
  ],
  EnCurso: [
    { estado: 'Completado', texto: 'Completar viaje', clase: 'exito' },
    { estado: 'Cancelado', texto: 'Cancelar viaje', clase: 'peligro' }
  ],
  Completado: [],
  Cancelado: []
};

/**
 * Detalle de un viaje: datos de la asignación, cupos, cambio de estado
 * e inscripción de pasajeros (la API bloquea la inscripción si el vehículo está lleno).
 */
export class ViajeDetallePage extends BasePage {
  private readonly viajeId: number;
  private contenedor: HTMLElement | null = null;

  constructor(contexto: ContextoApp, viajeId: number) {
    super(contexto);
    this.viajeId = viajeId;
  }

  get titulo(): string { return `Viaje #${this.viajeId}`; }
  get seccion(): string { return 'viajes'; }

  async renderizar(contenedor: HTMLElement): Promise<void> {
    this.contenedor = contenedor;
    await this.actualizar();
  }

  /** Consulta el viaje, sus pasajeros y los pasajeros que se pueden inscribir, y redibuja la página. */
  private async actualizar(): Promise<void> {
    const contenedor = this.contenedor;
    if (!contenedor) return;

    const volver = h('a', { href: '#/viajes', clase: 'volver' }, '← Volver a viajes');

    if (contenedor.childElementCount === 0)
      contenedor.append(volver, this.indicadorCarga());

    let viaje: ViajeModel, pasajeros: PasajeroModel[], candidatos: EmpleadoModel[];
    try {
      [viaje, pasajeros, candidatos] = await Promise.all([
        this.servicios.viajes.obtenerPorId(this.viajeId),
        this.servicios.viajes.obtenerPasajeros(this.viajeId),
        this.servicios.empleados.obtenerTodos('Pasajero')
      ]);
    } catch (error) {
      contenedor.replaceChildren(volver, this.mensajeError(error));
      return;
    }

    const inscritos = new Set(pasajeros.map(p => p.empleadoId));
    const disponibles = candidatos.filter(c => !inscritos.has(c.id));

    contenedor.replaceChildren(
      volver,
      this.encabezado(`Viaje #${viaje.id} · ${viaje.ruta}`, `Salida ${Formato.fechaHora(viaje.fechaHoraSalida)}`,
        ...transiciones[viaje.estado].map(t => boton(t.texto, () => void this.cambiarEstado(viaje, t.estado), t.clase))),
      this.tarjetaResumen(viaje),
      this.seccionPasajeros(viaje, pasajeros, disponibles));
  }

  private tarjetaResumen(viaje: ViajeModel): HTMLElement {
    const dato = (etiqueta: string, valor: Node | string) =>
      h('div', { clase: 'dato' }, h('span', { clase: 'etiqueta' }, etiqueta), h('span', { clase: 'valor' }, valor));

    return h('section', { clase: 'tarjeta resumen-viaje' },
      h('div', { clase: 'datos' },
        dato('Estado', insigniaEstadoViaje(viaje.estado)),
        dato('Ruta', h('a', { href: '#/rutas' }, viaje.ruta)),
        dato('Vehículo', viaje.placa),
        dato('Conductor', viaje.conductor),
        dato('Salida', Formato.fechaHora(viaje.fechaHoraSalida)),
        dato('Llegada estimada', Formato.fechaHora(viaje.fechaHoraLlegada)),
        dato('Turno', Turnos[viaje.turno])),
      h('div', { clase: 'cupos' },
        h('span', { clase: 'etiqueta' }, 'Ocupación del vehículo'),
        barraOcupacion(viaje.pasajerosInscritos, viaje.capacidad),
        h('span', { clase: viaje.cuposDisponibles === 0 ? 'aviso-cupo lleno' : 'aviso-cupo' },
          viaje.cuposDisponibles === 0
            ? 'Vehículo lleno: no se pueden inscribir más pasajeros.'
            : `${viaje.cuposDisponibles} ${viaje.cuposDisponibles === 1 ? 'asiento disponible' : 'asientos disponibles'}`)));
  }

  private seccionPasajeros(viaje: ViajeModel, pasajeros: PasajeroModel[], disponibles: EmpleadoModel[]): HTMLElement {
    const editable = viaje.estado === 'Programado';
    const seccion = h('section', { clase: 'tarjeta' },
      h('div', { clase: 'titulo-seccion' },
        h('h2', {}, `Pasajeros inscritos (${pasajeros.length})`)));

    // Inscripción: solo en viajes programados (la API también lo valida)
    if (editable) {
      const select = h('select', { id: 'pasajero-inscribir' },
        h('option', { value: '' }, disponibles.length === 0 ? 'No hay pasajeros por inscribir' : '— Seleccione un pasajero —'),
        ...disponibles.map(p => h('option', { value: String(p.id) },
          `${p.nombreCompleto} · ${p.departamento ?? 'Sin departamento'} · ${p.puntoRecogida ?? ''}`)));

      const inscribir = boton('Inscribir pasajero', async () => {
        if (!select.value) {
          this.notificador.mostrar('Seleccione el pasajero que desea inscribir.', 'info');
          return;
        }
        inscribir.disabled = true;
        await this.inscribir(Number(select.value));
        inscribir.disabled = false;
      });

      seccion.append(h('div', { clase: 'barra-filtros' },
        h('label', { for: 'pasajero-inscribir' }, 'Agregar pasajero'), select, inscribir));
    } else {
      seccion.append(h('p', { clase: 'tenue' },
        `El viaje está ${EstadosViaje[viaje.estado].toLowerCase()}: la lista de pasajeros ya no se puede modificar.`));
    }

    const columnas: Columna<PasajeroModel>[] = [
      { titulo: 'Cédula', valor: p => p.cedula, clase: 'nowrap' },
      { titulo: 'Nombre', valor: p => h('a', { href: `#/empleados/${p.empleadoId}/historial` }, p.nombreCompleto) },
      { titulo: 'Departamento', valor: p => p.departamento ?? '—' },
      { titulo: 'Punto de recogida', valor: p => p.puntoRecogida ?? '—' },
      { titulo: 'Inscrito el', valor: p => Formato.fechaHora(p.fechaInscripcion), clase: 'nowrap' }
    ];

    seccion.append(pasajeros.length === 0
      ? this.mensajeVacio('Todavía no hay pasajeros inscritos en este viaje.')
      : new Tabla(columnas, pasajeros, editable
          ? p => [boton('Quitar', () => void this.quitar(p), 'peligro pequeno')]
          : undefined).elemento);

    return seccion;
  }

  private async inscribir(empleadoId: number): Promise<void> {
    try {
      await this.servicios.viajes.inscribirPasajero(this.viajeId, empleadoId);
      this.notificador.exito('Pasajero inscrito en el viaje.');
      await this.actualizar();
    } catch (error) {
      // 409: viaje lleno, pasajero con otro viaje en ese horario, ya inscrito...
      this.notificador.error(error);
    }
  }

  private async quitar(pasajero: PasajeroModel): Promise<void> {
    const confirmado = await Modal.confirmar('Quitar pasajero',
      `¿Desea quitar a ${pasajero.nombreCompleto} de este viaje?`, 'Quitar');
    if (!confirmado) return;

    try {
      await this.servicios.viajes.quitarPasajero(this.viajeId, pasajero.empleadoId);
      this.notificador.exito(`${pasajero.nombreCompleto} ya no está inscrito en el viaje.`);
      await this.actualizar();
    } catch (error) {
      this.notificador.error(error);
    }
  }

  private async cambiarEstado(viaje: ViajeModel, estado: EstadoViaje): Promise<void> {
    const confirmado = await Modal.confirmar('Cambiar estado del viaje',
      `El viaje #${viaje.id} pasará de "${EstadosViaje[viaje.estado]}" a "${EstadosViaje[estado]}". ¿Desea continuar?`,
      'Confirmar');
    if (!confirmado) return;

    try {
      await this.servicios.viajes.cambiarEstado(viaje.id, estado);
      this.notificador.exito(`El viaje #${viaje.id} ahora está ${EstadosViaje[estado].toLowerCase()}.`);
      await this.actualizar();
    } catch (error) {
      this.notificador.error(error);
    }
  }
}
