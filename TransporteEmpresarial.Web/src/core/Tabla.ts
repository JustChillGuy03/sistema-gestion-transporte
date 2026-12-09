import { h, type Hijo } from './Dom.js';

export interface Columna<T> {
  titulo: string;
  valor: (fila: T) => Hijo;
  clase?: string;
}

/**
 * Tabla genérica: recibe las columnas (qué mostrar de cada fila) y las filas.
 * Opcionalmente agrega una última columna con los botones de acción de cada fila.
 */
export class Tabla<T> {
  readonly elemento: HTMLElement;

  constructor(columnas: Columna<T>[], filas: T[], acciones?: (fila: T) => HTMLElement[]) {
    const encabezados = columnas.map(c => h('th', { clase: c.clase }, c.titulo));
    if (acciones) encabezados.push(h('th', { clase: 'acciones' }, 'Acciones'));

    const cuerpo = filas.map(fila => {
      const celdas = columnas.map(c => h('td', { clase: c.clase, 'data-titulo': c.titulo }, c.valor(fila)));
      if (acciones) celdas.push(h('td', { clase: 'acciones' }, h('div', { clase: 'grupo-botones' }, ...acciones(fila))));
      return h('tr', {}, ...celdas);
    });

    this.elemento = h('div', { clase: 'tabla-contenedor' },
      h('table', { clase: 'tabla' },
        h('thead', {}, h('tr', {}, ...encabezados)),
        h('tbody', {}, ...cuerpo)));
  }
}
