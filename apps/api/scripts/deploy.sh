#!/usr/bin/env bash
# Deploy CONA API to Hostinger — run from GitHub Actions via SSH
set -euo pipefail

cd ~/cona/apps/api
git pull origin main
pnpm install --frozen-lockfile --prod
pnpm run build
pm2 reload ecosystem.config.js --env production
pm2 save
echo "Deploy complete: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
