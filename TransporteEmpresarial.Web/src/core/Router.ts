import type { BasePage } from './BasePage.js';
import { h } from './Dom.js';

export type FabricaPagina = (parametros: Record<string, string>) => BasePage;

interface RutaRegistrada {
  patron: RegExp;
  claves: string[];
  fabrica: FabricaPagina;
}

/**
 * Navegación de una sola página con el hash de la URL (#/viajes, #/viajes/5...).
 * Cada ruta se registra con una plantilla ("/viajes/:id") y la fábrica de su página.
 */
export class Router {
  private readonly rutas: RutaRegistrada[] = [];
  private readonly contenedor: HTMLElement;
  private readonly rutaInicial: string;
  private readonly alCambiarPagina: (pagina: BasePage) => void;

  constructor(contenedor: HTMLElement, rutaInicial: string, alCambiarPagina: (pagina: BasePage) => void) {
    this.contenedor = contenedor;
    this.rutaInicial = rutaInicial;
    this.alCambiarPagina = alCambiarPagina;
  }

  registrar(plantilla: string, fabrica: FabricaPagina): this {
    const claves: string[] = [];
    const expresion = plantilla.replace(/:(\w+)/g, (_, clave: string) => {
      claves.push(clave);
      return '([^/]+)';
    });

    this.rutas.push({ patron: new RegExp(`^${expresion}$`), claves, fabrica });
    return this;
  }

  iniciar(): void {
    window.addEventListener('hashchange', () => void this.resolver());
    void this.resolver();
  }

  private async resolver(): Promise<void> {
    const ruta = window.location.hash.slice(1) || this.rutaInicial;

    for (const registrada of this.rutas) {
      const coincidencia = registrada.patron.exec(ruta);
      if (!coincidencia) continue;

      const parametros: Record<string, string> = {};
      registrada.claves.forEach((clave, i) => (parametros[clave] = decodeURIComponent(coincidencia[i + 1])));

      // Cada página se dibuja en su propio contenedor: si el usuario cambia de página
      // antes de que termine de cargar, la anterior ya no se ve
      const pagina = registrada.fabrica(parametros);
      const vista = h('div', { clase: 'vista' });
      this.contenedor.replaceChildren(vista);
      this.alCambiarPagina(pagina);
      window.scrollTo(0, 0);

      try {
        await pagina.renderizar(vista);
      } catch (error) {
        vista.append(h('div', { clase: 'error-carga', role: 'alert' },
          error instanceof Error ? error.message : 'No se pudo mostrar la página.'));
      }
      return;
    }

    // Ruta desconocida: se vuelve al inicio
    window.location.hash = `#${this.rutaInicial}`;
  }
}
