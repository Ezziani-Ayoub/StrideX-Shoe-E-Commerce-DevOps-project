# Final Project Report — StrideX Shoe E-Commerce DevOps Project

**Author:** Ayoub Ezziani (`ayoubezziani03@gmail.com`)  
**Institution:** EMSI — DevOps Project (*CI/CD, IaC, Cloud et Monitoring*)  
**Instructor:** Said WAHID (*Formateur DevOps*)  
**Date:** December 2026  
**Repository:** https://github.com/Ezziani-Ayoub/StrideX-Shoe-E-Commerce-DevOps-project

---

## 1. Context & Objectives

Traditional manual deployments suffer from human error, inconsistent environments (`dev` / `staging` / `prod`), poor visibility into application health, and late security checks.

This individual project delivers a complete, reproducible, automated **end-to-end DevOps chain** around **StrideX**, a containerized shoe e-commerce platform, meeting four measurable objectives:

1. **Automate:** End-to-end CI/CD pipeline (build, test, quality, security, Docker push, deployment, rollback).
2. **Standardize:** Infrastructure as Code (**Terraform + Ansible**) with locked remote state and reusable modules.
3. **Deploy:** Multi-environment **Kubernetes (K3s)** platform on **Azure for Students** with autoscaling and health probes.
4. **Monitor:** Proactive observability with **Prometheus**, **Grafana**, **Loki + Promtail**, and **Alertmanager**.

---

## 2. Application Overview (StrideX Shoe Store)

* **Backend API:** Python **FastAPI** + SQLAlchemy + **PostgreSQL 16**
  * Endpoints: `/api/categories`, `/api/products` (filter, search, sort), `/api/products/{id}`, `/api/orders`
  * Observability endpoints: `/health` (liveness), `/ready` (DB readiness), `/metrics` (Prometheus)
  * Structured **JSON logging** to `stdout` for Loki ingestion
  * **Unit tests:** `pytest` — **8/8 passed, 98.34% coverage** (exceeds `>= 80%` CI gate)
* **Frontend Storefront:** **React + Vite + Tailwind CSS** served via non-root **Nginx** on patched `alpine:3.24`
  * 6 shoe categories (*Sneakers, Running, Boots, Formal, Basketball, Sandals*), 12 seeded products with studio photography, size selector, cart drawer, and checkout flow.

---

## 3. Target Architecture

See [docs/architecture.md](./architecture.md) for Mermaid diagrams covering:
1. End-to-end DevOps chain (`GitHub → GitHub Actions → GHCR → K3s → Monitoring → Feedback Loop`).
2. Runtime architecture inside each isolated Kubernetes namespace (`stridex-dev`, `stridex-staging`, `stridex-prod`).

---

## 4. Source Control & CI/CD Pipeline

### Branching Strategy & Protection
* Branches: `main` (production), `develop` (integration / staging), `feature/*` (development).
* **Both `main` and `develop` are protected** on GitHub: Pull Requests required, force pushes and deletions disabled, and **all 7 CI status checks required**.
* Key Pull Requests:
  * **PR #1** (`develop` → `main`): Initial full DevOps implementation & green CI/CD verification.
  * **PR #2** (`feature/azure-iac` → `develop`): Migration to Azure for Students Terraform modules & Blob locked remote state.
  * **PR #3** (`feature/k3s-tls-san` → `develop`): Live deployment fixes (`--tls-san`, `spaincentral` `Standard_D2s_v4`, Promtail CRI parser for K3s).

### CI/CD Workflow (`.github/workflows/ci-cd.yml` & `rollback.yml`)

| Req | Implementation | Verification |
| :--- | :--- | :--- |
| **CI-01** | Triggers automatically on `push` (`main`, `develop`, `feature/**`) and `pull_request` | Active on every PR & push |
| **CI-02** | `pytest --cov=app --cov-fail-under=80` + JUnit/Cobertura artifacts; `vite build` | **98.34% coverage**, build passes |
| **CI-03** | **Ruff** + **Bandit** SAST on every run; `sonar-project.properties` & SonarQube gate ready | Passing in CI |
| **CI-04** | Multi-stage non-root Docker images tagged with commit SHA & pushed to **GHCR** | Images live in GHCR |
| **CD-01** | GitHub Environments: `staging` (auto on `develop`), `production` (**manual reviewer approval** required) | Configured (`Ezziani-Ayoub`) |
| **CD-02** | `.github/workflows/rollback.yml` (`kubectl rollout undo`) | **Measured live: 72 seconds** (`< 5 min`) |

### Live Rollback Measurement (`CD-02`)
On `stridex-staging`, updating `deployment/backend` to a test revision (`DEMO_RELEASE=v2-bad`) and rolling back via `kubectl rollout undo deployment/backend` completed in **72 seconds** total (revisions rolled cleanly back to healthy `2/2` replicas).

---

## 5. Infrastructure as Code (Terraform + Ansible)

* **Cloud Provider:** **Azure for Students** (region: `spaincentral`, VM: `Standard_D2s_v4` — 2 vCPU / 8 GB RAM)
* **Terraform (`infra/terraform/`):**
  * **Reusable modules (`IaC-04`):** `modules/network`, `modules/compute`, `modules/storage`
  * **Locked remote state (`IaC-05`):** Azure Blob Storage (`ststridextf1450429064`, container `tfstate`, TLS 1.2, private access) — state lease lock acquired & released automatically.
  * **Resources provisioned:** `14/14` (`rg-stridex-prod`, `vnet-stridex-prod`, `snet-stridex-prod`, `nsg-stridex-prod`, Static IP `158.158.117.141`, `vm-stridex-prod-k8s`, 20 GB managed disk, private backup Storage Account `ststridexgjrv5k`).
* **Ansible (`infra/ansible/playbook.yml`, `IaC-03`):**
  * Idempotent run: **`ok=12 changed=8 unreachable=0 failed=0`**
  * Configured `ufw` firewall (deny incoming, allow `22/80/443/6443`), `fail2ban`, **K3s v1.31.4** (with `--tls-san 158.158.117.141`), and **NGINX Ingress Controller**.
* **One-Command Recreate:** `./infra/recreate.sh` runs Terraform → Ansible → Kubernetes (`dev`, `staging`, `prod`) → monitoring ConfigMaps.

---

## 6. Cloud & Kubernetes Deployment

### Container Hardening
* **Backend (`backend/Dockerfile`):** Multi-stage `python:3.12-slim`, non-root user (`UID 10001`), healthcheck, no secrets baked in.
* **Frontend (`frontend/Dockerfile`):** Multi-stage `node:22-alpine` → patched `alpine:3.24` with `apk upgrade --no-cache`, non-root user (`UID 101`), security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`).

### 3 Isolated Namespaces (`stridex-dev`, `stridex-staging`, `stridex-prod`)
* Each namespace contains:
  * **Deployments & Services:** `postgres` (with `5Gi` PVC), `backend` (2 replicas), `frontend` (2 replicas)
  * **ConfigMaps & Secrets:** Environment-specific config + strong random DB passwords injected at deploy time
  * **Health Probes:** `/health` (liveness), `/ready` (DB readiness), `/healthz` (Nginx)
  * **Autoscaling (HPA):** `backend-hpa` (`2..6` pods @ `70%` CPU), `frontend-hpa` (`2..5` pods @ `75%` CPU)
  * **RBAC:** Least-privilege `stridex-app-sa` ServiceAccount (`automountServiceAccountToken: false`), `Role`, `RoleBinding`
  * **NetworkPolicies:** `default-deny-ingress` + explicit allow rules (`ingress-nginx → frontend/backend`, `frontend → backend`, `backend → postgres`, `monitoring → backend`)
  * **TLS Ready:** `k8s/cluster-issuer.yaml` configured for `cert-manager` + Let's Encrypt once bound to a custom domain.

### Live Endpoints (HTTP `200 OK`)

| Service | URL | HTTP Status |
| :--- | :--- | :---: |
| Production Storefront | `http://stridex.158.158.117.141.nip.io` | `200` |
| Staging Storefront (*recette*) | `http://staging.158.158.117.141.nip.io` | `200` |
| Dev Storefront | `http://dev.158.158.117.141.nip.io` | `200` |
| Grafana | `http://grafana.158.158.117.141.nip.io` | `200` |
| Prometheus | `http://prometheus.158.158.117.141.nip.io` | `200` |
| Alertmanager | `http://alertmanager.158.158.117.141.nip.io` | `200` |

---

## 7. Monitoring, Centralized Logs & Alerting

* **Prometheus:** All 4 scrape targets **`UP`** (`prometheus`, `stridex-backend-dev`, `stridex-backend-staging`, `stridex-backend-prod`), each reporting `stridex_catalog_products_total = 12`.
* **Grafana:** Pre-provisioned **StrideX** dashboard (8 panels) with **Prometheus** and **Loki** datasources.
* **Loki + Promtail:** Configured with CRI parser reading `/var/log/pods/stridex-*/*/*.log`. Confirmed labels ingested: `container`, `filename`, `job`, `level`, `namespace` (`stridex-dev`, `stridex-staging`, `stridex-prod`), `pod`, `service_name`, `stream`.

### Measured KPIs vs. PDF Targets

| KPI | PDF Target | Measured Result |
| :--- | :---: | :---: |
| Availability | `>= 99.5%` | `100%` during verification (`2/2` replicas per service) |
| Response Time | `< 300 ms` | **`54.8 ms – 70.3 ms`** warm (128 ms first request) |
| Detection Time | `< 5 min` | **`81 seconds`** (`StrideXBackendDown` fired in Alertmanager) |
| Rollback Time | `< 5 min` | **`72 seconds`** (`kubectl rollout undo`) |

### Tested Alerts (3 Verified in Alertmanager)

| Alert Rule | Severity | Verification Method | Result |
| :--- | :---: | :--- | :---: |
| `StrideXBackendDown` | `critical` | Live fault test: scaled `stridex-staging` backend to `0` replicas | Fired in **81 s** (`state=active` in Alertmanager, fingerprint `f84abec749cbf07f`), auto-restored to `2/2` |
| `StrideXHighLatency` | `warning` | Rule loaded in Prometheus (`for: 120s`); synthetic test posted to Alertmanager `/api/v2/alerts` | Active & routed in Alertmanager |
| `StrideXHighErrorRate` | `critical` | Rule loaded in Prometheus (`for: 120s`); synthetic test posted to Alertmanager `/api/v2/alerts` | Active & routed in Alertmanager |

*(A 4th rule, `StrideXHighCPUUsage`, is also loaded and active in Prometheus. Email/Slack receiver config template is ready in `monitoring/alertmanager/alertmanager.yml`.)*

---

## 8. DevSecOps Security

* **Secret Detection (`Gitleaks`):** Runs on every push/PR; zero secrets committed.
* **SAST (`Bandit` + `Ruff`):** Python static security analysis fails on medium/high issues; passing.
* **Dependency & Image Scanning (`Trivy`):** Fails the pipeline on any `CRITICAL` CVE.
  * **Proven in CI:** Run `52298905725` **blocked the frontend image push** due to CRITICAL CVEs in `nginx-unprivileged:1.27-alpine` (`brotli-libs`, `openssl`).
  * **Remediation:** Upgraded to patched `alpine:3.24` with `apk upgrade --no-cache` and non-root `USER 101` — subsequent scans passed with **0 CRITICAL CVEs**.
* **Runtime Hardening:** Non-root containers, read-only minimal RBAC, `default-deny-ingress` NetworkPolicies, NSG restricting SSH & K8s API (`22`, `6443`) to admin IP only, secrets stored outside Git (`stridex-secrets`, `KUBECONFIG_B64`).

---

## 9. Cleanup & Future Improvements

* **Cost Management:** Run `terraform destroy -auto-approve` in `infra/terraform` after the defense to preserve remaining Azure for Students credit.
* **Future Enhancements:** Bind a custom domain to activate live Let's Encrypt HTTPS certificates via `k8s/cluster-issuer.yaml`, connect a live SonarCloud token (`SONAR_ENABLED=true`), and plug Gmail SMTP / Slack webhook credentials into Alertmanager for live external paging.
