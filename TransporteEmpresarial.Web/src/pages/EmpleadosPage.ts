import type { ContextoApp } from '../core/ContextoApp.js';
import { CrudPage, type NombreEntidad } from '../core/CrudPage.js';
import { boton, h } from '../core/Dom.js';
import type { CampoFormulario, ValoresFormulario } from '../core/Formulario.js';
import type { Columna } from '../core/Tabla.js';
import type { EmpleadoDtoAdd, EmpleadoDtoUpdate, EmpleadoModel } from '../models/Empleado.js';
import { TiposEmpleado, opcionesDe, type TipoEmpleado } from '../models/Enums.js';
import type { EmpleadoService } from '../services/EmpleadoService.js';
import { insigniaTipoEmpleado } from '../utils/Insignias.js';

export class EmpleadosPage extends CrudPage<EmpleadoModel, EmpleadoDtoAdd, EmpleadoDtoUpdate> {
  // Filtro de la lista: todos, solo pasajeros o solo conductores
  private filtroTipo: TipoEmpleado | null = null;

  constructor(contexto: ContextoApp) {
    super(contexto);
  }

  get titulo(): string { return 'Empleados'; }
  get seccion(): string { return 'empleados'; }

  protected get entidad(): NombreEntidad {
    return { singular: 'empleado', plural: 'empleados', femenino: false };
  }

  protected get servicio(): EmpleadoService {
    return this.servicios.empleados;
  }

  protected override descripcion(): string {
    return 'Colaboradores que usan el transporte (pasajeros) y personal operativo asignable a los viajes (conductores).';
  }

  protected override cargarDatos(): Promise<EmpleadoModel[]> {
    return this.filtroTipo ? this.servicio.obtenerTodos(this.filtroTipo) : this.servicio.obtenerTodos();
  }

  protected override filtros(): HTMLElement {
    const select = h('select', { id: 'filtro-tipo' },
      h('option', { value: '' }, 'Todos'),
      h('option', { value: 'Pasajero' }, 'Pasajeros'),
      h('option', { value: 'Conductor' }, 'Conductores'));

    select.addEventListener('change', () => {
      this.filtroTipo = (select.value || null) as TipoEmpleado | null;
      void this.recargar();
    });

    return h('div', { clase: 'barra-filtros' }, h('label', { for: 'filtro-tipo' }, 'Tipo de empleado'), select);
  }

  protected columnas(): Columna<EmpleadoModel>[] {
    return [
      { titulo: 'Cédula', valor: e => e.cedula, clase: 'nowrap' },
      { titulo: 'Nombre', valor: e => h('strong', {}, e.nombreCompleto) },
      { titulo: 'Tipo', valor: e => insigniaTipoEmpleado(e.tipo) },
      { titulo: 'Departamento', valor: e => e.departamento ?? '—' },
      {
        titulo: 'Contacto',
        valor: e => h('div', { clase: 'apilado' }, e.telefono ?? '', e.correo ? h('span', { clase: 'tenue' }, e.correo) : null)
      },
      {
        titulo: 'Recogida / Licencia',
        valor: e => e.tipo === 'Pasajero' ? (e.puntoRecogida ?? '—') : `Licencia ${e.licenciaConducir ?? '—'}`
      }
    ];
  }

  protected camposFormulario(empleado?: EmpleadoModel): CampoFormulario[] {
    // Al editar, el tipo ya no cambia: se usa el del empleado
    const tipoDe = (valores: ValoresFormulario) => empleado?.tipo ?? valores.tipo;

    const campos: CampoFormulario[] = [];
    if (!empleado)
      campos.push({ nombre: 'tipo', etiqueta: 'Tipo de empleado', tipo: 'seleccion', requerido: true, opciones: opcionesDe(TiposEmpleado), anchoCompleto: true });

    campos.push(
      { nombre: 'cedula', etiqueta: 'Cédula', tipo: 'texto', requerido: true, placeholder: '001-0000000-0' },
      { nombre: 'departamento', etiqueta: 'Departamento', tipo: 'texto' },
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto', requerido: true },
      { nombre: 'apellido', etiqueta: 'Apellido', tipo: 'texto', requerido: true },
      { nombre: 'telefono', etiqueta: 'Teléfono', tipo: 'telefono', placeholder: '809-555-0000' },
      { nombre: 'correo', etiqueta: 'Correo', tipo: 'correo', placeholder: 'usuario@empresa.com' },
      {
        nombre: 'puntoRecogida', etiqueta: 'Punto de recogida', tipo: 'texto', requerido: true, anchoCompleto: true,
        ayuda: 'Lugar donde el transporte recoge al pasajero.',
        visibleSi: v => tipoDe(v) === 'Pasajero'
      },
      {
        nombre: 'licenciaConducir', etiqueta: 'Licencia de conducir', tipo: 'texto', requerido: true, anchoCompleto: true,
        visibleSi: v => tipoDe(v) === 'Conductor'
      });

    return campos;
  }

  protected valoresDe(e: EmpleadoModel): ValoresFormulario {
    return {
      cedula: e.cedula, nombre: e.nombre, apellido: e.apellido, telefono: e.telefono, correo: e.correo,
      departamento: e.departamento, puntoRecogida: e.puntoRecogida, licenciaConducir: e.licenciaConducir
    };
  }

  protected crearDtoUpdate(valores: ValoresFormulario): EmpleadoDtoUpdate {
    return {
      cedula: valores.cedula as string | null,
      nombre: valores.nombre as string | null,
      apellido: valores.apellido as string | null,
      telefono: valores.telefono as string | null,
      correo: valores.correo as string | null,
      departamento: valores.departamento as string | null,
      puntoRecogida: valores.puntoRecogida as string | null,
      licenciaConducir: valores.licenciaConducir as string | null
    };
  }

  protected crearDtoAdd(valores: ValoresFormulario): EmpleadoDtoAdd {
    return { ...this.crearDtoUpdate(valores), tipo: valores.tipo as TipoEmpleado | null };
  }

  protected descripcionDe(e: EmpleadoModel): string {
    return e.nombreCompleto;
  }

  protected override accionesExtra(e: EmpleadoModel): HTMLElement[] {
    return [boton('Historial', () => this.navegar(`/empleados/${e.id}/historial`), 'secundario pequeno', 'Traslados y viajes del empleado')];
  }
}
