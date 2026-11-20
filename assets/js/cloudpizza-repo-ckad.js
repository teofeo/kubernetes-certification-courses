/* =========================================================
   cloudpizza-repo-ckad.js — étape « Fin de la CKAD » du dépôt
   À charger après cloudpizza-repo.js. Ajoute le service fidelite
   (apps/fidelite), son chart Helm pour les franchises, la CRD des
   campagnes, et les modifications des fichiers existants.
   ========================================================= */
(function (R) {
  "use strict";
  R.stages.push({ id: "ckad", label: "Fin de la CKAD", sub: "Le programme fidélité est livré" });
  function f(p) { return R.files.filter(function (x) { return x.path === p; })[0]; }
  function mod(path, content, notes, refs) {
    var x = f(path); x.s.ckad = content; x.n = x.n || {}; x.n.ckad = notes;
    if (refs) x.r = (x.r || []).concat(refs.filter(function (r) { return x.r.indexOf(r) < 0; }));
  }
  var C = "ckad/";
  var D1 = C + "01-application-design-and-build/", D2 = C + "02-application-deployment/", D3 = C + "03-application-observability-and-maintenance/",
      D4 = C + "04-application-environment-configuration-and-security/", D5 = C + "05-services-and-networking/";

  /* ---------- fichiers existants modifiés ---------- */
  mod("README.md", `# deploiements — l'état voulu de CloudPizza

Ce dépôt décrit TOUT ce qui tourne dans le cluster.
Argo CD le surveille et applique chaque commit sur main (GitOps).

base/                  manifestes communs à tous les environnements
environnements/prod    ce qui tourne pour les clients (namespace cloudpizza)
environnements/recette copie de test, 1 réplique par service
apps/fidelite/         le programme fidélité (namespace fidelite), son propre cycle de vie
charts/fidelite/       le chart Helm de fidelite, pour les franchises (Lyon, Nice…)
argocd/                les Applications Argo CD qui relient ce dépôt au cluster
plateforme/            ressources gérées par Jade (StorageClass, audit, chiffrement, CRD)

Règle d'or : on ne fait JAMAIS « kubectl edit » en prod.
On modifie un fichier, on ouvre une merge request, Sofia relit, on fusionne.

Depuis l'incident (voir le post-mortem d'Inès) :
- toute merge request qui touche securite/ ou reseau/ est relue par Inès ;
- les images sont référencées par digest et signées par la CI (cosign) ;
- les namespaces cloudpizza et fidelite appliquent Pod Security « restricted » ;
- aucun Secret en clair dans ce dépôt : ils viennent du coffre (External Secrets).

Pour la CI : chaque merge request lance « kubectl apply --dry-run=server -k »
sur chaque dossier, pour attraper les champs invalides et les API dépréciées.`,
    ["Deux nouveautés : `apps/fidelite` (déployé par sa propre Application Argo CD) et `charts/fidelite` (pour les franchises).", "La CI valide les manifestes côté serveur : c'est ce qui aurait évité « la version qui n'arrive jamais »."]);

  mod("base/commandes/configmap.yaml", `apiVersion: v1
kind: ConfigMap
metadata:
  name: commandes-config
data:
  DATABASE_URL: "postgres://commandes@postgres-0.postgres:5432/commandes"
  REDIS_URL: "redis://redis:6379"
  CUISINE_URL: "http://cuisine"
  PAIEMENT_URL: "http://paiement"
  FIDELITE_URL: "http://fidelite.fidelite"     # autre namespace : <service>.<namespace>
  LOG_LEVEL: "info"`,
    ["`commandes` appelle `fidelite` à chaque commande payée. Le nom court `fidelite` ne marcherait pas : le Service est dans un autre namespace."],
    [D5 + "02-services/02-dns-et-endpoints"]);

  mod("base/reseau/networkpolicies.yaml", f("base/reseau/networkpolicies.yaml").s.kcsa.replace(
`  - to:
    - podSelector:
        matchExpressions:
        - { key: app, operator: In, values: [postgres, redis, cuisine, paiement] }`,
`  - to:
    - podSelector:
        matchExpressions:
        - { key: app, operator: In, values: [postgres, redis, cuisine, paiement] }
  - to:                                 # ajouté pour le programme fidélité
    - namespaceSelector:
        matchLabels: { kubernetes.io/metadata.name: fidelite }
      podSelector:
        matchLabels: { app: fidelite }
    ports:
    - { protocol: TCP, port: 8080 }`),
    ["Une connexion doit être autorisée deux fois : ici la sortie de `commandes` vers `fidelite`, et dans `apps/fidelite/networkpolicy.yaml` l'entrée de `fidelite` depuis `commandes`."],
    [D5 + "01-networkpolicies/01-ecrire-une-networkpolicy"]);

  /* ---------- nouveaux fichiers ---------- */
  var nouveaux = [
{ path: "argocd/fidelite.yaml",
  s: { ckad: `apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: fidelite-prod
  namespace: argocd
spec:
  project: cloudpizza
  source:
    repoURL: https://git.cloudpizza.fr/plateforme/deploiements.git
    targetRevision: main
    path: apps/fidelite
  destination:
    server: https://kubernetes.default.svc
    namespace: fidelite
  syncPolicy:
    automated: { prune: true, selfHeal: true }
    syncOptions:
    - CreateNamespace=true` },
  n: { ckad: ["Une Application par produit : `fidelite` peut être livré sans toucher au reste de CloudPizza."] },
  r: ["kcna/03-cloud-native-application-delivery/01-application-delivery/02-gitops"] },

{ path: "apps/fidelite/kustomization.yaml",
  s: { ckad: `apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
namespace: fidelite
resources:
- namespace.yaml
- rbac.yaml
- external-secret.yaml
- deployment.yaml
- service.yaml
- hpa.yaml
- cronjob-expiration.yaml
- networkpolicy.yaml
- ingress.yaml
- campagnes.yaml
configMapGenerator:                       # nom suffixé par un hachage : un changement relance les Pods
- name: fidelite-config
  literals:
  - TAUX=10
  - SEUIL=100
  - REDIS_URL=redis://soldes-0.soldes:6379
  files:
  - regles.yaml
images:
- name: registry.cloudpizza.fr/fidelite
  digest: sha256:b7e2a915...` },
  n: { ckad: ["Le ConfigMap est généré : quand le marketing change `regles.yaml`, son nom change, le Deployment aussi, et les Pods sont relancés sans rollout manuel."] },
  r: [D2 + "04-kustomize/01-base-et-overlays", D2 + "04-kustomize/02-patches-et-generateurs"] },

{ path: "apps/fidelite/namespace.yaml",
  s: { ckad: `apiVersion: v1
kind: Namespace
metadata:
  name: fidelite
  labels:
    equipe: fidelite
    pod-security.kubernetes.io/enforce: restricted
    pod-security.kubernetes.io/warn: restricted` },
  n: { ckad: ["Même niveau d'exigence que `cloudpizza` : le profil restricted dès le premier jour."] },
  r: [D4 + "08-application-security/02-capabilities-et-pod-security"] },

{ path: "apps/fidelite/regles.yaml", lang: "yaml",
  s: { ckad: `# Règles du programme, écrites par le marketing (relues par Bruno)
pizzas_pour_une_offerte: 10
points_par_euro: 1
bonus:
  mardi: 2                 # double points le mardi
expiration_mois: 12` },
  n: { ckad: ["Un fichier de configuration ordinaire, transformé en clé de ConfigMap par le générateur."] },
  r: [D4 + "04-configmaps/01-creer-des-configmaps"] },

{ path: "apps/fidelite/rbac.yaml",
  s: { ckad: `apiVersion: v1
kind: ServiceAccount
metadata:
  name: fidelite
---
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: lecteur-campagnes
rules:
- apiGroups: ["fidelite.cloudpizza.fr"]
  resources: ["campagnes"]
  verbs: ["get", "list", "watch"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: fidelite-lecteur-campagnes
subjects:
- kind: ServiceAccount
  name: fidelite
  namespace: fidelite
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: Role
  name: lecteur-campagnes` },
  n: { ckad: ["`fidelite` lit les Campagnes dans l'API : il garde son jeton, avec ce seul droit.", "Sans `serviceAccountName: fidelite` dans le Deployment, les Pods prendraient `default`, sans droits (enquête 5 du programme fidélité)."] },
  r: [D4 + "07-serviceaccounts/01-le-serviceaccount-de-l-application", D4 + "02-authn-authz-admission/02-rbac-pour-le-developpeur"] },

{ path: "apps/fidelite/external-secret.yaml",
  s: { ckad: `apiVersion: external-secrets.io/v1
kind: ExternalSecret
metadata:
  name: fidelite-db
spec:
  refreshInterval: 1h
  secretStoreRef: { kind: ClusterSecretStore, name: coffre-cloudpizza }
  target: { name: fidelite-db }
  data:
  - secretKey: DB_USER
    remoteRef: { key: prod/fidelite, property: db_user }
  - secretKey: DB_PASSWORD
    remoteRef: { key: prod/fidelite, property: db_password }` },
  n: { ckad: ["Le Secret `fidelite-db` est créé dans le cluster par External Secrets ; le dépôt ne contient que la référence."] },
  r: [D4 + "06-secrets/02-consommer-des-secrets"] },

{ path: "apps/fidelite/deployment.yaml",
  s: { ckad: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: fidelite
  labels: { app: fidelite }
spec:
  # pas de replicas : géré par le HPA
  selector:
    matchLabels: { app: fidelite }
  strategy:
    rollingUpdate: { maxSurge: 1, maxUnavailable: 0 }
  minReadySeconds: 10
  template:
    metadata:
      labels: { app: fidelite }
    spec:
      serviceAccountName: fidelite            # lit les Campagnes dans l'API
      securityContext:
        runAsNonRoot: true
        runAsUser: 10001
        fsGroup: 10001
        seccompProfile: { type: RuntimeDefault }
      initContainers:
      - name: migrer-schema                   # init container : avant l'application
        image: registry.cloudpizza.fr/fidelite@sha256:b7e2a915...
        command: ["python", "-m", "fidelite.migrer"]
        envFrom:
        - secretRef: { name: fidelite-db }
        securityContext: &durci
          allowPrivilegeEscalation: false
          readOnlyRootFilesystem: true
          capabilities: { drop: ["ALL"] }
      - name: envoi-logs                      # sidecar natif : démarre avant, s'arrête après
        image: registry.cloudpizza.fr/mirroir/fluent-bit@sha256:3c91e0...
        restartPolicy: Always
        args: ["-i", "tail", "-p", "path=/logs/audit.log", "-o", "http", "-p", "host=logs.cloudpizza.fr"]
        volumeMounts:
        - { name: logs, mountPath: /logs, readOnly: true }
        resources:
          requests: { cpu: 20m, memory: 32Mi }
          limits: { memory: 64Mi }
        securityContext: *durci
      containers:
      - name: fidelite
        image: registry.cloudpizza.fr/fidelite@sha256:b7e2a915...
        ports:
        - { name: http, containerPort: 8081 }  # port nommé : Service, probes et NetworkPolicy le suivent
        envFrom:
        - configMapRef: { name: fidelite-config }
        env:
        - name: DB_USER
          valueFrom: { secretKeyRef: { name: fidelite-db, key: DB_USER } }
        - { name: AUDIT_LOG, value: /var/log/fidelite/audit.log }
        volumeMounts:
        - { name: db, mountPath: /run/secrets/db, readOnly: true }
        - { name: regles, mountPath: /etc/fidelite, readOnly: true }
        - { name: logs, mountPath: /var/log/fidelite }
        - { name: tmp, mountPath: /tmp }
        resources:
          requests: { cpu: 200m, memory: 256Mi }
          limits: { memory: 400Mi }
        startupProbe:
          httpGet: { path: /demarre, port: http }
          periodSeconds: 5
          failureThreshold: 24                 # 2 minutes pour charger le cache des soldes
        livenessProbe:
          httpGet: { path: /vivant, port: http }
          periodSeconds: 10
          timeoutSeconds: 3
        readinessProbe:
          httpGet: { path: /pret, port: http }  # 503 si redis est injoignable
          periodSeconds: 5
        securityContext: *durci
      volumes:
      - name: db
        secret: { secretName: fidelite-db, defaultMode: 0400, items: [{ key: DB_PASSWORD, path: password }] }
      - name: regles
        configMap: { name: fidelite-config, items: [{ key: regles.yaml, path: regles.yaml }] }
      - name: logs
        emptyDir: { sizeLimit: 200Mi }
      - name: tmp
        emptyDir: { sizeLimit: 100Mi }` },
  n: { ckad: ["Presque toute la CKAD dans un fichier : init container, sidecar natif, probes, ConfigMap et Secret (variables et fichiers), ressources, ServiceAccount, securityContext.", "Les ancres YAML (`&durci` / `*durci`) évitent de répéter le même securityContext trois fois.", "Le port nommé `http` a été introduit après l'enquête du 503 (la 1.3 était passée de 8080 à 8081)."] },
  r: [D1 + "03-multi-container-pods/01-init-containers", D1 + "03-multi-container-pods/02-sidecars", D3 + "02-probes/01-les-trois-probes", D4 + "08-application-security/01-securitycontext", D4 + "04-configmaps/02-consommer-des-configmaps"] },

{ path: "apps/fidelite/service.yaml",
  s: { ckad: `apiVersion: v1
kind: Service
metadata:
  name: fidelite
spec:
  selector: { app: fidelite }
  ports:
  - name: http
    port: 80
    targetPort: http          # le port nommé du conteneur (8081 aujourd'hui)` },
  n: { ckad: ["Les clients appellent le port 80 ; `targetPort: http` suit le conteneur même si son numéro change."] },
  r: [D5 + "02-services/01-exposer-avec-un-service", D5 + "02-services/03-depanner-un-service"] },

{ path: "apps/fidelite/hpa.yaml",
  s: { ckad: `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: fidelite
spec:
  scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: fidelite }
  minReplicas: 3
  maxReplicas: 12
  metrics:
  - type: Resource
    resource:
      name: cpu
      target: { type: Utilization, averageUtilization: 70 }` },
  n: { ckad: ["`autoscaling/v2` : le champ `metrics` remplace `targetCPUUtilizationPercentage` de la v1."] },
  r: [D3 + "01-api-deprecations/02-migrer-un-manifeste", D4 + "05-resource-requirements/01-dimensionner-son-application"] },

{ path: "apps/fidelite/cronjob-expiration.yaml",
  s: { ckad: `apiVersion: batch/v1
kind: CronJob
metadata:
  name: expiration-points
spec:
  schedule: "0 3 * * *"
  timeZone: "Europe/Paris"
  concurrencyPolicy: Forbid
  successfulJobsHistoryLimit: 3
  failedJobsHistoryLimit: 1
  startingDeadlineSeconds: 600
  jobTemplate:
    spec:
      backoffLimit: 2
      activeDeadlineSeconds: 1800
      ttlSecondsAfterFinished: 86400
      template:
        spec:
          restartPolicy: Never
          serviceAccountName: fidelite
          automountServiceAccountToken: false   # l'expiration n'appelle pas l'API
          securityContext:
            runAsNonRoot: true
            seccompProfile: { type: RuntimeDefault }
          containers:
          - name: expirer
            image: registry.cloudpizza.fr/fidelite@sha256:b7e2a915...
            command: ["python", "-m", "fidelite.expirer"]
            envFrom:
            - secretRef: { name: fidelite-db }
            resources:
              requests: { cpu: 100m, memory: 128Mi }
              limits: { memory: 256Mi }
            securityContext:
              allowPrivilegeEscalation: false
              readOnlyRootFilesystem: true
              capabilities: { drop: ["ALL"] }` },
  n: { ckad: ["Pas de `suspend: true` oublié après un test (enquête 1 du programme fidélité)."] },
  r: [D1 + "02-workload-resources/04-job-et-cronjob"] },

{ path: "apps/fidelite/networkpolicy.yaml",
  s: { ckad: `apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny
spec:
  podSelector: {}
  policyTypes: ["Ingress", "Egress"]
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: fidelite
spec:
  podSelector:
    matchLabels: { app: fidelite }
  policyTypes: ["Ingress", "Egress"]
  ingress:
  - from:
    - namespaceSelector:                     # même élément : commandes DU namespace cloudpizza
        matchLabels: { kubernetes.io/metadata.name: cloudpizza }
      podSelector:
        matchLabels: { app: commandes }
    - namespaceSelector:                     # OU le contrôleur Ingress
        matchLabels: { kubernetes.io/metadata.name: traefik }
    ports:
    - { protocol: TCP, port: 8081 }          # port du conteneur, pas du Service
  egress:
  - to:
    - namespaceSelector:
        matchLabels: { kubernetes.io/metadata.name: cloudpizza }
      podSelector:
        matchLabels: { app: postgres }
    ports: [{ protocol: TCP, port: 5432 }]
  - to:
    - podSelector:
        matchLabels: { app: soldes }
    ports: [{ protocol: TCP, port: 6379 }]
  - to:
    - namespaceSelector:
        matchLabels: { kubernetes.io/metadata.name: kube-system }
      podSelector:
        matchLabels: { k8s-app: kube-dns }
    ports: [{ protocol: UDP, port: 53 }, { protocol: TCP, port: 53 }]
  - ports: [{ protocol: TCP, port: 443 }]  # API Kubernetes (lecture des Campagnes)` },
  n: { ckad: ["La règle egress vers le port 443 sans destination est large : un CNI avec des politiques plus fines (FQDN, entités) permettrait de viser seulement l'API server.", "Les règles du CronJob et du sidecar suivent le même modèle (non montrées)."] },
  r: [D5 + "01-networkpolicies/01-ecrire-une-networkpolicy", D5 + "01-networkpolicies/02-tester-et-depanner"] },

{ path: "apps/fidelite/ingress.yaml",
  s: { ckad: `apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: fidelite
spec:
  ingressClassName: traefik
  tls:
  - hosts: ["fidelite.cloudpizza.fr"]
    secretName: fidelite-tls                 # créé par cert-manager (Certificate)
  rules:
  - host: fidelite.cloudpizza.fr
    http:
      paths:
      - path: /api
        pathType: Prefix
        backend:
          service:
            name: fidelite
            port: { name: http }              # le port du Service, par son nom` },
  n: { ckad: ["Le site principal passe par la Gateway API (HTTPRoute) ; l'API de l'application mobile, par un Ingress classique. Les deux coexistent."] },
  r: [D5 + "03-ingress/01-regles-ingress", D5 + "03-ingress/02-tls-et-classes"] },

{ path: "apps/fidelite/campagnes.yaml",
  s: { ckad: `apiVersion: fidelite.cloudpizza.fr/v1
kind: Campagne
metadata:
  name: mardi-double
spec:
  jour: mardi
  multiplicateur: 2
---
apiVersion: fidelite.cloudpizza.fr/v1
kind: Campagne
metadata:
  name: dimanche-match
spec:
  jour: dimanche
  multiplicateur: 3` },
  n: { ckad: ["Des ressources personnalisées, versionnées dans Git comme le reste. Le schéma de la CRD refuse un multiplicateur supérieur à 5."] },
  r: [D4 + "01-crd-and-operators/01-les-crd"] },

{ path: "plateforme/crd-campagnes.yaml",
  s: { ckad: `apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: campagnes.fidelite.cloudpizza.fr
spec:
  group: fidelite.cloudpizza.fr
  scope: Namespaced
  names: { plural: campagnes, singular: campagne, kind: Campagne, shortNames: ["camp"] }
  versions:
  - name: v1
    served: true
    storage: true
    additionalPrinterColumns:               # colonnes de « kubectl get campagnes »
    - { name: Jour, type: string, jsonPath: .spec.jour }
    - { name: Multiplicateur, type: integer, jsonPath: .spec.multiplicateur }
    schema:
      openAPIV3Schema:
        type: object
        properties:
          spec:
            type: object
            required: ["multiplicateur"]
            properties:
              jour: { type: string, enum: ["lundi","mardi","mercredi","jeudi","vendredi","samedi","dimanche"] }
              multiplicateur: { type: integer, minimum: 2, maximum: 5 }` },
  n: { ckad: ["La CRD est dans `plateforme/` : c'est une ressource du cluster (sans namespace), gérée par Jade. Les Campagnes, elles, appartiennent à l'équipe fidélité."] },
  r: [D4 + "01-crd-and-operators/01-les-crd", D4 + "01-crd-and-operators/02-les-operators"] },

{ path: "charts/fidelite/Chart.yaml",
  s: { ckad: `apiVersion: v2
name: fidelite
description: Le programme fidélité de CloudPizza, pour les franchises
type: application
version: 1.5.0          # version du chart
appVersion: "1.3"       # version de l'application` },
  n: { ckad: ["Deux versions distinctes : celle du chart (le paquet) et celle de l'application qu'il installe."] },
  r: [D2 + "03-helm/01-charts-et-depots"] },

{ path: "charts/fidelite/values.yaml",
  s: { ckad: `replicaCount: 2
franchise: ""                     # obligatoire : lyon, nice…
image:
  repository: registry.cloudpizza.fr/fidelite
  tag: ""                         # vide = appVersion du chart
config:
  taux: 10
  seuil: 100
ingress:
  enabled: false
  host: ""
resources:
  requests: { cpu: 100m, memory: 256Mi }
  limits: { memory: 400Mi }` },
  n: { ckad: ["La franchise de Lyon installe avec `--set franchise=lyon --set replicaCount=2` ; Nice avec son propre fichier `-f nice.yaml`."] },
  r: [D2 + "03-helm/02-installer-et-configurer"] },

{ path: "charts/fidelite/templates/deployment.yaml",
  s: { ckad: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ include "fidelite.fullname" . }}
  labels:
    app: fidelite
    franchise: {{ required "franchise est obligatoire" .Values.franchise | quote }}
spec:
  replicas: {{ .Values.replicaCount }}
  selector:
    matchLabels: { app: fidelite, release: {{ .Release.Name | quote }} }
  template:
    metadata:
      labels: { app: fidelite, release: {{ .Release.Name | quote }} }
    spec:
      containers:
      - name: fidelite
        image: "{{ .Values.image.repository }}:{{ .Values.image.tag | default .Chart.AppVersion }}"
        env:
        - { name: FRANCHISE, value: {{ .Values.franchise | quote }} }
        - { name: TAUX, value: {{ .Values.config.taux | quote }} }
        resources:
          {{- toYaml .Values.resources | nindent 10 }}` },
  n: { ckad: ["La CKAD demande d'utiliser des charts existants, pas d'en écrire : ce modèle est là pour comprendre d'où viennent les valeurs (`.Values`, `.Release`, `.Chart`).", "`helm template` montre le résultat sans rien installer."] },
  r: [D2 + "03-helm/02-installer-et-configurer", D2 + "03-helm/03-mettre-a-jour-et-revenir"] }
  ];
  nouveaux.forEach(function (x) { R.files.push(x); });
})(window.CPREPO);
