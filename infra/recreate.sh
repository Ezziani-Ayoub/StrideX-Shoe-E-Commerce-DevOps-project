#!/usr/bin/env bash
# Single-command recreate script (IaC success criterion)
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "=== [1/3] Provisioning infrastructure with Terraform ==="
cd "${SCRIPT_DIR}/terraform"
terraform init
terraform apply -auto-approve

echo "=== [2/3] Configuring server & Kubernetes with Ansible ==="
cd "${SCRIPT_DIR}/ansible"
ansible-playbook playbook.yml

echo "=== [3/3] Deploying Kubernetes environments & monitoring ==="
export KUBECONFIG="${SCRIPT_DIR}/ansible/kubeconfig.yaml"
kubectl apply -k "${SCRIPT_DIR}/../k8s/overlays/dev"
kubectl apply -k "${SCRIPT_DIR}/../k8s/overlays/staging"
kubectl apply -k "${SCRIPT_DIR}/../k8s/overlays/prod"
kubectl apply -f "${SCRIPT_DIR}/../monitoring/namespace.yaml"
kubectl apply -f "${SCRIPT_DIR}/../monitoring/" -R

echo "=== Environment fully recreated ==="
