# MCA523-5 DevOps — End Trimester Submission (December 2026)

CHRIST (Deemed to be University), Bangalore — Department of Computer Science, MCA, PG V Trimester.
Course: **DevOps (MCA523-5)** · Max Marks 50 · Time 3 Hrs

> **Student:** _Write your Name and Registration Number here before submitting_ (also shown on the PDF cover page).

One repository containing everything required by the examination paper, organised question-wise:

| Question | What is in this repo | Key files |
|---|---|---|
| **1.a** Deployment (2 replicas, resources), Service, scale 2→4, rolling update v1→v2 | Cats vs Dogs Node app + Docker image (v1/v2) + K8s manifests | `cats-vs-dogs-app/`, `k8s/deployment.yaml`, `k8s/service.yaml` |
| **1.b** Job, CronJob, ConfigMap, Secret, Helm chart + upgrade | Batch manifests, config injection patch, Helm chart | `k8s/job.yaml`, `k8s/cronjob.yaml`, `k8s/configmap.yaml`, `k8s/secret.yaml`, `k8s/deployment-config-patch.yaml`, `helm/cats-vs-dogs/` |
| **2.a** CI/CD pipeline (GitHub Actions; Jenkinsfile alternative) | Push-triggered test → Docker build → GHCR push → K8s deploy | `.github/workflows/cats-vs-dogs-cd.yml`, `Jenkinsfile` |
| **2.b** Prometheus + Alertmanager + Grafana | Scrape config, alert rules, Alertmanager routing, provisioned Grafana dashboard (6 panels) | `monitoring/` |
| **3** Node.js app: Git/PR, GitHub Actions, Dockerfile, Docker Compose + MongoDB | Simple Notes app, compose with named volume + bridge network | `node-app-q3/`, `.github/workflows/node-app-ci.yml` |

`outputs/` contains the captured `kubectl` / `helm` / `docker compose` terminal outputs for every step,
and `screenshots/` contains the browser screenshots (application after update, ConfigMap/Secret injection,
Grafana dashboard, Prometheus/Alertmanager alerts, Q3 app). The single-submission PDF contains the same
evidence arranged question-by-question.

## How to reproduce (local cluster used: Kind `devops-cluster`, Kubernetes v1.37 — commands are identical on Minikube)

```bash
# --- Q1.a ---
docker build --build-arg APP_VERSION=v1.0.0 -t cats-vs-dogs:v1 cats-vs-dogs-app
docker build --build-arg APP_VERSION=v2.0.0 -t cats-vs-dogs:v2 cats-vs-dogs-app
kind load docker-image cats-vs-dogs:v1 --name devops-cluster   # or: minikube image load cats-vs-dogs:v1
kind load docker-image cats-vs-dogs:v2 --name devops-cluster
kubectl apply -f k8s/deployment.yaml -f k8s/service.yaml
kubectl rollout status deployment/cats-vs-dogs
kubectl get pods,deployments,services -l app=cats-vs-dogs
kubectl port-forward svc/cats-vs-dogs 8080:80 &                # Kind: host access via port-forward
curl http://127.0.0.1:8080/health
kubectl scale deployment/cats-vs-dogs --replicas=4
kubectl set image deployment/cats-vs-dogs cats-vs-dogs=cats-vs-dogs:v2
kubectl set env   deployment/cats-vs-dogs APP_VERSION=v2.0.0
kubectl rollout status deployment/cats-vs-dogs && kubectl rollout history deployment/cats-vs-dogs

# --- Q1.b ---
kubectl apply -f k8s/configmap.yaml -f k8s/secret.yaml -f k8s/job.yaml -f k8s/cronjob.yaml
kubectl wait --for=condition=complete job/cats-seed-job && kubectl logs job/cats-seed-job
kubectl create job --from=cronjob/cats-cleanup-cronjob cats-cleanup-manual   # manual trigger demo
kubectl patch deployment cats-vs-dogs --patch-file k8s/deployment-config-patch.yaml
kubectl get jobs,cronjobs
helm install cats-vs-dogs ./helm/cats-vs-dogs -n helm-demo --create-namespace --set service.nodePort=30083
helm upgrade cats-vs-dogs ./helm/cats-vs-dogs -n helm-demo --set replicaCount=3 --set image.tag=v2 \
  --set config.APP_VERSION=v2.0.0 --set config.MESSAGE="Vote for your favourite pet! (Helm upgrade rev2)"
helm list -n helm-demo && helm history cats-vs-dogs -n helm-demo

# --- Q2.b --- (keep the Q1.a port-forward on 8080 running, then:)
cd monitoring && docker compose up -d     # Prometheus :19090, Alertmanager :19093, Grafana :13001 (admin/admin)
# simulate failure:  kubectl scale deployment/cats-vs-dogs --replicas=0   -> AppDown alert fires
# restore:           kubectl scale deployment/cats-vs-dogs --replicas=4

# --- Q3 ---
cd node-app-q3 && docker compose up -d --build
curl http://127.0.0.1:3002/health
```

## CI/CD notes

- Every push to `main` runs **CatsVsDogs-CI-CD** (test → build → push to GHCR → deploy) and **NodeApp-Q3-CI**
  (install deps → build check → Docker build verification). See the Actions tab of this repo.
- The Kubernetes deploy step in the workflow runs when the `KUBECONFIG` repository secret is set
  (Settings → Secrets and variables → Actions); the identical `kubectl set image` + `rollout status`
  commands are executed and verified locally in Q1.a/Q2.a of the PDF.
- `nneethu/simple-notes:v1.0.0` is the locally built/tagged Q3 image (`docker push nneethu/simple-notes:v1.0.0`
  publishes it to Docker Hub after `docker login`). GHCR (`ghcr.io/nneethu/cats-vs-dogs`) is used by the
  Q2.a pipeline with the built-in `GITHUB_TOKEN`, so no extra registry secret is needed.

## Security note

`k8s/secret.yaml` contains only a throwaway sample credential (`sample_user` / `sample-password`) to
demonstrate Secret injection. The PDF masks the password. Never commit real credentials — create real
Secrets from a vault at deploy time.
