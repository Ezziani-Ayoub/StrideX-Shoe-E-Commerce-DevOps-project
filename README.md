# StrideX — Shoe E-Commerce DevOps Project

EMSI DevOps Project (*CI/CD, IaC, Cloud & Monitoring*) — built strictly according to the project specification (*Cahier des charges*).

## Locked Stack (Directly From the Specification)

| Domain | Tool |
| :--- | :--- |
| **Application** | Python (**FastAPI**) + **PostgreSQL** + **React (Vite + Tailwind CSS)** |
| **Source Control & CI/CD** | **GitHub** + **GitHub Actions** (`.github/workflows/`) + **GHCR** |
| **Quality & Security** | **SonarQube**, **Gitleaks** (secret detection), **Trivy** (dependency & image scan) |
| **Containers** | **Docker** (multi-stage, non-root, no baked-in secrets) |
| **IaC** | **Terraform** (provisioning, remote locked state) + **Ansible** (idempotent host config) |
| **Cloud & Orchestration** | **AWS / Azure / GCP** (free tier) + **Kubernetes** (`dev`, `staging`, `prod`) |
| **Monitoring & Logs** | **Prometheus** + **Grafana** + **Alertmanager** + **Loki** |

## Repository Structure

```text
shoe-store-devops/
├── backend/            # Python FastAPI REST API + pytest + /health + /metrics + JSON logs
├── frontend/           # React + Vite + Tailwind CSS shoe storefront (Nginx non-root)
├── infra/
│   ├── terraform/      # Modules + environments (network, VM/cluster, storage, remote state)
│   └── ansible/        # Idempotent server configuration & K3s/Kubernetes setup
├── k8s/
│   ├── base/           # Deployments, Services, Ingress, ConfigMaps, Secrets, HPA, RBAC, NetworkPolicies
│   └── overlays/       # Isolated dev, staging (recette), and prod environments
├── monitoring/         # Prometheus, Alertmanager, Grafana dashboards, Loki config
├── docs/               # Architecture diagram, install guide, final report
├── .github/workflows/  # CI/CD pipeline (ci-cd.yml) & rollback workflow (rollback.yml)
├── docker-compose.yml  # Local development stack
├── sonar-project.properties
└── .gitleaks.toml      # Secret detection config
```

## Branching Strategy

- `main`: Protected production branch (changes via Pull Request only; manual approval required for prod deploy).
- `develop`: Integration branch (auto-deploys to `staging` / *recette* after passing CI & security scans).
- `feature/*`: Individual feature branches merged into `develop` via Pull Request.

## Specification Traceability

- **CI-01**: Pipeline triggers automatically on every push and merge request.
- **CI-02**: Build & unit tests with coverage report (`pytest --cov`).
- **CI-03**: Code quality analysis with SonarQube.
- **CI-04**: Versioned Docker image built and pushed to registry.
- **CD-01**: Auto-deploy to `staging` (*recette*); manual approval for `prod`.
- **CD-02**: Rollback in under 5 minutes (`kubectl rollout undo`).
- **IaC-01..05**: Terraform provisioning + Ansible idempotent configuration + versioned modules + locked remote state.
- **Cloud**: Non-root Docker images, K8s Deployments/Services/Ingress/ConfigMaps/Secrets, HPA, health probes, 3 isolated envs.
- **Monitoring**: Prometheus metrics, Loki logs, Alertmanager rules (3+ tested alerts), KPIs (`99.5%` uptime, `< 300 ms` latency, `< 5 min` detection).
- **Security**: SAST, secret detection, Trivy scan (pipeline fails on critical issues), external secrets, RBAC, NetworkPolicies, TLS.
