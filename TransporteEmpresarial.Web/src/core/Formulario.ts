import { h } from './Dom.js';

export type TipoCampo = 'texto' | 'correo' | 'telefono' | 'numero' | 'fecha' | 'fechaHora' | 'seleccion' | 'lista';
export type ValorCampo = string | number | string[] | null;
export type ValoresFormulario = Record<string, ValorCampo>;

export interface OpcionCampo {
  valor: string | number;
  texto: string;
}

/**
 * Definición de un campo. "nombre" es la propiedad del DTO que se envía a la API
 * (en camelCase); con él se ubican también los errores que devuelve la API para ese campo.
 */
export interface CampoFormulario {
  nombre: string;
  etiqueta: string;
  tipo: TipoCampo;
  requerido?: boolean;
  ayuda?: string;
  placeholder?: string;
  opciones?: OpcionCampo[];
  numerico?: boolean;          // seleccion cuyo valor es un id (número)
  min?: number;
  max?: number;
  anchoCompleto?: boolean;
  visibleSi?: (valores: ValoresFormulario) => boolean;
}

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/**
 * Construye un formulario a partir de la definición de sus campos, lee los valores
 * con el tipo correcto y muestra debajo de cada campo los errores de validación de la API.
 */
export class Formulario {
  readonly elemento: HTMLFormElement;
  alEnviar: (() => void) | null = null;

  private readonly campos: CampoFormulario[];
  private readonly controles = new Map<string, Control>();
  private readonly grupos = new Map<string, HTMLElement>();
  private readonly mensajes = new Map<string, HTMLElement>();
  private readonly errorGeneral: HTMLElement;

  constructor(campos: CampoFormulario[], valoresIniciales: ValoresFormulario = {}) {
    this.campos = campos;
    this.errorGeneral = h('div', { clase: 'error-general', hidden: true, role: 'alert' });
    this.elemento = h('form', { clase: 'formulario', noValidate: true }, this.errorGeneral);

    for (const campo of campos)
      this.elemento.append(this.crearGrupo(campo, valoresIniciales[campo.nombre] ?? null));

    // Los botones visibles están en el pie del modal; este botón oculto permite enviar con Enter
    this.elemento.append(h('button', { type: 'submit', hidden: true, tabIndex: -1 }));

    // Enter envía el formulario; los cambios actualizan los campos que dependen de otros
    this.elemento.addEventListener('submit', evento => {
      evento.preventDefault();
      this.alEnviar?.();
    });
    this.elemento.addEventListener('change', () => this.aplicarVisibilidad());
    this.aplicarVisibilidad();
  }

  /** Valores con su tipo: texto vacío -> null, números como number, listas como string[]. */
  obtenerValores(): ValoresFormulario {
    const valores: ValoresFormulario = {};
    for (const campo of this.campos)
      valores[campo.nombre] = this.leerControl(campo);

    // Los campos ocultos no se envían
    for (const campo of this.campos)
      if (campo.visibleSi && !campo.visibleSi(valores))
        valores[campo.nombre] = campo.tipo === 'lista' ? [] : null;

    return valores;
  }

  /**
   * Muestra los errores agrupados por campo que devuelve la API (claves "Nombre", "Placa"...).
   * Los que no corresponden a un campo visible se muestran arriba, junto al mensaje general.
   */
  mostrarErrores(errores: Record<string, string[]>, mensajeGeneral?: string): void {
    this.limpiarErrores();
    const sinCampo: string[] = [];

    for (const [clave, lista] of Object.entries(errores)) {
      const nombre = this.buscarCampo(clave);
      const mensaje = nombre ? this.mensajes.get(nombre) : undefined;

      if (nombre && mensaje && !this.grupos.get(nombre)!.hidden) {
        mensaje.textContent = lista.join(' ');
        this.grupos.get(nombre)!.classList.add('con-error');
      } else {
        sinCampo.push(...lista);
      }
    }

    const general = [mensajeGeneral, ...sinCampo].filter((m): m is string => !!m);
    if (general.length > 0) {
      this.errorGeneral.replaceChildren(...general.map(m => h('p', {}, m)));
      this.errorGeneral.hidden = false;
    }

    // Lleva el foco al primer campo con error
    const primero = this.elemento.querySelector<HTMLElement>('.con-error input, .con-error select, .con-error textarea');
    primero?.focus();
  }

  limpiarErrores(): void {
    this.errorGeneral.hidden = true;
    this.errorGeneral.replaceChildren();
    for (const [nombre, mensaje] of this.mensajes) {
      mensaje.textContent = '';
      this.grupos.get(nombre)!.classList.remove('con-error');
    }
  }

  enfocarPrimerCampo(): void {
    const primero = this.campos.find(c => !this.grupos.get(c.nombre)!.hidden);
    if (primero) this.controles.get(primero.nombre)!.focus();
  }

  // ---------------- Construcción de cada campo ----------------

  private crearGrupo(campo: CampoFormulario, valorInicial: ValorCampo): HTMLElement {
    const id = `campo-${campo.nombre}`;
    const control = this.crearControl(campo, id, valorInicial);
    const mensaje = h('small', { clase: 'mensaje-error' });

    const grupo = h('div', { clase: campo.anchoCompleto || campo.tipo === 'lista' ? 'grupo completo' : 'grupo' },
      h('label', { for: id }, campo.etiqueta, campo.requerido ? h('span', { clase: 'requerido' }, ' *') : null),
      control,
      campo.ayuda ? h('small', { clase: 'ayuda' }, campo.ayuda) : null,
      mensaje);

    this.controles.set(campo.nombre, control);
    this.grupos.set(campo.nombre, grupo);
    this.mensajes.set(campo.nombre, mensaje);
    return grupo;
  }

  private crearControl(campo: CampoFormulario, id: string, valorInicial: ValorCampo): Control {
    if (campo.tipo === 'seleccion') {
      const select = h('select', { id, name: campo.nombre },
        h('option', { value: '' }, '— Seleccione —'),
        ...(campo.opciones ?? []).map(o => h('option', { value: String(o.valor) }, o.texto)));
      // El valor se asigna después de crear las opciones
      select.value = valorInicial === null ? '' : String(valorInicial);
      return select;
    }

    if (campo.tipo === 'lista') {
      const area = h('textarea', { id, name: campo.nombre, rows: 4, placeholder: campo.placeholder });
      area.value = Array.isArray(valorInicial) ? valorInicial.join('\n') : '';
      return area;
    }

    const tipos: Record<string, string> = {
      texto: 'text', correo: 'email', telefono: 'tel', numero: 'number', fecha: 'date', fechaHora: 'datetime-local'
    };

    const input = h('input', {
      id, name: campo.nombre, type: tipos[campo.tipo], placeholder: campo.placeholder,
      min: campo.min, max: campo.max, autocomplete: 'off'
    });
    input.value = valorInicial === null || Array.isArray(valorInicial) ? '' : String(valorInicial);
    return input;
  }

  private leerControl(campo: CampoFormulario): ValorCampo {
    const valor = this.controles.get(campo.nombre)!.value;

    switch (campo.tipo) {
      case 'lista':
        // Una parada por línea; las líneas vacías se ignoran
        return valor.split('\n').map(linea => linea.trim()).filter(linea => linea.length > 0);
      case 'numero':
        return valor.trim() === '' ? null : Number(valor);
      case 'seleccion':
        if (valor === '') return null;
        return campo.numerico ? Number(valor) : valor;
      default:
        return valor.trim() === '' ? null : valor;
    }
  }

  private aplicarVisibilidad(): void {
    const valores: ValoresFormulario = {};
    for (const campo of this.campos)
      valores[campo.nombre] = this.leerControl(campo);

    for (const campo of this.campos)
      if (campo.visibleSi)
        this.grupos.get(campo.nombre)!.hidden = !campo.visibleSi(valores);
  }

  // "ParadasIntermedias[1]" o "Nombre" -> nombre del campo en el formulario
  private buscarCampo(clave: string): string | undefined {
    const limpia = clave.replace(/^\$\./, '').replace(/\[.*?\]/g, '').split('.')[0].toLowerCase();
    return this.campos.find(c => c.nombre.toLowerCase() === limpia)?.nombre;
  }
}
