// Servidor del cliente web: entrega los archivos de la carpeta "public"
// (index.html, estilos y el JavaScript que genera TypeScript en public/js)
// y reenvía a la API las solicitudes que empiezan con /api (puerta de enlace).
// Así el navegador habla con una sola dirección, también en GitHub Codespaces.
// Solo usa módulos de Node.js, sin dependencias externas.
import { createServer, request } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const puerto = Number(process.env.PORT ?? 5173);
const urlApi = new URL(process.env.API_URL ?? 'http://localhost:5180');
const raiz = resolve(fileURLToPath(new URL('./public', import.meta.url)));

const tiposMime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

/** Reenvía la solicitud a la API y devuelve su respuesta tal cual (estado, encabezados y cuerpo). */
function reenviarALaApi(solicitud, respuesta) {
  const encabezados = { ...solicitud.headers, host: urlApi.host };
  delete encabezados.origin;
  delete encabezados.referer;

  const haciaApi = request({
    protocol: urlApi.protocol,
    hostname: urlApi.hostname,
    port: urlApi.port,
    method: solicitud.method,
    path: solicitud.url,
    headers: encabezados
  }, respuestaApi => {
    respuesta.writeHead(respuestaApi.statusCode ?? 502, respuestaApi.headers);
    respuestaApi.pipe(respuesta);
  });

  // La API no está en ejecución: se responde con el mismo formato de error que usa la API
  haciaApi.on('error', () => {
    if (respuesta.headersSent) return respuesta.destroy();
    respuesta.writeHead(502, { 'Content-Type': 'application/problem+json; charset=utf-8' }).end(JSON.stringify({
      status: 502,
      title: 'API no disponible',
      detail: `No se pudo conectar con la API (${urlApi.origin}). Verifique que esté en ejecución.`
    }));
  });

  solicitud.pipe(haciaApi);
}

async function existeArchivo(ruta) {
  try {
    return (await stat(ruta)).isFile();
  } catch {
    return false;
  }
}

const servidor = createServer(async (solicitud, respuesta) => {
  try {
    const { pathname } = new URL(solicitud.url ?? '/', `http://${solicitud.headers.host ?? 'localhost'}`);

    if (pathname === '/api' || pathname.startsWith('/api/')) {
      reenviarALaApi(solicitud, respuesta);
      return;
    }

    // Se resuelve la ruta dentro de "public" (no se permite salir de la carpeta con "..")
    let archivo = normalize(join(raiz, decodeURIComponent(pathname)));
    if (archivo !== raiz && !archivo.startsWith(raiz + sep)) {
      respuesta.writeHead(403).end('Acceso denegado');
      return;
    }

    // "/" y cualquier ruta que no sea un archivo devuelven index.html
    if (!(await existeArchivo(archivo)))
      archivo = join(raiz, 'index.html');

    const contenido = await readFile(archivo);
    respuesta.writeHead(200, {
      'Content-Type': tiposMime[extname(archivo).toLowerCase()] ?? 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    respuesta.end(contenido);
  } catch (error) {
    respuesta.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Error interno del servidor');
    console.error(error);
  }
});

servidor.on('error', error => {
  if (error.code === 'EADDRINUSE')
    console.error(`El puerto ${puerto} ya está en uso. Cierre la otra aplicación o use otro puerto (PORT).`);
  else
    console.error(error);
  process.exit(1);
});

servidor.listen(puerto, () => {
  console.log(`Cliente web de Transporte Empresarial en http://localhost:${puerto}`);
  console.log(`Las solicitudes /api se reenvían a ${urlApi.origin}: la API debe estar en ejecución.`);
});
