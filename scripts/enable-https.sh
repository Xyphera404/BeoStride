#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

DOMAIN_NAME="${1:-}"
EMAIL="${2:-}"

if [ -z "$DOMAIN_NAME" ] || [ -z "$EMAIL" ]; then
  echo "Upotreba: scripts/enable-https.sh tvoj-domen.rs tvoj@email.rs"
  exit 1
fi

if [ ! -f dist/index.html ]; then
  echo "dist/ ne postoji. Prvo pokreni: npm ci && npm run build"
  exit 1
fi

[ -f .env ] || cp .env.docker.example .env

set_env() {
  if grep -q "^$1=" .env; then
    sed -i "s|^$1=.*|$1=$2|" .env
  else
    echo "$1=$2" >> .env
  fi
}

set_env DOMAIN "$DOMAIN_NAME"
set_env SITE_URL "https://$DOMAIN_NAME"
set_env SECURE_COOKIES 1
set_env NGINX_MODE http

docker compose up -d --build

if ! docker compose run --rm --no-deps --entrypoint certbot certbot certonly \
    --webroot -w /var/www/certbot -d "$DOMAIN_NAME" \
    --email "$EMAIL" --agree-tos --no-eff-email --non-interactive; then
  echo "Sertifikat nije izdat. Proveri da A zapis domena pokazuje na ovaj server i da su portovi 80 i 443 otvoreni."
  exit 1
fi

set_env NGINX_MODE https
set_env COMPOSE_PROFILES https

docker compose up -d
echo "Gotovo: https://$DOMAIN_NAME"
