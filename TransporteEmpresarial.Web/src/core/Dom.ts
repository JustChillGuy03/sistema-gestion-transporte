/**
 * Utilidades para construir la interfaz con el DOM sin usar innerHTML
 * (el texto siempre se agrega como nodo de texto, así no se interpreta como HTML).
 */
export type Hijo = Node | string | number | null | undefined | false;
export type Propiedades = Record<string, unknown>;

/**
 * Crea un elemento HTML.
 *  - "clase" asigna className.
 *  - Las propiedades que empiezan con "on" y son funciones se registran como eventos (onClick -> click).
 *  - El resto se asigna como propiedad del elemento o, si no existe, como atributo.
 */
export function h<K extends keyof HTMLElementTagNameMap>(
  etiqueta: K,
  propiedades: Propiedades = {},
  ...hijos: Hijo[]
): HTMLElementTagNameMap[K] {
  const elemento = document.createElement(etiqueta);

  for (const [clave, valor] of Object.entries(propiedades)) {
    if (valor === undefined || valor === null || valor === false) continue;

    if (clave === 'clase') {
      elemento.className = String(valor);
    } else if (clave.startsWith('on') && typeof valor === 'function') {
      elemento.addEventListener(clave.slice(2).toLowerCase(), valor as EventListener);
    } else if (clave in elemento) {
      (elemento as unknown as Record<string, unknown>)[clave] = valor;
    } else {
      elemento.setAttribute(clave, String(valor));
    }
  }

  agregarHijos(elemento, hijos);
  return elemento;
}

export function agregarHijos(padre: HTMLElement, hijos: Hijo[]): void {
  for (const hijo of hijos) {
    if (hijo === null || hijo === undefined || hijo === false) continue;
    padre.append(typeof hijo === 'number' ? String(hijo) : hijo);
  }
}

/** Botón con el estilo de la aplicación. */
export function boton(texto: string, alPulsar: () => void, clase = 'primario', titulo?: string): HTMLButtonElement {
  return h('button', { type: 'button', clase: `boton ${clase}`, onClick: alPulsar, title: titulo }, texto);
}

/** Etiqueta de color para mostrar estados y tipos. */
export function insignia(texto: string, variante: string): HTMLSpanElement {
  return h('span', { clase: `insignia ${variante}` }, texto);
}
