#!/usr/bin/env bash
# Inicia la API y el cliente web dentro del contenedor (GitHub Codespaces).
# Uso: bash .devcontainer/iniciar.sh   (Ctrl+C detiene los dos)
set -u
cd "$(dirname "$0")/.."

echo "Esperando a SQL Server..."
for _ in $(seq 1 60); do
  (echo > /dev/tcp/db/1433) 2>/dev/null && break
  sleep 2
done

# SQL Server tarda unos segundos más en aceptar conexiones: si la API se detiene
# al aplicar las migraciones, se vuelve a intentar
API_PID=""
trap '[ -n "$API_PID" ] && kill "$API_PID" 2>/dev/null' EXIT

for intento in 1 2 3 4 5; do
  echo "Iniciando la API (intento $intento)..."
  dotnet run --project TransporteEmpresarial.API --launch-profile http > /tmp/api.log 2>&1 &
  API_PID=$!

  for _ in $(seq 1 90); do
    if curl -fs http://localhost:5180/api/rutas > /dev/null; then
      echo "API lista en http://localhost:5180"
      break 2
    fi
    kill -0 "$API_PID" 2>/dev/null || break
    sleep 2
  done

  kill "$API_PID" 2>/dev/null
  echo "La API no respondió; se reintenta en 10 segundos."
  sleep 10
done

if ! curl -fs http://localhost:5180/api/rutas > /dev/null; then
  echo "No se pudo iniciar la API. Últimas líneas del registro:"
  tail -40 /tmp/api.log
  exit 1
fi

cd TransporteEmpresarial.Web
npm start
