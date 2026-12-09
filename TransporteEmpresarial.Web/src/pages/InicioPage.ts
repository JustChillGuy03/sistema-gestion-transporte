import { BasePage } from '../core/BasePage.js';
import type { ContextoApp } from '../core/ContextoApp.js';
import { boton, h } from '../core/Dom.js';
import { Tabla, type Columna } from '../core/Tabla.js';
import type { ViajeModel } from '../models/Viaje.js';
import { Formato } from '../utils/Formato.js';
import { barraOcupacion, insigniaEstadoViaje } from '../utils/Insignias.js';

/**
 * Panel de inicio: resumen de la operación y próximos viajes.
 */
export class InicioPage extends BasePage {
  constructor(contexto: ContextoApp) {
    super(contexto);
  }

  get titulo(): string { return 'Inicio'; }
  get seccion(): string { return 'inicio'; }

  async renderizar(contenedor: HTMLElement): Promise<void> {
    contenedor.append(
      this.encabezado('Panel de transporte', 'Resumen de rutas, flotilla, personal y viajes de la empresa.',
        boton('+ Programar viaje', () => this.navegar('/viajes'))),
      this.indicadorCarga());

    try {
      const [rutas, vehiculos, empleados, viajes] = await Promise.all([
        this.servicios.rutas.obtenerTodos(),
        this.servicios.vehiculos.obtenerTodos(),
        this.servicios.empleados.obtenerTodos(),
        this.servicios.viajes.obtenerTodos()
      ]);

      const vigentes = viajes
        .filter(v => v.estado === 'Programado' || v.estado === 'EnCurso')
        .sort((a, b) => a.fechaHoraSalida.localeCompare(b.fechaHoraSalida));

      const conductores = empleados.filter(e => e.tipo === 'Conductor').length;

      contenedor.lastElementChild?.remove();
      contenedor.append(
        h('div', { clase: 'indicadores' },
          this.indicador('Rutas', rutas.length, 'trayectos activos', '/rutas'),
          this.indicador('Vehículos disponibles', vehiculos.filter(v => v.estado === 'Disponible').length,
            `de ${vehiculos.length} en la flotilla`, '/vehiculos'),
          this.indicador('Empleados', empleados.length,
            `${conductores} conductores · ${empleados.length - conductores} pasajeros`, '/empleados'),
          this.indicador('Viajes vigentes', vigentes.length,
            `${viajes.filter(v => v.estado === 'EnCurso').length} en curso`, '/viajes')),
        h('section', { clase: 'tarjeta' },
          h('div', { clase: 'titulo-seccion' }, h('h2', {}, 'Próximos viajes')),
          vigentes.length === 0
            ? this.mensajeVacio('No hay viajes programados ni en curso.')
            : new Tabla(this.columnas(), vigentes.slice(0, 8),
                v => [boton('Detalle', () => this.navegar(`/viajes/${v.id}`), 'secundario pequeno')]).elemento));
    } catch (error) {
      contenedor.lastElementChild?.remove();
      contenedor.append(this.mensajeError(error));
    }
  }

  private indicador(titulo: string, valor: number, detalle: string, ruta: string): HTMLElement {
    return h('a', { clase: 'indicador', href: `#${ruta}` },
      h('span', { clase: 'etiqueta' }, titulo),
      h('span', { clase: 'valor' }, String(valor)),
      h('span', { clase: 'detalle' }, detalle));
  }

  private columnas(): Columna<ViajeModel>[] {
    return [
      { titulo: 'Salida', valor: v => Formato.fechaHora(v.fechaHoraSalida), clase: 'nowrap' },
      { titulo: 'Ruta', valor: v => h('strong', {}, v.ruta) },
      { titulo: 'Vehículo', valor: v => v.placa },
      { titulo: 'Conductor', valor: v => v.conductor },
      { titulo: 'Ocupación', valor: v => barraOcupacion(v.pasajerosInscritos, v.capacidad) },
      { titulo: 'Estado', valor: v => insigniaEstadoViaje(v.estado) }
    ];
  }
}
