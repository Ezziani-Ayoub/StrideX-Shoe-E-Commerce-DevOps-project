# Rapport final du projet — Plan détaillé

Ce plan sert de structure pour le rendu PDF et la soutenance. Le rapport complet rédigé se trouve dans [final-report.md](./final-report.md).

1. **Introduction et contexte**
   - Problématique (déploiements manuels, manque de visibilité, contrôles de sécurité tardifs).
   - Quatre objectifs mesurables : Automatiser, Standardiser, Déployer, Superviser.
2. **Présentation de l'application (StrideX — Boutique de chaussures)**
   - Captures d'écran des catégories, de la fiche produit, du panier et de la confirmation de commande.
   - Choix techniques : FastAPI (Python), PostgreSQL 16, React + Vite + Tailwind CSS.
3. **Architecture cible**
   - Intégrer les schémas de [architecture.md](./architecture.md).
   - Expliquer la boucle de retour entre la supervision en production et le backlog.
4. **Git et pipeline CI/CD (35 % avec IaC)**
   - Stratégie de branches (`main`, `develop`, `feature/*`) et capture des branches protégées.
   - Capture des étapes du pipeline (`secret-detection → sast-and-quality → backend-test / frontend-build / iac-and-k8s-validate / trivy-deps → build-and-scan-images (GHCR) → deploy-staging / deploy-prod`).
   - Rapport de couverture (`pytest --cov` : **98,34 %**) et configuration Quality Gate SonarQube.
   - Démonstration du rollback (`< 5 min` — **72 secondes mesurées**).
5. **Infrastructure as Code (Terraform + Ansible)**
   - Modules Terraform réutilisables (`network`, `compute`, `storage`) et état distant verrouillé Azure Blob.
   - Playbook Ansible idempotent et preuve de recréation en une commande (`infra/recreate.sh`).
6. **Cloud et Kubernetes (30 % avec Monitoring)**
   - Images Docker multi-stage non-root et tailles optimisées.
   - Résultats `kubectl get all -n stridex-dev / staging / prod`.
   - HPA, Ingress + TLS prêt, ConfigMaps, Secrets, RBAC, NetworkPolicies.
7. **Monitoring, logs centralisés et alerting**
   - Capture du tableau de bord Grafana affichant les KPIs (`99,5 %`, `< 300 ms`, `< 5 min`).
   - Requêtes de logs JSON dans Loki (`{namespace="stridex-prod"}`).
   - Preuves des **3 alertes testées** (Prometheus / Alertmanager).
8. **Sécurité DevSecOps (10 %)**
   - Résultats Gitleaks, Bandit SAST et Trivy (incluant le blocage réel du pipeline sur des CVEs `CRITICAL` avant correction).
   - Moindre privilège, RBAC, NetworkPolicies, TLS.
9. **Conclusion et perspectives**
   - Difficultés rencontrées, leçons apprises et améliorations futures.
