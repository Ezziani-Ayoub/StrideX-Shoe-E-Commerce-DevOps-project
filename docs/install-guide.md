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
   - Variable `DEPLOY_ENABLED=true` : active le déploiement automatique. Sans elle, les jobs `deploy-*` sont ignorés. Le port `6443` doit être joignable depuis les runners GitHub : mettre `allowed_k8s_api_cidr = "0.0.0.0/0"` dans `terraform.tfvars`, puis `terraform apply` (l'API exige toujours un certificat client).
   - SonarQube Cloud (gratuit pour un dépôt public) : secrets `SONAR_HOST_URL=https://sonarcloud.io` et `SONAR_TOKEN`, variables `SONAR_ORGANIZATION`, `SONAR_PROJECT_KEY` et `SONAR_ENABLED=true`. Désactiver l'analyse automatique dans SonarQube Cloud.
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
./infra/recreate.sh           # créer ou mettre à jour
./infra/recreate.sh --fresh   # tout détruire puis tout recréer (données perdues)
```

### Détruire toute l'infrastructure (après la soutenance)
```bash
cd infra/terraform
export ARM_SUBSCRIPTION_ID=$(az account show --query id -o tsv)
terraform destroy -auto-approve
```

## 4. Déploiement Kubernetes et rollback

### Déploiement manuel (3 environnements isolés + TLS)
```bash
export KUBECONFIG=$PWD/infra/ansible/kubeconfig.yaml
kubectl apply -f k8s/cluster-issuer.yaml
./k8s/deploy.sh dev
./k8s/deploy.sh staging
./k8s/deploy.sh prod <sha-de-l-image>
```
> `deploy.sh` génère les mots de passe au premier déploiement (Secret `stridex-secrets`) et ne les écrase jamais. Le domaine est `<IP publique>.nip.io`, sauf si `BASE_DOMAIN` est défini.

### Consulter les commandes clients (données personnelles)
```bash
TOKEN=$(kubectl -n stridex-prod get secret stridex-secrets -o jsonpath='{.data.ADMIN_TOKEN}' | base64 -d)
curl -H "X-Admin-Token: $TOKEN" https://stridex.<IP>.nip.io/api/orders
```

### Retour arrière en moins de 5 minutes (`CD-02`)
Lancer le workflow manuel **Actions → Production Rollback (CD-02) → Run workflow**, ou exécuter directement :
```bash
kubectl -n stridex-prod rollout undo deployment/backend
kubectl -n stridex-prod rollout undo deployment/frontend
kubectl -n stridex-prod rollout status deployment/backend --timeout=180s
```

## 5. Monitoring, logs et test des 3 alertes

0. Déployer la pile : copier `monitoring/alertmanager/alertmanager.env.example` vers `alertmanager.env`, renseigner Slack et/ou Gmail, puis lancer `./monitoring/deploy.sh`. Le script affiche comment lire les mots de passe Grafana et Prometheus/Alertmanager.
1. Ouvrir Grafana (`http://grafana.158.158.117.141.nip.io`) — le tableau de bord **StrideX** ainsi que les sources **Prometheus** et **Loki** sont pré-configurés.
2. Tester la notification : `kubectl -n monitoring exec deploy/alertmanager -- amtool alert add TestNotification severity=warning env=demo --alertmanager.url=http://localhost:9093`
3. **Tester les 3 alertes pour la démonstration :**
   - **Alerte 1 (`StrideXBackendDown`) :** `kubectl -n stridex-staging scale deployment/backend --replicas=0` → se déclenche en ~1 min (`firing`), puis restaurer avec `--replicas=2`.
   - **Alerte 2 (`StrideXHighLatency`) :** Générer une charge / latence dépassant `300 ms` pendant `2 min` (ou envoyer un test vers `/api/v2/alerts`).
   - **Alerte 3 (`StrideXHighErrorRate`) :** Générer un taux d'erreurs 5xx `> 5 %` pendant `2 min` (ou envoyer un test vers `/api/v2/alerts`).
