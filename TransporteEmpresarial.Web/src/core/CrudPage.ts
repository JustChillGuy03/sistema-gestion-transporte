import type { BaseService } from '../services/BaseService.js';
import { ApiError, mensajeDeError } from './ApiError.js';
import { BasePage } from './BasePage.js';
import { boton, h } from './Dom.js';
import { Formulario, type CampoFormulario, type ValoresFormulario } from './Formulario.js';
import { Modal } from './Modal.js';
import { Tabla, type Columna } from './Tabla.js';

export interface NombreEntidad {
  singular: string;
  plural: string;
  femenino: boolean;
}

/**
 * Página de mantenimiento (listar, registrar, editar y eliminar) de una entidad.
 * Define el flujo completo una sola vez (patrón Template Method, igual que BaseService en la API);
 * cada página concreta solo indica sus columnas, sus campos y cómo arma los DTOs.
 */
export abstract class CrudPage<TModel extends { id: number }, TDtoAdd, TDtoUpdate> extends BasePage {
  private contenedorLista: HTMLElement | null = null;

  // ---------------- Lo que define cada página ----------------
  protected abstract get entidad(): NombreEntidad;
  protected abstract get servicio(): BaseService<TModel, TDtoAdd, TDtoUpdate>;
  protected abstract columnas(): Columna<TModel>[];
  protected abstract camposFormulario(modelo?: TModel): CampoFormulario[] | Promise<CampoFormulario[]>;
  protected abstract valoresDe(modelo: TModel): ValoresFormulario;
  protected abstract crearDtoAdd(valores: ValoresFormulario): TDtoAdd;
  protected abstract crearDtoUpdate(valores: ValoresFormulario, modelo: TModel): TDtoUpdate;
  protected abstract descripcionDe(modelo: TModel): string;

  // ---------------- Puntos que una página puede cambiar (opcionales) ----------------
  protected descripcion(): string {
    return '';
  }

  protected cargarDatos(): Promise<TModel[]> {
    return this.servicio.obtenerTodos();
  }

  protected textoBotonNuevo(): string {
    return `${this.entidad.femenino ? 'Nueva' : 'Nuevo'} ${this.entidad.singular}`;
  }

  protected textoBotonEditar(): string {
    return 'Editar';
  }

  protected puedeEditar(_modelo: TModel): boolean {
    return true;
  }

  protected puedeEliminar(_modelo: TModel): boolean {
    return true;
  }

  protected accionesExtra(_modelo: TModel): HTMLElement[] {
    return [];
  }

  protected accionesEncabezado(): HTMLElement[] {
    return [];
  }

  protected filtros(): HTMLElement | null {
    return null;
  }

  // ---------------- Flujo común ----------------

  async renderizar(contenedor: HTMLElement): Promise<void> {
    const botonNuevo = boton(`+ ${this.textoBotonNuevo()}`, () => this.abrirFormulario());

    contenedor.append(this.encabezado(this.titulo, this.descripcion(), ...this.accionesEncabezado(), botonNuevo));

    const filtros = this.filtros();
    if (filtros) contenedor.append(filtros);

    this.contenedorLista = h('section', { clase: 'tarjeta' });
    contenedor.append(this.contenedorLista);

    await this.recargar();
  }

  /** Vuelve a consultar la API y redibuja la tabla. */
  protected async recargar(): Promise<void> {
    const lista = this.contenedorLista;
    if (!lista) return;

    lista.replaceChildren(this.indicadorCarga());
    try {
      const datos = await this.cargarDatos();
      lista.replaceChildren(datos.length === 0
        ? this.mensajeVacio(`No hay ${this.entidad.plural} para mostrar.`)
        : new Tabla(this.columnas(), datos, modelo => this.accionesDeFila(modelo)).elemento);
    } catch (error) {
      lista.replaceChildren(this.mensajeError(error));
    }
  }

  private accionesDeFila(modelo: TModel): HTMLElement[] {
    const acciones = [...this.accionesExtra(modelo)];

    if (this.puedeEditar(modelo))
      acciones.push(boton(this.textoBotonEditar(), () => this.abrirFormulario(modelo), 'secundario pequeno'));

    if (this.puedeEliminar(modelo))
      acciones.push(boton('Eliminar', () => this.eliminar(modelo), 'peligro pequeno'));

    return acciones;
  }

  /** Abre el formulario para registrar (sin modelo) o editar (con modelo). */
  protected async abrirFormulario(modelo?: TModel): Promise<void> {
    let campos: CampoFormulario[];
    try {
      campos = await this.camposFormulario(modelo);
    } catch (error) {
      this.notificador.error(error);
      return;
    }

    const formulario = new Formulario(campos, modelo ? this.valoresDe(modelo) : {});
    const titulo = modelo ? `${this.textoBotonEditar()} ${this.entidad.singular}` : this.textoBotonNuevo();
    const modal = new Modal(titulo, formulario.elemento);

    const guardar = async (): Promise<void> => {
      formulario.limpiarErrores();
      try {
        const valores = formulario.obtenerValores();
        if (modelo)
          await this.servicio.actualizar(modelo.id, this.crearDtoUpdate(valores, modelo));
        else
          await this.servicio.registrar(this.crearDtoAdd(valores));

        modal.cerrar();
        const articulo = this.entidad.femenino ? 'La' : 'El';
        this.notificador.exito(`${articulo} ${this.entidad.singular} se ${modelo ? 'actualizó' : 'registró'} correctamente.`);
        await this.recargar();
      } catch (error) {
        // 400: errores por campo; 409: regla de negocio (placa repetida, cruce de horario...)
        formulario.mostrarErrores(error instanceof ApiError ? error.errores : {}, mensajeDeError(error));
      }
    };

    formulario.alEnviar = () => void guardar();
    modal.agregarBoton({ texto: 'Cancelar', clase: 'secundario', alPulsar: () => modal.cerrar() });
    modal.agregarBoton({ texto: 'Guardar', alPulsar: guardar });
    modal.abrir();
    formulario.enfocarPrimerCampo();
  }

  protected async eliminar(modelo: TModel): Promise<void> {
    const articulo = this.entidad.femenino ? 'la' : 'el';
    const confirmado = await Modal.confirmar(
      `Eliminar ${this.entidad.singular}`,
      `¿Desea eliminar ${articulo} ${this.entidad.singular} "${this.descripcionDe(modelo)}"?`,
      'Eliminar');

    if (!confirmado) return;

    try {
      await this.servicio.eliminar(modelo.id);
      this.notificador.exito(`${articulo === 'la' ? 'La' : 'El'} ${this.entidad.singular} se eliminó correctamente.`);
      await this.recargar();
    } catch (error) {
      this.notificador.error(error);
    }
  }
}
