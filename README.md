# StrideX — Projet DevOps E-Commerce de Chaussures

Projet DevOps EMSI (*CI/CD, IaC, Cloud et Monitoring*) — réalisé strictement selon le cahier des charges fourni.

## Stack technique retenue

| Domaine | Outil |
| :--- | :--- |
| **Application** | Python (**FastAPI**) + **PostgreSQL 16** + **React (Vite + Tailwind CSS)** |
| **Gestion de code & CI/CD** | **GitHub** + **GitHub Actions** (`.github/workflows/`) + **GHCR** |
| **Qualité & Sécurité** | **SonarQube**, **Ruff**, **Bandit** (SAST), **Gitleaks** (détection de secrets), **Trivy** (scan dépendances & images) |
| **Conteneurs** | **Docker** (builds multi-stage, utilisateur non-root, aucun secret intégré) |
| **IaC** | **Terraform** (provisionnement modulaire, état distant verrouillé) + **Ansible** (configuration idempotente) |
| **Cloud & Orchestration** | **Azure for Students** + **Kubernetes (K3s)** (`dev`, `staging`, `prod`) |
| **Monitoring & Logs** | **Prometheus** + **Grafana** + **Alertmanager** + **Loki + Promtail** |

## Structure du dépôt

```text
StrideX-Shoe-E-Commerce-DevOps-project/
├── backend/            # API REST Python FastAPI + pytest + /health + /ready + /metrics + logs JSON
├── frontend/           # Boutique React + Vite + Tailwind CSS (Nginx non-root sur Alpine 3.24)
├── infra/
│   ├── terraform/      # Modules réutilisables (network, compute, storage) + état distant Azure Blob
│   ├── ansible/        # Playbook idempotent (UFW, fail2ban, K3s, NGINX Ingress)
│   └── recreate.sh     # Script de recréation complète en une seule commande
├── k8s/
│   ├── base/           # Deployments, Services, Ingress, ConfigMaps, HPA, RBAC, NetworkPolicies
│   ├── overlays/       # Environnements isolés : dev, staging (recette) et prod
│   └── deploy.sh       # Déploie un environnement (utilisé par la CI et recreate.sh)
├── monitoring/         # Prometheus, Alertmanager, Grafana, Loki et Promtail (deploy.sh)
├── docs/               # Schéma d'architecture, guide d'installation, rapport final (PDF) et présentation (PPTX)
├── .github/workflows/  # Pipeline CI/CD (ci-cd.yml) et workflow de rollback (rollback.yml)
├── docker-compose.yml  # Stack de développement locale
├── sonar-project.properties
└── .gitleaks.toml      # Configuration de détection des secrets
```

## Stratégie de branches

- `main` : Branche de production protégée (modifications via Pull Request uniquement ; validation manuelle requise avant le déploiement en production).
- `develop` : Branche d'intégration protégée (déploiement automatique en `staging` / *recette* après réussite des tests et scans de sécurité).
- `feature/*` : Branches de travail individuelles fusionnées dans `develop` via Pull Request.

## Conformité au cahier des charges

- **CI-01** : Déclenchement automatique à chaque push ou Pull Request.
- **CI-02** : Compilation et tests unitaires avec rapport de couverture (`pytest --cov`, seuil `>= 80%` — **95,54 %** atteints, plus les tests `vitest` du frontend).
- **CI-03** : Analyse qualité du code (**SonarQube** avec Quality Gate, **Ruff** et **Bandit** à chaque exécution).
- **CI-04** : Construction et publication des images Docker versionnées vers **GHCR**.
- **CD-01** : Déploiement automatique en `staging` (*recette*), validation manuelle obligatoire pour `production`.
- **CD-02** : Retour arrière (*rollback*) en moins de 5 minutes (`kubectl rollout undo` — **40 secondes mesurées** avec le workflow GitHub Actions).
- **IaC-01..05** : Provisionnement Terraform modulaire + configuration Ansible idempotente + état distant verrouillé (Azure Blob).
- **Cloud** : Images Docker non-root, Kubernetes (Deployments, Services, Ingress, ConfigMaps, Secrets, HPA, sondes de santé), 3 environnements isolés.
- **Monitoring** : Métriques Prometheus, logs centralisés Loki/Promtail, règles Alertmanager (**4 règles testées** automatiquement en CI avec `promtool`), KPIs (`99,5 %` disponibilité, `< 300 ms` temps de réponse, `< 5 min` délai de détection).
- **Sécurité (DevSecOps)** : SAST, détection de secrets, scan Trivy bloquant en cas de faille `CRITICAL`, secrets générés hors du code, RBAC, NetworkPolicies, TLS automatique (cert-manager + Let's Encrypt).

## Liens en direct (Azure — `spaincentral`)

- **Boutique Production :** `https://stridex.158.158.117.141.nip.io`
- **Boutique Recette (*staging*) :** `https://staging.158.158.117.141.nip.io`
- **Boutique Développement :** `https://dev.158.158.117.141.nip.io`
- **Grafana :** `https://grafana.158.158.117.141.nip.io`
- **Prometheus :** `https://prometheus.158.158.117.141.nip.io/targets`
- **Alertmanager :** `https://alertmanager.158.158.117.141.nip.io`
