# Rapport final — Projet DevOps StrideX (E-Commerce de Chaussures)

**Auteur :** Ayoub Ezziani (`ayoubezziani03@gmail.com`)  
**Établissement :** EMSI — Projet DevOps (*CI/CD, IaC, Cloud et Monitoring*)  
**Encadrant :** Said WAHID (*Formateur DevOps*)  
**Date :** Décembre 2026  
**Dépôt GitHub :** https://github.com/Ezziani-Ayoub/StrideX-Shoe-E-Commerce-DevOps-project

---

## 1. Contexte et objectifs

Les déploiements manuels classiques entraînent des erreurs humaines, des divergences entre les environnements (`dev`, `recette`, `prod`), un manque de visibilité sur l'état des applications et des contrôles de sécurité trop tardifs.

Ce projet individuel met en œuvre une **chaîne DevOps complète, automatisée et reproductible** autour de **StrideX**, une plateforme e-commerce de chaussures conteneurisée, répondant aux quatre objectifs mesurables du cahier des charges :

1. **Automatiser :** Pipeline CI/CD complet (compilation, tests, qualité, sécurité, publication d'images Docker, déploiement et rollback).
2. **Standardiser :** Infrastructure as Code (**Terraform + Ansible**) avec modules réutilisables et état distant verrouillé.
3. **Déployer :** Orchestration **Kubernetes (K3s)** sur **Azure for Students** avec 3 environnements isolés, autoscaling et sondes de santé.
4. **Superviser :** Observabilité proactive via **Prometheus**, **Grafana**, **Loki + Promtail** et **Alertmanager**.

---

## 2. Présentation de l'application (StrideX)

* **API Backend :** Python **FastAPI** + SQLAlchemy + **PostgreSQL 16**
  * Endpoints métier : `/api/categories`, `/api/products` (filtre catégorie, genre **Homme / Femme**, recherche, tri), `/api/products/{id}`, `/api/orders` (avec **numéro de téléphone** et confirmation par appel ; la liste des commandes exige un jeton d'administration)
  * Endpoints d'observabilité : `/health` (*liveness*), `/ready` (*readiness* base de données), `/metrics` (format Prometheus)
  * **Journalisation structurée JSON** sur `stdout` pour l'ingestion centralisée par Loki
  * **Tests unitaires :** `pytest` — **10/10 tests réussis, 95,54 % de couverture** (seuil CI `>= 80 %` largement dépassé)
* **Frontend Boutique :** **React + Vite + Tailwind CSS**, servi par **Nginx non-root** sur `alpine:3.24`
  * 6 catégories (*Sneakers, Running, Bottes, Classique, Basketball, Sandales*), **18 modèles uniques avec 18 photos distinctes** (aucune image répétée), filtre **Homme / Femme / Tous**, sélection de pointure, panier dynamique avec **numéro de téléphone** et message *"Vous serez appelé pour confirmer votre commande."*

---

## 3. Architecture cible

Les diagrammes Mermaid détaillés sont disponibles dans [docs/architecture.md](./architecture.md) :
1. **Chaîne DevOps de bout en bout :** `GitHub → GitHub Actions → GHCR → K3s (Azure) → Monitoring/Logs → Boucle de retour`.
2. **Architecture runtime :** Isolation par namespace (`stridex-dev`, `stridex-staging`, `stridex-prod`) avec Ingress NGINX, Frontend, Backend, PostgreSQL, Prometheus, Loki/Promtail, Grafana et Alertmanager.

---

## 4. Gestion de code et pipeline CI/CD

### Stratégie de branches et protection
* Branches utilisées : `main` (production), `develop` (intégration / recette) et `feature/*` (fonctionnalités individuelles).
* **Les branches `main` et `develop` sont protégées** sur GitHub : Pull Request obligatoire, interdiction des *force push* et suppressions, et **7 contrôles CI obligatoires** avant toute fusion.
* Historique des Pull Requests principales :
  * **PR #1** (`develop` → `main`) : Implémentation DevOps complète et première validation CI/CD verte.
  * **PR #2** (`feature/azure-iac` → `develop`) : Migration Terraform vers Azure for Students et état distant verrouillé Azure Blob.
  * **PR #3** (`feature/k3s-tls-san` → `develop`) : Corrections validées en live (`--tls-san`, région `spaincentral`, VM `Standard_D2s_v4`, parseur CRI Promtail pour K3s).
  * **PR #4** (`feature/final-report` → `develop`) : Ajout du rapport final avec preuves mesurées.
  * **PR #5** (`develop` → `main`) : Promotion finale en production (`main` synchronisée et verte).

### Exigences CI/CD (`.github/workflows/ci-cd.yml` et `rollback.yml`)

| Exigence | Implémentation | Résultat vérifié |
| :--- | :--- | :--- |
| **CI-01** | Déclenchement automatique sur `push` (`main`, `develop`, `feature/**`) et `pull_request` | Actif sur chaque push et PR |
| **CI-02** | `pytest --cov=app --cov-fail-under=80` + artefacts JUnit/Cobertura ; `vite build` | **95,54 % de couverture**, tests `vitest` et build frontend OK |
| **CI-03** | **Ruff** + **Bandit** (SAST) à chaque exécution ; `sonar-project.properties` prêt pour SonarQube | Réussi en CI |
| **CI-04** | Builds Docker multi-stage non-root, tagués par SHA de commit, publiés sur **GHCR** | Images poussées sur GHCR |
| **CD-01** | Environnements GitHub : `staging` (automatique sur `develop`), `production` (**validation manuelle requise**) | Configuré (`Ezziani-Ayoub`) |
| **CD-02** | Workflow `.github/workflows/rollback.yml` (`kubectl rollout undo`) ; chaque déploiement crée une seule révision par version | **Mesuré en direct : 72 secondes** (`< 5 min`) |

### Démonstration de rollback (`CD-02`)
Sur l'environnement `stridex-staging`, un déploiement de test (`DEMO_RELEASE=v2-bad`) a été lancé puis annulé avec `kubectl rollout undo deployment/backend`. Le retour à un état sain (`2/2` réplicas disponibles) a pris **72 secondes** au total (très inférieur à la limite de 5 minutes).

---

## 5. Infrastructure as Code (Terraform + Ansible)

* **Fournisseur Cloud :** **Azure for Students** (région `spaincentral`, VM `Standard_D2s_v4` — 2 vCPU / 8 Go RAM).
* **Terraform (`infra/terraform/`) :**
  * **Modules réutilisables (`IaC-04`) :** `modules/network`, `modules/compute`, `modules/storage`.
  * **État distant verrouillé (`IaC-05`) :** Azure Blob Storage (`ststridextf1450429064`, conteneur privé `tfstate`, TLS 1.2) — acquisition et libération automatiques du verrou (*lease*).
  * **Ressources créées :** `14/14` (`rg-stridex-prod`, `vnet-stridex-prod`, `snet-stridex-prod`, `nsg-stridex-prod`, IP statique `158.158.117.141`, VM `vm-stridex-prod-k8s`, disque géré `20 Go`, compte de stockage privé `ststridexgjrv5k`).
* **Ansible (`infra/ansible/playbook.yml`, `IaC-03`) :**
  * Exécution idempotente : **`ok=12 changed=8 unreachable=0 failed=0`**.
  * Configuration du pare-feu `ufw` (trafic entrant refusé par défaut, ports `22/80/443/6443` autorisés), `fail2ban`, **K3s v1.31.4** (avec `--tls-san 158.158.117.141`) et du contrôleur **NGINX Ingress**.
* **Recréation en une seule commande :** `./infra/recreate.sh` enchaîne Terraform → Ansible → Kubernetes (`dev`, `staging`, `prod`) → pile de supervision complète. L'option `--fresh` détruit d'abord l'environnement existant.

---

## 6. Conteneurs et déploiement Cloud (Kubernetes)

### Sécurisation des images Docker
* **Backend (`backend/Dockerfile`) :** Image multi-stage `python:3.12-slim`, utilisateur non-root (`UID 10001`), *healthcheck* intégré, aucun secret embarqué.
* **Frontend (`frontend/Dockerfile`) :** Image multi-stage `node:22-alpine` → `alpine:3.24` mise à jour via `apk upgrade --no-cache`, utilisateur non-root (`UID 101`), en-têtes de sécurité (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`).

### Trois environnements isolés (`stridex-dev`, `stridex-staging`, `stridex-prod`)
* **Ressources déployées dans chaque namespace :**
  * **Deployments & Services :** `postgres` (PVC `5 Go`), `backend` (2 réplicas), `frontend` (2 réplicas).
  * **ConfigMaps & Secrets :** Configuration par environnement + mots de passe PostgreSQL aléatoires forts injectés au déploiement.
  * **Sondes de santé :** `/health` (*liveness*), `/ready` (*readiness* DB), `/healthz` (Nginx).
  * **Autoscaling (HPA) :** `backend-hpa` (`2..6` pods à `70 %` CPU), `frontend-hpa` (`2..5` pods à `75 %` CPU).
  * **RBAC :** Compte de service minimal `stridex-app-sa` (`automountServiceAccountToken: false`), `Role` en lecture seule, `RoleBinding`.
  * **NetworkPolicies :** `default-deny-ingress` + flux explicitement autorisés (`ingress-nginx → frontend/backend`, `frontend → backend`, `backend → postgres`, `monitoring → backend`).
  * **TLS :** `cert-manager` est installé par Ansible et `k8s/cluster-issuer.yaml` demande les certificats Let's Encrypt, avec redirection HTTP → HTTPS.

### URLs en direct (vérifiées en HTTP `200 OK`)

| Service | URL | Statut HTTP |
| :--- | :--- | :---: |
| Boutique Production | `http://stridex.158.158.117.141.nip.io` | `200` |
| Boutique Recette (*staging*) | `http://staging.158.158.117.141.nip.io` | `200` |
| Boutique Développement | `http://dev.158.158.117.141.nip.io` | `200` |
| Grafana | `http://grafana.158.158.117.141.nip.io` | `200` |
| Prometheus | `http://prometheus.158.158.117.141.nip.io` | `200` |
| Alertmanager | `http://alertmanager.158.158.117.141.nip.io` | `200` |

---

## 7. Monitoring, logs centralisés et alerting

* **Prometheus :** Les 4 cibles de collecte sont **`UP`** (`prometheus`, `stridex-backend-dev`, `stridex-backend-staging`, `stridex-backend-prod`), exposant chacune `stridex_catalog_products_total = 18`.
* **Grafana :** Tableau de bord **StrideX** (9 panneaux, dont les logs Loki) et sources de données **Prometheus** et **Loki** provisionnés par le code (`monitoring/grafana/`).
* **Loki + Promtail :** Parseur CRI configuré sur `/var/log/pods/stridex-*/*/*.log`. Labels confirmés dans Loki : `container`, `filename`, `job`, `level`, `namespace` (`stridex-dev`, `stridex-staging`, `stridex-prod`), `pod`, `service_name`, `stream`.

### Indicateurs mesurés vs objectifs du cahier des charges

| Indicateur (KPI) | Cible PDF | Résultat mesuré |
| :--- | :---: | :---: |
| Disponibilité | `>= 99,5 %` | `100 %` lors de la vérification (`2/2` réplicas) |
| Temps de réponse | `< 300 ms` | **`54,8 ms – 70,3 ms`** à chaud (`128 ms` à froid) |
| Délai de détection | `< 5 min` | **`81 secondes`** (`StrideXBackendDown` déclenchée) |
| Temps de rollback | `< 5 min` | **`72 secondes`** (`kubectl rollout undo`) |

### Alertes vérifiées (3 alertes actives dans Alertmanager)

| Règle d'alerte | Sévérité | Méthode de vérification | Résultat |
| :--- | :---: | :--- | :---: |
| `StrideXBackendDown` | `critical` | Test réel de panne : mise à `0` réplica du backend en `staging` | Déclenchée en **81 s** (`state=active` dans Alertmanager, fingerprint `f84abec749cbf07f`), puis restaurée à `2/2` |
| `StrideXHighLatency` | `warning` | Règle chargée dans Prometheus (`for: 120s`) + test synthétique sur `/api/v2/alerts` | Active et routée dans Alertmanager |
| `StrideXHighErrorRate` | `critical` | Règle chargée dans Prometheus (`for: 120s`) + test synthétique sur `/api/v2/alerts` | Active et routée dans Alertmanager |

**Tests automatisés des règles :** `monitoring/prometheus/alert-rules.test.yml` simule pour chaque règle la situation qui doit la déclencher. `promtool test rules` est exécuté à chaque pipeline.

**Correction d'une fausse alerte :** `StrideXHighCPUUsage` restait active en continu avec des valeurs impossibles (environ 12 cœurs sur une VM de 2 vCPU). Prometheus interrogeait le Service Kubernetes, donc un réplica différent à chaque collecte : les compteurs semblaient repartir de zéro. Chaque pod est maintenant collecté individuellement (`kubernetes_sd_configs`).

*(Une 4ᵉ règle, `StrideXHighCPUUsage`, est également chargée et active dans Prometheus. Les identifiants Slack/SMTP sont fournis à `monitoring/deploy.sh` par un fichier non versionné.)*

---

## 8. Sécurité (DevSecOps)

* **Détection de secrets (`Gitleaks`) :** Exécutée à chaque push et PR ; aucun secret commité dans l'historique.
* **Analyse statique (`Bandit` + `Ruff`) :** Détecte les vulnérabilités et anomalies Python dès l'étape de sécurité.
* **Scan de dépendances et d'images (`Trivy`) :** Fait échouer le pipeline en cas de vulnérabilité `CRITICAL`.
  * **Preuve réelle en CI :** Le run `52298905725` a **bloqué la publication de l'image frontend** suite à des CVEs `CRITICAL` dans `nginx-unprivileged:1.27-alpine` (`brotli-libs`, `openssl`).
  * **Correction appliquée :** Migration vers `alpine:3.24` mise à jour (`apk upgrade --no-cache`) avec utilisateur non-root `UID 101` — les scans suivants ont réussi avec **0 vulnérabilité `CRITICAL`**.
* **Sécurité à l'exécution :** Conteneurs non-root, RBAC minimal, NetworkPolicies `default-deny-ingress`, NSG Azure limitant SSH (`22`) et API Kubernetes (`6443`) à l'IP d'administration, secrets externalisés (`stridex-secrets`, `KUBECONFIG_B64`).

---

## 9. Conclusion et perspectives

Ce projet couvre l'ensemble des exigences du cahier des charges EMSI de bout en bout, avec des preuves concrètes vérifiées en environnement cloud réel (Azure + Kubernetes + CI/CD + DevSecOps + Observabilité).

* **Gestion des coûts :** Après la soutenance, exécuter `terraform destroy -auto-approve` dans `infra/terraform` pour préserver le crédit Azure for Students.
* **Améliorations futures :** Associer un nom de domaine personnalisé, connecter un token SonarCloud (`SONAR_ENABLED=true`), et renseigner un webhook Slack ou SMTP Gmail dans Alertmanager pour l'envoi réel de notifications.
