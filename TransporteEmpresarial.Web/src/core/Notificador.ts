import { mensajeDeError } from './ApiError.js';
import { h } from './Dom.js';

export type TipoNotificacion = 'exito' | 'error' | 'info';

/**
 * Muestra avisos breves en una esquina de la pantalla (operación realizada, error...).
 */
export class Notificador {
  private static readonly duracionPorDefecto = 4500;
  private static readonly maximoVisibles = 3;
  private readonly contenedor: HTMLElement;

  constructor(contenedor: HTMLElement) {
    this.contenedor = contenedor;
  }

  // Sobrecargas: solo el mensaje (informativo), mensaje y tipo, o además la duración
  mostrar(mensaje: string): void;
  mostrar(mensaje: string, tipo: TipoNotificacion): void;
  mostrar(mensaje: string, tipo: TipoNotificacion, duracionMs: number): void;
  mostrar(mensaje: string, tipo: TipoNotificacion = 'info', duracionMs = Notificador.duracionPorDefecto): void {
    const aviso = h('div', { clase: `aviso ${tipo}`, role: tipo === 'error' ? 'alert' : 'status' },
      h('span', {}, mensaje),
      h('button', { type: 'button', clase: 'cerrar-aviso', title: 'Cerrar', onClick: () => aviso.remove() }, '×'));

    // Si hay demasiados avisos en pantalla, se quita el más antiguo
    while (this.contenedor.childElementCount >= Notificador.maximoVisibles)
      this.contenedor.firstElementChild?.remove();

    this.contenedor.append(aviso);
    window.setTimeout(() => aviso.remove(), duracionMs);
  }

  exito(mensaje: string): void {
    this.mostrar(mensaje, 'exito');
  }

  error(error: unknown): void {
    this.mostrar(mensajeDeError(error), 'error', 7000);
  }
}
