# Guide d'installation, de déploiement et de vérification

## 1. Développement local

### Option A — Docker Compose (recommandée)
```bash
cp .env.example .env
docker compose up --build
```
- Boutique : `http://localhost:8080`
- Documentation API (Swagger) : `http://localhost:8000/docs`
- Sondes & métriques : `/health`, `/ready`, `/metrics`

### Option B — Tests unitaires backend uniquement
```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # Windows : .venv\Scripts\activate
pip install -r requirements-dev.txt
pytest --cov=app --cov-report=term-missing --cov-fail-under=80
```

## 2. Dépôt GitHub et configuration CI/CD

1. Dépôt : `https://github.com/Ezziani-Ayoub/StrideX-Shoe-E-Commerce-DevOps-project`
2. **Branches protégées** (`Settings → Branches`) :
   - `main` et `develop` sont protégées (Pull Request obligatoire + réussite des 7 vérifications CI + interdiction du *force push* et de la suppression).
3. **Environnements GitHub** (`Settings → Environments`) :
   - `staging` — déploiement automatique depuis `develop`.
   - `production` — **approbation manuelle obligatoire** (*Required reviewers*) avant tout déploiement en production (`CD-01`).
4. **Secrets et variables du dépôt** (`Settings → Secrets and variables → Actions`) :
   - Secret `KUBECONFIG_B64` : fichier kubeconfig généré par Ansible encodé en Base64.
   - Variable `DEPLOY_ENABLED=true` : à activer lorsque le port API Kubernetes (`6443`) est accessible depuis les runners GitHub.
   - Secrets `SONAR_HOST_URL` & `SONAR_TOKEN` + variable `SONAR_ENABLED=true` : pour activer le Quality Gate SonarQube distant.
5. `GITHUB_TOKEN` est fourni automatiquement par GitHub Actions pour publier les images versionnées vers **GHCR**.

## 3. Infrastructure as Code (recréation en une commande sur Azure)

### Prérequis
- Compte **Azure for Students** connecté via `az login --use-device-code`.
- Fournisseurs Azure enregistrés : `Microsoft.Storage`, `Microsoft.Network`, `Microsoft.Compute`.
- Compte de stockage Azure Blob (`tfstate`) créé une seule fois pour l'état distant verrouillé (`IaC-05`).
- Paire de clés SSH (`~/.ssh/id_rsa` et `~/.ssh/id_rsa.pub`).
- `az`, `terraform`, `ansible` et `kubectl` installés sous Linux / WSL Ubuntu.

### Créer ou recréer tout l'environnement en une seule commande
```bash
export ARM_SUBSCRIPTION_ID=$(az account show --query id -o tsv)
cp infra/terraform/terraform.tfvars.example infra/terraform/terraform.tfvars
cp infra/terraform/backend.hcl.example infra/terraform/backend.hcl
# Adapter allowed_ssh_cidr dans terraform.tfvars et storage_account_name dans backend.hcl
./infra/recreate.sh
```

### Détruire toute l'infrastructure (après la soutenance)
```bash
cd infra/terraform
export ARM_SUBSCRIPTION_ID=$(az account show --query id -o tsv)
terraform destroy -auto-approve
```

## 4. Déploiement Kubernetes et rollback

### Déploiement manuel (3 environnements isolés + ClusterIssuer TLS)
```bash
kubectl apply -f k8s/cluster-issuer.yaml
kubectl apply -k k8s/overlays/dev
kubectl apply -k k8s/overlays/staging
kubectl apply -k k8s/overlays/prod
```
> Avant la mise en production, remplacer les valeurs fictives de `k8s/base/secret.yaml` via `kubectl create secret generic` ou HashiCorp Vault (ne jamais committer de vrais secrets).

### Retour arrière en moins de 5 minutes (`CD-02`)
Lancer le workflow manuel **Actions → Production Rollback (CD-02) → Run workflow**, ou exécuter directement :
```bash
kubectl -n stridex-prod rollout undo deployment/backend
kubectl -n stridex-prod rollout undo deployment/frontend
kubectl -n stridex-prod rollout status deployment/backend --timeout=180s
```

## 5. Monitoring, logs et test des 3 alertes

1. Ouvrir Grafana (`http://grafana.158.158.117.141.nip.io`) — le tableau de bord **StrideX** ainsi que les sources **Prometheus** et **Loki** sont pré-configurés.
2. Configurer vos identifiants **Slack** ou **SMTP Gmail** dans le secret Alertmanager si vous souhaitez recevoir les notifications en externe.
3. **Tester les 3 alertes pour la démonstration :**
   - **Alerte 1 (`StrideXBackendDown`) :** `kubectl -n stridex-staging scale deployment/backend --replicas=0` → se déclenche en ~1 min (`firing`), puis restaurer avec `--replicas=2`.
   - **Alerte 2 (`StrideXHighLatency`) :** Générer une charge / latence dépassant `300 ms` pendant `2 min` (ou envoyer un test vers `/api/v2/alerts`).
   - **Alerte 3 (`StrideXHighErrorRate`) :** Générer un taux d'erreurs 5xx `> 5 %` pendant `2 min` (ou envoyer un test vers `/api/v2/alerts`).
