import { BasePage } from '../core/BasePage.js';
import type { ContextoApp } from '../core/ContextoApp.js';
import { h } from '../core/Dom.js';
import { Tabla, type Columna } from '../core/Tabla.js';
import type { EmpleadoModel, TrasladoModel } from '../models/Empleado.js';
import { TiposEmpleado } from '../models/Enums.js';
import { Formato } from '../utils/Formato.js';
import { insigniaEstadoViaje, insigniaTipoEmpleado } from '../utils/Insignias.js';

/**
 * Trazabilidad por empleado: viajes en los que fue pasajero y viajes que manejó como conductor.
 */
export class HistorialEmpleadoPage extends BasePage {
  private readonly empleadoId: number;

  constructor(contexto: ContextoApp, empleadoId: number) {
    super(contexto);
    this.empleadoId = empleadoId;
  }

  get titulo(): string { return 'Historial del empleado'; }
  get seccion(): string { return 'empleados'; }

  async renderizar(contenedor: HTMLElement): Promise<void> {
    const volver = h('a', { href: '#/empleados', clase: 'volver' }, '← Volver a empleados');
    contenedor.append(volver, this.indicadorCarga());

    let empleado: EmpleadoModel, historial: TrasladoModel[];
    try {
      [empleado, historial] = await Promise.all([
        this.servicios.empleados.obtenerPorId(this.empleadoId),
        this.servicios.empleados.obtenerHistorial(this.empleadoId)
      ]);
    } catch (error) {
      contenedor.replaceChildren(volver, this.mensajeError(error));
      return;
    }

    const columnas: Columna<TrasladoModel>[] = [
      { titulo: 'Viaje', valor: t => h('a', { href: `#/viajes/${t.viajeId}` }, `#${t.viajeId}`) },
      { titulo: 'Rol', valor: t => TiposEmpleado[t.rol] },
      { titulo: 'Ruta', valor: t => h('div', { clase: 'apilado' }, h('strong', {}, t.ruta), h('span', { clase: 'tenue' }, `${t.origen} → ${t.destino}`)) },
      { titulo: 'Salida', valor: t => Formato.fechaHora(t.fechaHoraSalida), clase: 'nowrap' },
      { titulo: 'Llegada', valor: t => Formato.fechaHora(t.fechaHoraLlegada), clase: 'nowrap' },
      { titulo: 'Vehículo', valor: t => t.placa },
      { titulo: 'Conductor', valor: t => t.conductor },
      { titulo: 'Estado', valor: t => insigniaEstadoViaje(t.estado) }
    ];

    const completados = historial.filter(t => t.estado === 'Completado').length;

    contenedor.replaceChildren(
      volver,
      this.encabezado(empleado.nombreCompleto, `Cédula ${empleado.cedula}${empleado.departamento ? ` · ${empleado.departamento}` : ''}`),
      h('section', { clase: 'tarjeta resumen-viaje' },
        h('div', { clase: 'datos' },
          this.dato('Tipo', insigniaTipoEmpleado(empleado.tipo)),
          empleado.tipo === 'Pasajero'
            ? this.dato('Punto de recogida', empleado.puntoRecogida ?? '—')
            : this.dato('Licencia', empleado.licenciaConducir ?? '—'),
          this.dato('Teléfono', empleado.telefono ?? '—'),
          this.dato('Correo', empleado.correo ?? '—'),
          this.dato('Viajes registrados', String(historial.length)),
          this.dato('Viajes completados', String(completados)))),
      h('section', { clase: 'tarjeta' },
        h('div', { clase: 'titulo-seccion' },
          h('h2', {}, empleado.tipo === 'Conductor' ? 'Viajes asignados como conductor' : 'Historial de traslados')),
        historial.length === 0
          ? this.mensajeVacio('Este empleado todavía no tiene viajes.')
          : new Tabla(columnas, historial).elemento));
  }

  private dato(etiqueta: string, valor: Node | string): HTMLElement {
    return h('div', { clase: 'dato' }, h('span', { clase: 'etiqueta' }, etiqueta), h('span', { clase: 'valor' }, valor));
  }
}
