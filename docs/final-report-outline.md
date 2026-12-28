# Final Project Report — Structure

Use this outline for your PDF submission (*soutenance* & final report).

1. **Introduction & Context**
   - Problem statement (manual deployments, lack of visibility, late security checks).
   - Four measurable objectives: Automate, Standardize, Deploy, Monitor.
2. **Application Overview (StrideX Shoe Store)**
   - Screenshots of categories, product modal, cart, and order confirmation.
   - Technical choices: FastAPI (Python), PostgreSQL, React + Vite + Tailwind CSS.
3. **Target Architecture**
   - Include diagrams from `docs/architecture.md`.
   - Explain the feedback loop from production monitoring back to backlog.
4. **Git & CI/CD Pipeline (35% weight w/ IaC)**
   - Branching strategy (`main`, `develop`, `feature/*`) & screenshot of protected branches.
   - Pipeline stages screenshot (`secret-detection → sast-and-quality → backend-test / frontend-build / iac-and-k8s-validate / trivy-deps → build-and-scan-images (GHCR) → deploy-staging / deploy-prod`).
   - Test coverage report (`pytest --cov`) and SonarQube Quality Gate screenshot.
   - Rollback demonstration (`< 5 min`).
5. **Infrastructure as Code (Terraform + Ansible)**
   - Reusable Terraform modules (`network`, `compute`, `storage`) and locked S3/DynamoDB remote state.
   - Idempotent Ansible playbook & `infra/recreate.sh` single-command proof.
6. **Cloud & Kubernetes (30% weight w/ Monitoring)**
   - Docker multi-stage non-root images and sizes.
   - `kubectl get all -n stridex-dev / staging / prod`.
   - HPA scaling, Ingress + TLS, ConfigMaps, Secrets, RBAC, NetworkPolicies.
7. **Monitoring, Logs & Alerting**
   - Grafana dashboard screenshot showing KPIs (`99.5%`, `< 300 ms`, `< 5 min`).
   - Loki structured JSON log queries.
   - Screenshots of **3 triggered alerts** (Alertmanager + Email/Slack).
8. **DevSecOps Security (10% weight)**
   - Gitleaks secret scan, Bandit SAST, Trivy dependency & container scan results (including failing a pipeline on a critical CVE).
   - Least privilege, RBAC, NetworkPolicies, TLS.
9. **Conclusion & Lessons Learned**
   - Challenges encountered and improvements for the future.
