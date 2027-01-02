#!/usr/bin/env bash
# Single-command recreate script (IaC success criterion)
#   ./infra/recreate.sh           create or update the whole environment
#   ./infra/recreate.sh --fresh   destroy everything first, then recreate it (data is lost)
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

echo "=== [1/4] Provisioning Azure infrastructure with Terraform ==="
cd "${SCRIPT_DIR}/terraform"
terraform init -input=false -backend-config=backend.hcl
if [ "${1:-}" = "--fresh" ]; then
  terraform destroy -auto-approve -input=false
fi
terraform apply -auto-approve -input=false

echo "=== [2/4] Configuring server, Kubernetes (K3s), Ingress and cert-manager with Ansible ==="
cd "${SCRIPT_DIR}/ansible"
# Explicit path: Ansible ignores ansible.cfg in world-writable folders (WSL /mnt/c)
export ANSIBLE_CONFIG="${SCRIPT_DIR}/ansible/ansible.cfg"
ansible-playbook -i inventory.ini playbook.yml

echo "=== [3/4] Deploying Kubernetes environments (dev, staging, prod) ==="
export KUBECONFIG="${SCRIPT_DIR}/ansible/kubeconfig.yaml"
kubectl apply -f "${ROOT_DIR}/k8s/cluster-issuer.yaml"
for environment in dev staging prod; do
  bash "${ROOT_DIR}/k8s/deploy.sh" "$environment"
done

echo "=== [4/4] Deploying monitoring (Prometheus, Alertmanager, Grafana, Loki, Promtail) ==="
bash "${ROOT_DIR}/monitoring/deploy.sh"

echo "=== Environment fully recreated ==="
