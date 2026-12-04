#!/usr/bin/env bash
# Prueba local de punta a punta de LegalFactorIA SIN gastar cuota de Gemini.
#
# Levanta el backend real con la API key vacía: el LLM "falla" a propósito y cada
# solicitud nueva entra con triaje manual. Así se ejercitan la API, el token del
# Oficial, la bitácora, las transiciones (409/422), el reset, CORS y las cabeceras
# sin ninguna llamada a Google.
#
# Uso (desde cualquier carpeta):   bash scripts/probar_local.sh
# Puerto alternativo:              PUERTO=8791 bash scripts/probar_local.sh
set -uo pipefail
cd "$(dirname "$0")/.."

PY=backend/.venv/bin/python
UVICORN=backend/.venv/bin/uvicorn
PUERTO=${PUERTO:-8790}
URL="http://127.0.0.1:$PUERTO"
TOKEN="token-local-$(date +%s)"
LOG=$(mktemp)
correctas=0
fallas=0

comprobar() {  # $1 descripción · $2 esperado · $3 obtenido
  if [ "$2" = "$3" ]; then
    echo "  ✅ $1 → $3"; correctas=$((correctas + 1))
  else
    echo "  ❌ $1 → esperaba [$2], obtuve [$3]"; fallas=$((fallas + 1))
  fi
}
codigo() { curl -s -o /dev/null -w '%{http_code}' "$@"; }
campo() { "$PY" -I -c "import json, sys; d = json.load(sys.stdin); print($1)"; }
oficial=(-H "X-Admin-Token: $TOKEN")
json=(-H "Content-Type: application/json")

[ -x "$PY" ] || { echo "Falta backend/.venv (ver «Correrlo en local» en el README)"; exit 1; }

echo "1) Tests del backend (LLM simulado, sin cuota)"
"$PY" -m unittest discover -s backend -p "test_*.py" 2>&1 | tail -3 | sed 's/^/   /'

echo "2) Frontend: tipos y build"
if npm run typecheck >/dev/null 2>&1; then comprobar "npm run typecheck" ok ok; else comprobar "npm run typecheck" ok falla; fi
if npm run build >/dev/null 2>&1; then comprobar "npm run build" ok ok; else comprobar "npm run build" ok falla; fi

echo "3) Servidor real en $URL, sin API key (cero llamadas a Gemini)"
(cd backend && exec env GOOGLE_API_KEY= GEMINI_API_KEY= ADMIN_TOKEN="$TOKEN" DEMO_MODE=true \
  ENTORNO=desarrollo ../"$UVICORN" main:app --port "$PUERTO" --log-level warning) >"$LOG" 2>&1 &
SERVIDOR=$!
trap 'kill $SERVIDOR 2>/dev/null; rm -f "$LOG"' EXIT
for _ in $(seq 1 40); do curl -sf "$URL/health" >/dev/null && break; sleep 0.25; done
comprobar "GET /health" 200 "$(codigo "$URL/health")"

echo "4) Acceso del Oficial"
comprobar "bandeja sin token" 401 "$(codigo "$URL/api/solicitudes")"
comprobar "bandeja con token errado" 401 "$(codigo -H 'X-Admin-Token: otro' "$URL/api/solicitudes")"
comprobar "bandeja con token" 200 "$(codigo "${oficial[@]}" "$URL/api/solicitudes")"
comprobar "semillas en la bandeja" 3 "$(curl -s "${oficial[@]}" "$URL/api/solicitudes" | campo 'len(d)')"
comprobar "días restantes de las semillas" "[3, 8, 28]" \
  "$(curl -s "${oficial[@]}" "$URL/api/solicitudes" | campo '[s["frontend"]["plazo"]["diasRestantes"] for s in d]')"

echo "5) Formulario ciudadano sin API key → triaje manual (nunca 5xx)"
NUEVA=$(curl -s "${json[@]}" -X POST "$URL/api/analizar-arco" \
  -d '{"texto":"Quiero saber qué datos personales tiene de mí una tienda ficticia. Correo: persona.ficticia@example.com"}')
comprobar "triaje_manual" True "$(echo "$NUEVA" | campo 'd["triaje_manual"]')"
comprobar "estado inicial" pendiente "$(echo "$NUEVA" | campo 'd["frontend"]["estado"]')"
comprobar "tipoDerecho sin clasificar" None "$(echo "$NUEVA" | campo 'd["frontend"]["tipoDerecho"]')"
comprobar "motivo del triaje manual" "API key de Gemini no configurada" "$(echo "$NUEVA" | campo 'd["frontend"]["motivoTriajeManual"]')"
comprobar "PII detectada" "['EMAIL']" "$(echo "$NUEVA" | campo 'd["frontend"]["piiProtegida"]')"
ID=$(echo "$NUEVA" | campo 'd["id"]')

echo "6) Decisión humana sobre $ID (triaje manual) y SOL-001 (semilla)"
BORRADOR='{"estado":"aprobada","borrador_resolucion":"Se acoge el derecho de acceso: el responsable informará los datos tratados dentro de 30 días corridos (art. 11)."}'
comprobar "aprobar triaje manual sin redactar" 422 "$(codigo "${oficial[@]}" "${json[@]}" -X PATCH -d '{"estado":"aprobada"}' "$URL/api/solicitudes/$ID/estado")"
comprobar "aprobar con resolución redactada" 200 "$(codigo "${oficial[@]}" "${json[@]}" -X PATCH -d "$BORRADOR" "$URL/api/solicitudes/$ID/estado")"
comprobar "resolver de nuevo sin reabrir" 409 "$(codigo "${oficial[@]}" "${json[@]}" -X PATCH -d '{"estado":"rechazada"}' "$URL/api/solicitudes/$ID/estado")"
REABIERTA=$(curl -s "${oficial[@]}" "${json[@]}" -X PATCH -d '{"estado":"pendiente"}' "$URL/api/solicitudes/$ID/estado")
comprobar "reabrir conserva el borrador editado" True "$(echo "$REABIERTA" | campo '"30 días corridos" in d["frontend"]["borradorResolucion"]')"
comprobar "último evento de la bitácora" reabierta "$(echo "$REABIERTA" | campo 'd["frontend"]["bitacora"][-1]["evento"]')"
SEMILLA=$(curl -s "${oficial[@]}" "${json[@]}" -X PATCH -d '{"estado":"aprobada"}' "$URL/api/solicitudes/SOL-001/estado")
comprobar "SOL-001 aprobada sin edición" False "$(echo "$SEMILLA" | campo 'd["frontend"]["editadoPorOficial"]')"
comprobar "PATCH anónimo" 401 "$(codigo "${json[@]}" -X PATCH -d '{"estado":"aprobada"}' "$URL/api/solicitudes/SOL-002/estado")"

echo "7) CORS y cabeceras de seguridad"
PREFLIGHT=$(curl -s -o /dev/null -D - -X OPTIONS -H 'Origin: http://localhost:5173' \
  -H 'Access-Control-Request-Method: PATCH' -H 'Access-Control-Request-Headers: x-admin-token,content-type' \
  "$URL/api/solicitudes/SOL-001/estado" | tr -d '\r' | tr 'A-Z' 'a-z')
comprobar "preflight admite X-Admin-Token" si "$(echo "$PREFLIGHT" | grep -q '^access-control-allow-headers:.*x-admin-token' && echo si || echo no)"
comprobar "origen ajeno sin allow-origin" vacio "$(curl -s -D - -o /dev/null -H 'Origin: https://sitio-ajeno.example' "$URL/health" | grep -qi '^access-control-allow-origin' && echo presente || echo vacio)"
comprobar "CSP en /api/*" si "$(curl -s -D - -o /dev/null "${oficial[@]}" "$URL/api/solicitudes" | grep -qi "^content-security-policy: default-src 'none'" && echo si || echo no)"

echo "8) Reset de la demo (cupo propio: 3 cada 60 s)"
for intento in 1 2 3; do comprobar "reset #$intento" 200 "$(codigo "${oficial[@]}" -X POST "$URL/api/demo/reset")"; done
comprobar "reset #4" 429 "$(codigo "${oficial[@]}" -X POST "$URL/api/demo/reset")"
comprobar "bandeja tras el reset" 3 "$(curl -s "${oficial[@]}" "$URL/api/solicitudes" | campo 'len(d)')"

echo
echo "Resultado: $correctas comprobaciones correctas, $fallas con falla."
if [ "$fallas" -gt 0 ]; then echo "--- log del servidor ---"; cat "$LOG"; exit 1; fi
