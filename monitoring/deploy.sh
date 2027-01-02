#!/usr/bin/env bash
# Deploy the monitoring stack. Notification credentials are read from
# monitoring/alertmanager/alertmanager.env (ignored by Git) or from the environment.
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
NS=monitoring
CREDENTIALS="${DIR}/alertmanager/alertmanager.env"
if [ -f "$CREDENTIALS" ]; then
  # shellcheck source=/dev/null
  . <(tr -d '\r' < "$CREDENTIALS")
fi

if [ -z "${BASE_DOMAIN:-}" ]; then
  SERVER="$(kubectl config view --minify -o jsonpath='{.clusters[0].cluster.server}')"
  HOST="${SERVER#https://}"
  BASE_DOMAIN="${HOST%%:*}.nip.io"
fi

has_secret() { kubectl -n "$NS" get secret "$1" >/dev/null 2>&1; }

kubectl apply -f "${DIR}/namespace.yaml"

if ! has_secret grafana-admin; then
  kubectl -n "$NS" create secret generic grafana-admin \
    --from-literal=admin-user=admin --from-literal=admin-password="$(openssl rand -hex 12)"
fi

# Prometheus and Alertmanager have no login of their own: protect them at the Ingress
if ! has_secret monitoring-basic-auth; then
  PASSWORD="$(openssl rand -hex 12)"
  kubectl -n "$NS" create secret generic monitoring-basic-auth \
    --from-literal=auth="admin:$(openssl passwd -apr1 "$PASSWORD")" \
    --from-literal=password="$PASSWORD"
fi

# Alertmanager does not expand variables in its config: render it into a Secret,
# keeping only the channels that have credentials.
CONFIG="$(cat "${DIR}/alertmanager/alertmanager.yml")"
CHANNELS=()
if [ -n "${SLACK_WEBHOOK_URL:-}" ]; then
  CHANNELS+=(slack)
else
  CONFIG="$(sed '/# BEGIN slack/,/# END slack/d' <<<"$CONFIG")"
fi
if [ -n "${SMTP_USERNAME:-}" ] && [ -n "${SMTP_PASSWORD:-}" ]; then
  CHANNELS+=(email)
  ALERT_EMAIL_FROM="${ALERT_EMAIL_FROM:-$SMTP_USERNAME}"
  ALERT_EMAIL_TO="${ALERT_EMAIL_TO:-$SMTP_USERNAME}"
else
  CONFIG="$(sed '/# BEGIN email/,/# END email/d' <<<"$CONFIG")"
fi
for name in SLACK_WEBHOOK_URL ALERT_EMAIL_TO ALERT_EMAIL_FROM SMTP_USERNAME SMTP_PASSWORD; do
  value="${!name:-}"
  value="${value//"'"/"''"}" # escape for a single-quoted YAML string
  CONFIG="${CONFIG//"\${$name}"/"$value"}"
done

if [ "${#CHANNELS[@]}" -gt 0 ] || ! has_secret alertmanager-config; then
  kubectl -n "$NS" create secret generic alertmanager-config \
    --from-literal=alertmanager.yml="$CONFIG" --dry-run=client -o yaml | kubectl apply -f -
fi
if [ "${#CHANNELS[@]}" -eq 0 ]; then
  echo "WARNING: no Slack or SMTP credentials given (see alertmanager/alertmanager.env.example)." >&2
  echo "         Unless they were configured earlier, alerts will NOT be sent to anyone." >&2
fi

TLS_FILTER=()
if ! kubectl get clusterissuer letsencrypt-prod >/dev/null 2>&1; then
  TLS_FILTER=(-e 's|ssl-redirect: "true"|ssl-redirect: "false"|')
fi
kubectl kustomize "$DIR" | sed "${TLS_FILTER[@]}" -e "s|example\.com|${BASE_DOMAIN}|g" | kubectl apply -f -

# Pick up a changed alertmanager-config Secret
kubectl -n "$NS" rollout restart deployment/alertmanager
for workload in deployment/prometheus deployment/alertmanager deployment/loki deployment/grafana daemonset/promtail; do
  kubectl -n "$NS" rollout status "$workload" --timeout=240s
done

echo "Notification channels configured now: ${CHANNELS[*]:-none}"
echo "Grafana, Prometheus and Alertmanager are on {grafana,prometheus,alertmanager}.${BASE_DOMAIN} (user: admin). Passwords:"
echo "  kubectl -n $NS get secret grafana-admin -o jsonpath='{.data.admin-password}' | base64 -d"
echo "  kubectl -n $NS get secret monitoring-basic-auth -o jsonpath='{.data.password}' | base64 -d"
