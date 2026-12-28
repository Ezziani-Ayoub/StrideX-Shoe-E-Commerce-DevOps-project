# StrideX — Target DevOps Architecture

## End-to-End DevOps Chain

```mermaid
flowchart LR
    DEV["Developer\nGitHub (feature/*, develop, main)"] --> CI["GitHub Actions\nGitleaks + Bandit + Ruff + Pytest\n+ SonarQube + Trivy + IaC Check"]
    CI --> REG["GHCR\nVersioned Docker Images\n(non-root)"]
    REG --> CD["CD Pipeline\nAuto: staging\nManual gate: prod\nRollback < 5 min"]
    CD --> K8S["Kubernetes (K3s)\nstridex-dev / staging / prod\nHPA + Ingress + TLS + RBAC\n+ NetworkPolicies"]
    IAC["Terraform + Ansible\nAzure VNet, VM, Disk, Storage\nRemote Locked State (Blob)"] -.-> K8S
    K8S --> MON["Monitoring & Logs\nPrometheus + Grafana\nLoki + Alertmanager"]
    MON -.->|Feedback loop| DEV
```

## Runtime Architecture (Inside Each Namespace)

```mermaid
flowchart TB
    USER["User Browser (HTTPS / TLS)"] --> ING["NGINX Ingress Controller"]
    ING -->|/| FE["Frontend (React + Nginx)\nnon-root UID 101, HPA 2..5"]
    ING -->|/api| BE["Backend (Python FastAPI)\nnon-root UID 10001, HPA 2..6"]
    FE -->|/api| BE
    BE --> DB["PostgreSQL 16\nPVC 5Gi, Secret creds"]
    PROM["Prometheus\n(monitoring ns)"] -.->|/metrics| BE
    LOKI["Loki + Promtail\n(monitoring ns)"] -.->|JSON stdout logs| BE
    PROM --> GRAF["Grafana Dashboards"]
    PROM --> ALERT["Alertmanager\n(Email / Slack)"]
```

## SLO & KPI Targets

| Metric | Target | Alert Rule |
| :--- | :--- | :--- |
| Availability | `>= 99.5%` | `StrideXBackendDown` (`for: 1m`) |
| Latency (p95) | `< 300 ms` | `StrideXHighLatency` (`for: 2m`) |
| Detection time | `< 5 min` | `for` windows `1m–3m` + scrape `15s` |
| Error rate | `< 5%` 5xx | `StrideXHighErrorRate` (`for: 2m`) |
