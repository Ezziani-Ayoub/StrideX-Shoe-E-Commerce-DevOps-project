#!/usr/bin/env bash
# Single-command recreate script (IaC success criterion)
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

echo "=== [1/4] Provisioning Azure infrastructure with Terraform ==="
cd "${SCRIPT_DIR}/terraform"
terraform init -backend-config=backend.hcl
terraform apply -auto-approve

echo "=== [2/4] Configuring server & Kubernetes (K3s) with Ansible ==="
cd "${SCRIPT_DIR}/ansible"
ansible-playbook playbook.yml

echo "=== [3/4] Deploying Kubernetes environments (dev, staging, prod) ==="
export KUBECONFIG="${SCRIPT_DIR}/ansible/kubeconfig.yaml"
kubectl apply -k "${ROOT_DIR}/k8s/overlays/dev"
kubectl apply -k "${ROOT_DIR}/k8s/overlays/staging"
kubectl apply -k "${ROOT_DIR}/k8s/overlays/prod"

echo "=== [4/4] Applying monitoring ConfigMaps (Prometheus, Alertmanager, Loki, Promtail, Grafana) ==="
kubectl apply -f "${ROOT_DIR}/monitoring/namespace.yaml"
kubectl -n monitoring create configmap prometheus-config \
  --from-file=prometheus.yml="${ROOT_DIR}/monitoring/prometheus/prometheus.yml" \
  --from-file=alert-rules.yml="${ROOT_DIR}/monitoring/prometheus/alert-rules.yml" \
  --dry-run=client -o yaml | kubectl apply -f -
kubectl -n monitoring create configmap alertmanager-config \
  --from-file=alertmanager.yml="${ROOT_DIR}/monitoring/alertmanager/alertmanager.yml" \
  --dry-run=client -o yaml | kubectl apply -f -
kubectl -n monitoring create configmap loki-config \
  --from-file=loki-config.yml="${ROOT_DIR}/monitoring/loki/loki-config.yml" \
  --from-file=promtail-config.yml="${ROOT_DIR}/monitoring/loki/promtail-config.yml" \
  --dry-run=client -o yaml | kubectl apply -f -
kubectl -n monitoring create configmap stridex-grafana-dashboard \
  --from-file=stridex-dashboard.json="${ROOT_DIR}/monitoring/grafana/stridex-dashboard.json" \
  --dry-run=client -o yaml | kubectl apply -f -

echo "=== Environment fully recreated ==="
