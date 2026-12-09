import type { ContextoApp } from '../core/ContextoApp.js';
import { CrudPage, type NombreEntidad } from '../core/CrudPage.js';
import { boton, h } from '../core/Dom.js';
import { Formulario, type CampoFormulario, type ValoresFormulario } from '../core/Formulario.js';
import { Modal } from '../core/Modal.js';
import { Tabla, type Columna } from '../core/Tabla.js';
import { EstadosVehiculo, opcionesDe, type EstadoVehiculo } from '../models/Enums.js';
import type { VehiculoDtoAdd, VehiculoDtoUpdate, VehiculoModel } from '../models/Vehiculo.js';
import type { VehiculoService } from '../services/VehiculoService.js';
import { mensajeDeError } from '../core/ApiError.js';
import { Formato } from '../utils/Formato.js';
import { insigniaEstadoVehiculo } from '../utils/Insignias.js';

export class VehiculosPage extends CrudPage<VehiculoModel, VehiculoDtoAdd, VehiculoDtoUpdate> {
  constructor(contexto: ContextoApp) {
    super(contexto);
  }

  get titulo(): string { return 'Vehículos'; }
  get seccion(): string { return 'vehiculos'; }

  protected get entidad(): NombreEntidad {
    return { singular: 'vehículo', plural: 'vehículos', femenino: false };
  }

  protected get servicio(): VehiculoService {
    return this.servicios.vehiculos;
  }

  protected override descripcion(): string {
    return 'Flotilla de la empresa: capacidad de asientos y estado operativo de cada unidad.';
  }

  protected override accionesEncabezado(): HTMLElement[] {
    return [boton('Consultar disponibilidad', () => this.consultarDisponibilidad(), 'secundario')];
  }

  protected columnas(): Columna<VehiculoModel>[] {
    return [
      { titulo: 'Placa', valor: v => h('strong', {}, v.placa) },
      { titulo: 'Marca', valor: v => v.marca },
      { titulo: 'Modelo', valor: v => v.modelo },
      { titulo: 'Año', valor: v => v.anio },
      { titulo: 'Asientos', valor: v => v.capacidad, clase: 'numero' },
      { titulo: 'Estado', valor: v => insigniaEstadoVehiculo(v.estado) }
    ];
  }

  protected camposFormulario(vehiculo?: VehiculoModel): CampoFormulario[] {
    const campos: CampoFormulario[] = [
      { nombre: 'placa', etiqueta: 'Placa', tipo: 'texto', requerido: true, placeholder: 'I000101' },
      { nombre: 'marca', etiqueta: 'Marca', tipo: 'texto', requerido: true },
      { nombre: 'modelo', etiqueta: 'Modelo', tipo: 'texto', requerido: true },
      { nombre: 'anio', etiqueta: 'Año', tipo: 'numero', requerido: true, min: 1990, max: new Date().getFullYear() + 1 },
      { nombre: 'capacidad', etiqueta: 'Capacidad (asientos para pasajeros)', tipo: 'numero', requerido: true, min: 1, max: 60 }
    ];

    // Al registrar, el vehículo entra como Disponible; el estado solo se cambia al editar
    if (vehiculo)
      campos.push({ nombre: 'estado', etiqueta: 'Estado', tipo: 'seleccion', requerido: true, opciones: opcionesDe(EstadosVehiculo) });

    return campos;
  }

  protected valoresDe(v: VehiculoModel): ValoresFormulario {
    return { placa: v.placa, marca: v.marca, modelo: v.modelo, anio: v.anio, capacidad: v.capacidad, estado: v.estado };
  }

  protected crearDtoAdd(valores: ValoresFormulario): VehiculoDtoAdd {
    return {
      placa: valores.placa as string | null,
      marca: valores.marca as string | null,
      modelo: valores.modelo as string | null,
      anio: valores.anio as number | null,
      capacidad: valores.capacidad as number | null
    };
  }

  protected crearDtoUpdate(valores: ValoresFormulario): VehiculoDtoUpdate {
    return { ...this.crearDtoAdd(valores), estado: valores.estado as EstadoVehiculo | null };
  }

  protected descripcionDe(v: VehiculoModel): string {
    return `${v.placa} (${v.marca} ${v.modelo})`;
  }

  // Vehículos Disponibles sin viajes que se crucen con el horario indicado
  private consultarDisponibilidad(): void {
    const ahora = new Date();
    const enUnaHora = new Date(ahora.getTime() + 60 * 60 * 1000);

    const formulario = new Formulario([
      { nombre: 'desde', etiqueta: 'Desde', tipo: 'fechaHora', requerido: true },
      { nombre: 'hasta', etiqueta: 'Hasta', tipo: 'fechaHora', requerido: true }
    ], { desde: Formato.paraFechaHoraLocal(ahora), hasta: Formato.paraFechaHoraLocal(enUnaHora) });

    const resultado = h('div', { clase: 'resultado-consulta' });
    const modal = new Modal('Vehículos disponibles en un horario', h('div', {}, formulario.elemento, resultado), true);

    const consultar = async (): Promise<void> => {
      formulario.limpiarErrores();
      const { desde, hasta } = formulario.obtenerValores();
      if (!desde || !hasta) {
        formulario.mostrarErrores({}, 'Indique el inicio y el fin del horario.');
        return;
      }

      resultado.replaceChildren(this.indicadorCarga('Consultando...'));
      try {
        const vehiculos = await this.servicio.obtenerDisponibles(desde as string, hasta as string);
        resultado.replaceChildren(vehiculos.length === 0
          ? this.mensajeVacio('No hay vehículos libres en ese horario.')
          : new Tabla(this.columnas(), vehiculos).elemento);
      } catch (error) {
        resultado.replaceChildren();
        formulario.mostrarErrores({}, mensajeDeError(error));
      }
    };

    formulario.alEnviar = () => void consultar();
    modal.agregarBoton({ texto: 'Cerrar', clase: 'secundario', alPulsar: () => modal.cerrar() });
    modal.agregarBoton({ texto: 'Consultar', alPulsar: consultar });
    modal.abrir();
    void consultar();
  }
}
