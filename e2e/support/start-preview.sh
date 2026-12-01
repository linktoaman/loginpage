set -euo pipefail

mkdir -p .tmp
if [ ! -x ../frontend/node_modules/.bin/vite ]; then
  npm ci --prefix ../frontend --no-audit --no-fund
fi
npm run build --prefix ../frontend -- --outDir "$PWD/.tmp/dist" --emptyOutDir

if [ ! -x .tmp/venv/bin/python ]; then
  python3 -m venv .tmp/venv
fi
if ! .tmp/venv/bin/python -c 'import fastapi, pydantic_settings, uvicorn'; then
  .tmp/venv/bin/python -m pip install -r ../backend/requirements.txt
fi
export PYTHONDONTWRITEBYTECODE=1
export PYTHONPATH="$PWD/../backend:$PWD/support${PYTHONPATH:+:$PYTHONPATH}"
exec .tmp/venv/bin/python -m uvicorn preview:create_preview --factory --host 127.0.0.1 --port 4173
