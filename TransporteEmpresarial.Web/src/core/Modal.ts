import { h } from './Dom.js';

export interface BotonModal {
  texto: string;
  clase?: string;
  alPulsar: () => void | Promise<void>;
}

/**
 * Ventana modal basada en el elemento <dialog> del navegador.
 * Se usa para los formularios, las confirmaciones y las consultas rápidas.
 */
export class Modal {
  private readonly dialogo: HTMLDialogElement;
  private readonly pie: HTMLElement;
  private alCerrarCallback: (() => void) | null = null;

  constructor(titulo: string, contenido: HTMLElement, amplio = false) {
    this.pie = h('footer', { clase: 'modal-pie' });

    this.dialogo = h('dialog', { clase: amplio ? 'modal amplio' : 'modal' },
      h('header', { clase: 'modal-encabezado' },
        h('h2', {}, titulo),
        h('button', { type: 'button', clase: 'cerrar-modal', title: 'Cerrar', onClick: () => this.cerrar() }, '×')),
      h('div', { clase: 'modal-cuerpo' }, contenido),
      this.pie);

    // Al cerrarse (botón, tecla Esc o código) se quita del documento
    this.dialogo.addEventListener('close', () => {
      this.dialogo.remove();
      this.alCerrarCallback?.();
    });
  }

  /** Agrega un botón al pie. Mientras la acción asíncrona se ejecuta, los botones se desactivan. */
  agregarBoton(boton: BotonModal): HTMLButtonElement {
    const elemento = h('button', { type: 'button', clase: `boton ${boton.clase ?? 'primario'}` }, boton.texto);

    elemento.addEventListener('click', async () => {
      const botones = Array.from(this.pie.querySelectorAll('button'));
      botones.forEach(b => (b.disabled = true));
      try {
        await boton.alPulsar();
      } finally {
        botones.forEach(b => (b.disabled = false));
      }
    });

    this.pie.append(elemento);
    return elemento;
  }

  alCerrar(callback: () => void): this {
    this.alCerrarCallback = callback;
    return this;
  }

  abrir(): this {
    document.body.append(this.dialogo);
    this.dialogo.showModal();
    return this;
  }

  cerrar(): void {
    if (this.dialogo.open) this.dialogo.close();
  }

  /** Pide confirmación antes de una acción. Devuelve true si el usuario acepta. */
  static confirmar(titulo: string, mensaje: string, textoAceptar = 'Aceptar'): Promise<boolean> {
    return new Promise(resolver => {
      let aceptado = false;
      const modal = new Modal(titulo, h('p', { clase: 'texto-confirmacion' }, mensaje));

      modal.agregarBoton({ texto: 'Cancelar', clase: 'secundario', alPulsar: () => modal.cerrar() });
      modal.agregarBoton({
        texto: textoAceptar, clase: 'peligro',
        alPulsar: () => { aceptado = true; modal.cerrar(); }
      });

      modal.alCerrar(() => resolver(aceptado)).abrir();
    });
  }
}
