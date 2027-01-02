#!/usr/bin/env bash
# Deploy one environment. Used by both GitHub Actions and infra/recreate.sh.
#   ./k8s/deploy.sh <dev|staging|prod> [image tag]
# BASE_DOMAIN defaults to <cluster public IP>.nip.io, read from the kubeconfig.
set -euo pipefail

ENVIRONMENT="${1:?usage: deploy.sh <dev|staging|prod> [image tag]}"
TAG="${2:-latest}"
K8S_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OVERLAY="${K8S_DIR}/overlays/${ENVIRONMENT}"
NS="stridex-${ENVIRONMENT}"
[ -d "$OVERLAY" ] || { echo "Unknown environment: ${ENVIRONMENT}" >&2; exit 1; }

if [ -z "${BASE_DOMAIN:-}" ]; then
  SERVER="$(kubectl config view --minify -o jsonpath='{.clusters[0].cluster.server}')"
  HOST="${SERVER#https://}"
  BASE_DOMAIN="${HOST%%:*}.nip.io"
fi

kubectl apply -f "${OVERLAY}/namespace.yaml"

# Secrets are generated once in the cluster, never versioned and never overwritten
if ! kubectl -n "$NS" get secret stridex-secrets >/dev/null 2>&1; then
  DB_PASSWORD="$(openssl rand -hex 24)"
  kubectl -n "$NS" create secret generic stridex-secrets \
    --from-literal=POSTGRES_PASSWORD="$DB_PASSWORD" \
    --from-literal=DATABASE_URL="postgresql://stridex:${DB_PASSWORD}@postgres:5432/stridex" \
    --from-literal=ADMIN_TOKEN="$(openssl rand -hex 24)"
fi

# Redirect to HTTPS only when certificates can actually be issued
SCHEME=https
TLS_FILTER=()
if ! kubectl get clusterissuer letsencrypt-prod >/dev/null 2>&1; then
  echo "WARNING: no letsencrypt-prod ClusterIssuer, serving ${NS} over plain HTTP" >&2
  SCHEME=http
  TLS_FILTER=(-e 's|ssl-redirect: "true"|ssl-redirect: "false"|' -e "s|https://\(.*\)example\.com|http://\1example.com|g")
fi

# The image tag is set before applying, so one deployment = one revision and
# "kubectl rollout undo" really returns to the previous release.
kubectl kustomize "$OVERLAY" \
  | sed "${TLS_FILTER[@]}" \
      -e "s|example\.com|${BASE_DOMAIN}|g" \
      -e "s|\(image: ghcr\.io/.*/\(backend\|frontend\)\):latest|\1:${TAG}|" \
  | kubectl apply -f -

kubectl -n "$NS" rollout status deployment/postgres --timeout=180s
kubectl -n "$NS" rollout status deployment/backend --timeout=180s
kubectl -n "$NS" rollout status deployment/frontend --timeout=180s

URL="${SCHEME}://$(kubectl -n "$NS" get ingress stridex-ingress -o jsonpath='{.spec.rules[0].host}')"
echo "Deployed ${NS} (images: ${TAG}) on ${URL}"
if [ -n "${GITHUB_OUTPUT:-}" ]; then echo "url=${URL}" >> "$GITHUB_OUTPUT"; fi
