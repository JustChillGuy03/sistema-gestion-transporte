import { mensajeDeError } from './ApiError.js';
import type { ContextoApp, Servicios } from './ContextoApp.js';
import { h } from './Dom.js';
import type { Notificador } from './Notificador.js';

/**
 * Base de todas las páginas del cliente web. Cada página define su título
 * y cómo se dibuja (renderizar); esta clase aporta las piezas comunes.
 */
export abstract class BasePage {
  protected readonly contexto: ContextoApp;

  constructor(contexto: ContextoApp) {
    this.contexto = contexto;
  }

  /** Título de la página (encabezado y pestaña del navegador). */
  abstract get titulo(): string;

  /** Opción del menú lateral que queda marcada mientras se muestra la página. */
  abstract get seccion(): string;

  /** Dibuja la página dentro del contenedor. */
  abstract renderizar(contenedor: HTMLElement): Promise<void>;

  protected get servicios(): Servicios {
    return this.contexto.servicios;
  }

  protected get notificador(): Notificador {
    return this.contexto.notificador;
  }

  protected navegar(ruta: string): void {
    window.location.hash = `#${ruta}`;
  }

  protected encabezado(titulo: string, descripcion: string, ...acciones: HTMLElement[]): HTMLElement {
    return h('div', { clase: 'encabezado-pagina' },
      h('div', {},
        h('h1', {}, titulo),
        descripcion ? h('p', { clase: 'descripcion' }, descripcion) : null),
      acciones.length > 0 ? h('div', { clase: 'grupo-botones' }, ...acciones) : null);
  }

  protected indicadorCarga(texto = 'Cargando...'): HTMLElement {
    return h('div', { clase: 'cargando' }, h('span', { clase: 'girando' }), texto);
  }

  protected mensajeVacio(texto: string): HTMLElement {
    return h('div', { clase: 'vacio' }, texto);
  }

  protected mensajeError(error: unknown): HTMLElement {
    return h('div', { clase: 'error-carga', role: 'alert' },
      h('strong', {}, 'No se pudieron cargar los datos. '),
      mensajeDeError(error));
  }
}
