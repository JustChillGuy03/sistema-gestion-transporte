// Servidor del cliente web: entrega los archivos de la carpeta "public"
// (index.html, estilos y el JavaScript que genera TypeScript en public/js).
// Solo usa módulos de Node.js, sin dependencias externas.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const puerto = Number(process.env.PORT ?? 5173);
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
  console.log('Asegúrese de que la API esté ejecutándose (perfil http, puerto 5180).');
});
