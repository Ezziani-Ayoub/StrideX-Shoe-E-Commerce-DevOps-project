# StrideX — Architecture DevOps cible

## Chaîne DevOps de bout en bout

```mermaid
flowchart LR
    DEV["Développeur\nGitHub (feature/*, develop, main)"] --> CI["GitHub Actions\nGitleaks + Bandit + Ruff + Pytest\n+ SonarQube + Trivy + Validation IaC"]
    CI --> REG["GHCR\nImages Docker versionnées\n(non-root)"]
    REG --> CD["Pipeline CD\nAuto : recette (staging)\nValidation manuelle : prod\nRollback < 5 min"]
    CD --> K8S["Kubernetes (K3s)\nstridex-dev / staging / prod\nHPA + Ingress + TLS + RBAC\n+ NetworkPolicies"]
    IAC["Terraform + Ansible\nAzure VNet, VM, Disque, Stockage\nÉtat distant verrouillé (Blob)"] -.-> K8S
    K8S --> MON["Monitoring & Logs\nPrometheus + Grafana\nLoki + Promtail + Alertmanager"]
    MON -.->|"Boucle de retour"| DEV
```

## Architecture d'exécution (dans chaque namespace)

```mermaid
flowchart TB
    USER["Navigateur utilisateur (HTTP / HTTPS TLS)"] --> ING["Contrôleur Ingress NGINX"]
    ING -->|/| FE["Frontend (React + Nginx)\nnon-root UID 101, HPA 2..5"]
    ING -->|/api| BE["Backend (Python FastAPI)\nnon-root UID 10001, HPA 2..6"]
    FE -->|/api| BE
    BE --> DB["PostgreSQL 16\nPVC 5 Go, identifiants via Secret"]
    PROM["Prometheus\n(ns monitoring)"] -.->|/metrics| BE
    LOKI["Loki + Promtail\n(ns monitoring)"] -.->|"logs JSON stdout"| BE
    PROM --> GRAF["Tableaux de bord Grafana"]
    PROM --> ALERT["Alertmanager\n(E-mail / Slack)"]
```

## Objectifs SLO et indicateurs (KPIs)

| Indicateur | Objectif cible | Règle d'alerte |
| :--- | :---: | :--- |
| Disponibilité | `>= 99,5 %` | `StrideXBackendDown` (`for: 1m`) |
| Temps de réponse (p95) | `< 300 ms` | `StrideXHighLatency` (`for: 2m`) |
| Délai de détection | `< 5 min` | Fenêtres `for` de `1m` à `3m` + scrape `15s` (testé par `promtool`) |
| Taux d'erreurs 5xx | `< 5 %` | `StrideXHighErrorRate` (`for: 2m`) |
