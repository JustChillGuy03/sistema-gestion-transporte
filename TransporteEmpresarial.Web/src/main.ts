import { configuracion } from './configuracion.js';
import { ApiClient } from './core/ApiClient.js';
import type { ContextoApp } from './core/ContextoApp.js';
import { Notificador } from './core/Notificador.js';
import { Router } from './core/Router.js';
import { EmpleadosPage } from './pages/EmpleadosPage.js';
import { HistorialEmpleadoPage } from './pages/HistorialEmpleadoPage.js';
import { InicioPage } from './pages/InicioPage.js';
import { RutasPage } from './pages/RutasPage.js';
import { VehiculosPage } from './pages/VehiculosPage.js';
import { ViajeDetallePage } from './pages/ViajeDetallePage.js';
import { ViajesPage } from './pages/ViajesPage.js';
import { EmpleadoService } from './services/EmpleadoService.js';
import { RutaService } from './services/RutaService.js';
import { VehiculoService } from './services/VehiculoService.js';
import { ViajeService } from './services/ViajeService.js';

// Dirección de la API (se cambia en configuracion.ts)
const urlApi = configuracion.urlApi;

// Composición de dependencias: un solo cliente HTTP y una instancia de cada servicio
const api = new ApiClient(urlApi);
const contexto: ContextoApp = {
  servicios: {
    rutas: new RutaService(api),
    vehiculos: new VehiculoService(api),
    empleados: new EmpleadoService(api),
    viajes: new ViajeService(api)
  },
  notificador: new Notificador(document.getElementById('notificaciones')!)
};

const contenido = document.getElementById('contenido')!;

const router = new Router(contenido, '/inicio', pagina => {
  document.title = `${pagina.titulo} · Transporte Empresarial`;

  // Marca en el menú la sección de la página actual
  document.querySelectorAll<HTMLAnchorElement>('.menu a').forEach(enlace =>
    enlace.classList.toggle('activo', enlace.dataset.seccion === pagina.seccion));

  document.body.classList.remove('menu-abierto');
});

router
  .registrar('/inicio', () => new InicioPage(contexto))
  .registrar('/viajes', () => new ViajesPage(contexto))
  .registrar('/viajes/:id', p => new ViajeDetallePage(contexto, Number(p.id)))
  .registrar('/rutas', () => new RutasPage(contexto))
  .registrar('/vehiculos', () => new VehiculosPage(contexto))
  .registrar('/empleados', () => new EmpleadosPage(contexto))
  .registrar('/empleados/:id/historial', p => new HistorialEmpleadoPage(contexto, Number(p.id)))
  .iniciar();

// Menú en pantallas pequeñas
document.getElementById('boton-menu')!.addEventListener('click', () => document.body.classList.toggle('menu-abierto'));

// Indicador de conexión con la API en el pie del menú
const estadoApi = document.getElementById('estado-api')!;
estadoApi.title = urlApi;
contexto.servicios.rutas.obtenerTodos()
  .then(() => {
    estadoApi.classList.add('conectada');
    estadoApi.lastElementChild!.textContent = 'API conectada';
  })
  .catch(() => {
    estadoApi.classList.add('desconectada');
    estadoApi.lastElementChild!.textContent = 'API sin conexión';
  });
