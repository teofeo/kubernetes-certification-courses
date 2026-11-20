/* =========================================================
   cloudpizza-repo.js — le dépôt GitOps de CloudPizza
   (git.cloudpizza.fr/plateforme/deploiements.git)

   Chaque fichier a un contenu par étape du parcours :
     kcna = fin de la KCNA : l'application tourne… avec les failles
            exploitées dans le prologue de la KCSA ;
     kcsa = fin de la KCSA : la même chose, sécurisée.
   Une étape absente = le fichier n'existe pas encore à ce moment-là.
   n = notes par étape, r = pages du cours où la notion est expliquée.
   Pour la CKAD et la CKA : ajouter les étapes "ckad" et "cka" ici.
   ========================================================= */
window.CPREPO = {
  name: "deploiements",
  url: "git.cloudpizza.fr/plateforme/deploiements.git",
  stages: [
    { id: "kcna", label: "Fin de la KCNA", sub: "L'application tourne" },
    { id: "kcsa", label: "Fin de la KCSA", sub: "L'application est protégée" }
  ],
  files: [

/* ------------------------------------------------------------------ */
{ path: "README.md", lang: "txt",
  s: {
kcna: `# deploiements — l'état voulu de CloudPizza

Ce dépôt décrit TOUT ce qui tourne dans le cluster.
Argo CD le surveille et applique chaque commit sur main (GitOps).

base/                  manifestes communs à tous les environnements
environnements/prod    ce qui tourne pour les clients (namespace cloudpizza)
environnements/recette copie de test, 1 réplique par service
argocd/                l'Application Argo CD qui relie ce dépôt au cluster
plateforme/            ressources gérées par Jade (StorageClass…)

Règle d'or : on ne fait JAMAIS « kubectl edit » en prod.
On modifie un fichier, on ouvre une merge request, Sofia relit, on fusionne.`,
kcsa: `# deploiements — l'état voulu de CloudPizza

Ce dépôt décrit TOUT ce qui tourne dans le cluster.
Argo CD le surveille et applique chaque commit sur main (GitOps).

base/                  manifestes communs à tous les environnements
environnements/prod    ce qui tourne pour les clients (namespace cloudpizza)
environnements/recette copie de test, 1 réplique par service
argocd/                l'Application Argo CD qui relie ce dépôt au cluster
plateforme/            ressources gérées par Jade (StorageClass, audit, chiffrement)

Règle d'or : on ne fait JAMAIS « kubectl edit » en prod.
On modifie un fichier, on ouvre une merge request, Sofia relit, on fusionne.

Depuis l'incident (voir le post-mortem d'Inès) :
- toute merge request qui touche securite/ ou reseau/ est relue par Inès ;
- les images sont référencées par digest et signées par la CI (cosign) ;
- le namespace cloudpizza applique Pod Security « restricted » ;
- aucun Secret en clair dans ce dépôt : ils viennent du coffre (External Secrets).`
  },
  n: {
    kcna: ["Le dépôt est la source de vérité : c'est l'idée centrale du GitOps."],
    kcsa: ["Le README liste les garde-fous ajoutés après l'attaque. Chacun répond à une étape de la chaîne d'attaque du prologue."]
  },
  r: ["kcna/03-cloud-native-application-delivery/01-application-delivery/02-gitops", "kcsa/00-prologue/02-la-nuit-ou-cloudpizza-a-ete-piratee"]
},

/* ------------------------------------------------------------------ */
{ path: "argocd/application.yaml",
  s: {
kcna: `apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: cloudpizza-prod
  namespace: argocd
spec:
  project: default
  source:
    repoURL: https://git.cloudpizza.fr/plateforme/deploiements.git
    targetRevision: main
    path: environnements/prod          # le dossier qui décrit la production
  destination:
    server: https://kubernetes.default.svc
    namespace: cloudpizza
  syncPolicy:
    automated:
      prune: true                      # supprimer ce qui n'est plus dans Git
      selfHeal: true                   # annuler toute modification manuelle (drift)`,
kcsa: `apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: cloudpizza-prod
  namespace: argocd
spec:
  project: cloudpizza                  # un AppProject dédié, plus le projet "default"
  source:
    repoURL: https://git.cloudpizza.fr/plateforme/deploiements.git
    targetRevision: main               # branche protégée : merge request + relecture obligatoires
    path: environnements/prod
  destination:
    server: https://kubernetes.default.svc
    namespace: cloudpizza
  syncPolicy:
    automated:
      prune: true
      selfHeal: true                   # selfHeal annule aussi les modifications d'un attaquant`
  },
  n: {
    kcna: ["Argo CD tire (pull) l'état depuis Git : la CI n'a pas besoin d'identifiants du cluster."],
    kcsa: ["Le projet dédié limite les namespaces et les types de ressources qu'Argo CD peut créer pour cette application.", "Le dépôt devient un actif critique : qui peut pousser sur main peut déployer en prod."]
  },
  r: ["kcna/03-cloud-native-application-delivery/01-application-delivery/02-gitops", "kcsa/05-platform-security/01-supply-chain-security/01-attaques-de-la-supply-chain"]
},

/* ------------------------------------------------------------------ */
{ path: "environnements/prod/kustomization.yaml",
  s: {
kcna: `apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
namespace: cloudpizza
resources:
- ../../base
images:                                # la CI met à jour ces tags à chaque version
- name: registry.cloudpizza.fr/front
  newTag: "3.1"
- name: registry.cloudpizza.fr/commandes
  newTag: "2.3"
- name: registry.cloudpizza.fr/livraison
  newTag: "2.0"
replicas:                              # pas commandes : son nombre de Pods est géré par le HPA
- name: front
  count: 3`,
kcsa: `apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
namespace: cloudpizza
resources:
- ../../base
images:                                # la CI écrit le digest de l'image qu'elle a signée
- name: registry.cloudpizza.fr/front
  digest: sha256:4be1c0f3...
- name: registry.cloudpizza.fr/commandes
  digest: sha256:7d10aa92...
- name: registry.cloudpizza.fr/livraison
  digest: sha256:9f2c...
replicas:                              # pas commandes : son nombre de Pods est géré par le HPA
- name: front
  count: 3`
  },
  n: {
    kcna: ["Kustomize superpose des modifications à une base commune, sans gabarit (contrairement à Helm)."],
    kcsa: ["Un tag peut être déplacé vers une autre image ; un digest désigne un contenu précis et immuable."]
  },
  r: ["kcna/03-cloud-native-application-delivery/01-application-delivery/03-helm-et-kustomize", "kcsa/01-overview-of-cloud-native-security/05-artifact-repository-and-image-security/02-scanner-et-epingler"]
},

/* ------------------------------------------------------------------ */
{ path: "environnements/recette/kustomization.yaml",
  s: {
kcna: `apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
namespace: recette
resources:
- ../../base
replicas:                              # en recette, une seule réplique suffit
- name: front
  count: 1
- name: commandes
  count: 1
patches:
- target: { kind: HorizontalPodAutoscaler }
  patch: |-
    $patch: delete
    apiVersion: autoscaling/v2
    kind: HorizontalPodAutoscaler
    metadata: { name: commandes }`,
kcsa: `apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
namespace: recette
resources:
- ../../base
replicas:
- name: front
  count: 1
- name: commandes
  count: 1
patches:
- target: { kind: HorizontalPodAutoscaler }
  patch: |-
    $patch: delete
    apiVersion: autoscaling/v2
    kind: HorizontalPodAutoscaler
    metadata: { name: commandes }
# Les politiques réseau, le quota et Pod Security viennent de base/ :
# la recette est protégée comme la prod (on teste ce qui partira en prod).`
  },
  n: {
    kcna: ["Même base, autre namespace : la recette ressemble à la prod sans copier les fichiers."],
    kcsa: ["Une recette moins protégée que la prod est une porte d'entrée classique vers la prod."]
  },
  r: ["kcna/03-cloud-native-application-delivery/01-application-delivery/03-helm-et-kustomize", "kcsa/03-kubernetes-security-fundamentals/06-isolation-and-segmentation/01-multi-tenance"]
},

/* ------------------------------------------------------------------ */
{ path: "base/kustomization.yaml",
  s: {
kcna: `apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
resources:
- namespace.yaml
- front/deployment.yaml
- front/service.yaml
- commandes/configmap.yaml
- commandes/deployment.yaml
- commandes/service.yaml
- commandes/hpa.yaml
- paiement/secret.yaml
- paiement/deployment.yaml
- paiement/service.yaml
- cuisine/deployment.yaml
- cuisine/service.yaml
- livraison/rbac.yaml
- livraison/deployment.yaml
- livraison/service.yaml
- postgres/service.yaml
- postgres/statefulset.yaml
- redis/deployment.yaml
- redis/service.yaml
- jobs/migration-job.yaml
- jobs/rapports-cronjob.yaml
- reseau/httproute.yaml`,
kcsa: `apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
resources:
- namespace.yaml
- securite/quota.yaml
- securite/politique-images.yaml
- front/deployment.yaml
- front/service.yaml
- commandes/configmap.yaml
- commandes/deployment.yaml
- commandes/service.yaml
- commandes/hpa.yaml
- paiement/external-secret.yaml        # remplace paiement/secret.yaml
- paiement/deployment.yaml
- paiement/service.yaml
- cuisine/deployment.yaml
- cuisine/service.yaml
- livraison/rbac.yaml
- livraison/deployment.yaml
- livraison/service.yaml
- postgres/service.yaml
- postgres/statefulset.yaml
- redis/deployment.yaml
- redis/service.yaml
- jobs/migration-job.yaml
- jobs/rapports-cronjob.yaml
- reseau/httproute.yaml
- reseau/networkpolicies.yaml`
  },
  n: {
    kcna: ["La liste de tout ce que contient la base."],
    kcsa: ["Quatre ajouts : le quota, la politique d'images, les NetworkPolicies et le Secret externalisé."]
  },
  r: ["kcna/03-cloud-native-application-delivery/01-application-delivery/03-helm-et-kustomize"]
},

/* ------------------------------------------------------------------ */
{ path: "base/namespace.yaml",
  s: {
kcna: `apiVersion: v1
kind: Namespace
metadata:
  name: cloudpizza
  labels:
    equipe: cloudpizza
    env: prod`,
kcsa: `apiVersion: v1
kind: Namespace
metadata:
  name: cloudpizza
  labels:
    equipe: cloudpizza
    env: prod
    # Pod Security Admission : refuser tout Pod qui ne respecte pas le profil restricted
    pod-security.kubernetes.io/enforce: restricted
    pod-security.kubernetes.io/enforce-version: latest
    pod-security.kubernetes.io/warn: restricted
    pod-security.kubernetes.io/audit: restricted`
  },
  n: {
    kcna: ["Un namespace regroupe et isole logiquement les ressources ; ce n'est pas une frontière de sécurité à lui seul."],
    kcsa: ["Avec enforce: restricted, le Pod privilégié de l'attaquant (étape ④) aurait été refusé dès sa création.", "warn affiche un avertissement à kubectl, audit l'écrit dans le journal d'audit : utile pour tester avant d'activer enforce."]
  },
  r: ["kcna/01-kubernetes-fundamentals/03-administration/03-namespaces", "kcsa/03-kubernetes-security-fundamentals/05-pod-security-admissions/01-pod-security-admission", "kcsa/03-kubernetes-security-fundamentals/04-pod-security-standards/01-les-trois-profils"]
},

/* ------------------------------------------------------------------ */
{ path: "base/securite/quota.yaml",
  s: {
kcsa: `apiVersion: v1
kind: ResourceQuota
metadata:
  name: plafond-cloudpizza
spec:
  hard:
    requests.cpu: "16"
    requests.memory: 32Gi
    limits.cpu: "24"
    limits.memory: 48Gi
    pods: "80"
---
apiVersion: v1
kind: LimitRange
metadata:
  name: valeurs-par-defaut
spec:
  limits:
  - type: Container
    default:              # limits appliquées si le conteneur n'en déclare pas
      cpu: 500m
      memory: 512Mi
    defaultRequest:       # requests appliquées si le conteneur n'en déclare pas
      cpu: 100m
      memory: 128Mi
    max:
      cpu: "2"
      memory: 2Gi`
  },
  n: {
    kcsa: ["Le mineur de l'étape ⑦ a pris 16 cœurs : avec ce quota et ce LimitRange, il aurait été plafonné à 2 cœurs.", "Avec un quota sur le CPU et la mémoire, tout Pod doit déclarer ses requests et limits ; le LimitRange les fournit par défaut."]
  },
  r: ["kcsa/03-kubernetes-security-fundamentals/06-isolation-and-segmentation/02-quotas-et-nodes-dedies", "kcsa/04-kubernetes-threat-model/07-denial-of-service/01-deni-de-service", "kcna/01-kubernetes-fundamentals/04-scheduling/02-requests-limits"]
},

/* ------------------------------------------------------------------ */
{ path: "base/securite/politique-images.yaml",
  s: {
kcsa: `apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicy
metadata:
  name: registre-cloudpizza
spec:
  failurePolicy: Fail
  matchConstraints:
    resourceRules:
    - apiGroups: [""]
      apiVersions: ["v1"]
      operations: ["CREATE", "UPDATE"]
      resources: ["pods"]
  validations:
  - expression: "object.spec.containers.all(c, c.image.startsWith('registry.cloudpizza.fr/'))"
    message: "Images autorisées : registry.cloudpizza.fr uniquement."
  - expression: "object.spec.containers.all(c, c.image.contains('@sha256:'))"
    message: "Les images doivent être référencées par digest."
---
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicyBinding
metadata:
  name: registre-cloudpizza-prod
spec:
  policyName: registre-cloudpizza
  validationActions: ["Deny"]
  matchResources:
    namespaceSelector:
      matchLabels: { env: prod }
# La vérification des SIGNATURES (cosign) est faite par un webhook d'admission
# (Kyverno, policy-controller de Sigstore…) : une expression CEL ne peut pas vérifier
# une signature cryptographique.`
  },
  n: {
    kcsa: ["L'image du mineur venait de docker.io : elle aurait été refusée par cette règle.", "Attention : seuls les containers sont vérifiés ici. Une vraie politique vérifie aussi initContainers et ephemeralContainers."]
  },
  r: ["kcsa/05-platform-security/03-admission-control/02-validatingadmissionpolicy-et-images", "kcsa/05-platform-security/01-supply-chain-security/02-signer-et-attester"]
},

/* ------------------------------------------------------------------ */
{ path: "base/front/deployment.yaml",
  s: {
kcna: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: front
  labels: { app: front }
spec:
  replicas: 3
  selector:
    matchLabels: { app: front }
  strategy:
    type: RollingUpdate
    rollingUpdate: { maxUnavailable: 0, maxSurge: 1 }   # jamais moins de 3 Pods prêts
  template:
    metadata:
      labels: { app: front }
    spec:
      containers:
      - name: front
        image: registry.cloudpizza.fr/front:3.1
        ports:
        - containerPort: 8080
        resources:
          requests: { cpu: 100m, memory: 128Mi }
          limits:   { memory: 256Mi }
        readinessProbe:
          httpGet: { path: /pret, port: 8080 }
          periodSeconds: 5`,
kcsa: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: front
  labels: { app: front }
spec:
  replicas: 3
  selector:
    matchLabels: { app: front }
  strategy:
    type: RollingUpdate
    rollingUpdate: { maxUnavailable: 0, maxSurge: 1 }
  template:
    metadata:
      labels: { app: front }
    spec:
      automountServiceAccountToken: false   # le front n'appelle jamais l'API Kubernetes
      securityContext:
        runAsNonRoot: true
        seccompProfile: { type: RuntimeDefault }
      containers:
      - name: front
        image: registry.cloudpizza.fr/front@sha256:4be1c0f3...
        ports:
        - containerPort: 8080
        resources:
          requests: { cpu: 100m, memory: 128Mi }
          limits:   { cpu: 500m, memory: 256Mi }
        readinessProbe:
          httpGet: { path: /pret, port: 8080 }
          periodSeconds: 5
        securityContext:
          allowPrivilegeEscalation: false
          readOnlyRootFilesystem: true
          capabilities: { drop: ["ALL"] }`
  },
  n: {
    kcna: ["maxUnavailable: 0 + readinessProbe : une nouvelle version ne reçoit du trafic que lorsqu'elle est prête."],
    kcsa: ["Le même bloc securityContext revient dans chaque Deployment : c'est ce qu'exige le profil restricted.", "readOnlyRootFilesystem empêche un attaquant d'écrire des outils dans le conteneur."]
  },
  r: ["kcna/01-kubernetes-fundamentals/02-core-concepts/08-replicaset-deployment", "kcna/03-cloud-native-application-delivery/01-application-delivery/04-strategies-de-deploiement", "kcsa/01-overview-of-cloud-native-security/06-workload-and-application-code-security/02-securitycontext"]
},

/* ------------------------------------------------------------------ */
{ path: "base/front/service.yaml",
  s: {
kcna: `apiVersion: v1
kind: Service
metadata:
  name: front
spec:
  type: ClusterIP                      # exposé à Internet par la Gateway, pas directement
  selector: { app: front }
  ports:
  - port: 80
    targetPort: 8080`
  },
  n: {
    kcna: ["Le selector doit correspondre exactement aux labels des Pods, sinon le Service n'a aucun endpoint."]
  },
  r: ["kcna/02-container-orchestration/01-networking/02-services"]
},

/* ------------------------------------------------------------------ */
{ path: "base/commandes/configmap.yaml",
  s: {
kcna: `apiVersion: v1
kind: ConfigMap
metadata:
  name: commandes-config
data:
  DATABASE_URL: "postgres://commandes@postgres-0.postgres:5432/commandes"
  REDIS_URL: "redis://redis:6379"
  CUISINE_URL: "http://cuisine"
  PAIEMENT_URL: "http://paiement"
  LOG_LEVEL: "info"`
  },
  n: {
    kcna: ["Pas de mot de passe ici : un ConfigMap n'est pas fait pour les données sensibles.", "Les variables d'environnement ne sont lues qu'au démarrage : après une modification, il faut relancer les Pods."]
  },
  r: ["kcna/01-kubernetes-fundamentals/02-core-concepts/11-configmap-secret", "kcna/02-container-orchestration/01-networking/03-dns"]
},

/* ------------------------------------------------------------------ */
{ path: "base/commandes/deployment.yaml",
  s: {
kcna: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: commandes
  labels: { app: commandes }
spec:
  # pas de replicas ici : c'est le HPA (commandes/hpa.yaml) qui décide du nombre de Pods
  selector:
    matchLabels: { app: commandes }
  template:
    metadata:
      labels: { app: commandes }
    spec:
      containers:
      - name: commandes
        image: registry.cloudpizza.fr/commandes:2.3
        ports:
        - containerPort: 8080
        envFrom:
        - configMapRef: { name: commandes-config }
        env:
        - name: DATABASE_PASSWORD
          valueFrom:
            secretKeyRef: { name: postgres-secret, key: password }
        resources:
          requests: { cpu: 250m, memory: 256Mi }
          limits:   { cpu: "1", memory: 512Mi }
        readinessProbe:                 # retirer le Pod du Service s'il ne répond plus
          httpGet: { path: /pret, port: 8080 }
          periodSeconds: 5
        livenessProbe:                  # redémarrer le conteneur s'il est bloqué
          httpGet: { path: /vivant, port: 8080 }
          initialDelaySeconds: 15
          periodSeconds: 10`,
kcsa: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: commandes
  labels: { app: commandes }
spec:
  # pas de replicas ici : c'est le HPA (commandes/hpa.yaml) qui décide du nombre de Pods
  selector:
    matchLabels: { app: commandes }
  template:
    metadata:
      labels: { app: commandes }
    spec:
      automountServiceAccountToken: false
      securityContext:
        runAsNonRoot: true
        runAsUser: 10001
        seccompProfile: { type: RuntimeDefault }
      containers:
      - name: commandes
        image: registry.cloudpizza.fr/commandes@sha256:7d10aa92...
        ports:
        - containerPort: 8080
        envFrom:
        - configMapRef: { name: commandes-config }
        volumeMounts:                   # le mot de passe en fichier plutôt qu'en variable
        - name: db
          mountPath: /run/secrets/db
          readOnly: true
        resources:
          requests: { cpu: 250m, memory: 256Mi }
          limits:   { cpu: "1", memory: 512Mi }
        readinessProbe:
          httpGet: { path: /pret, port: 8080 }
          periodSeconds: 5
        livenessProbe:
          httpGet: { path: /vivant, port: 8080 }
          initialDelaySeconds: 15
          periodSeconds: 10
        securityContext:
          allowPrivilegeEscalation: false
          readOnlyRootFilesystem: true
          capabilities: { drop: ["ALL"] }
      volumes:
      - name: db
        secret:
          secretName: postgres-secret
          items: [{ key: password, path: password }]`
  },
  n: {
    kcna: ["readiness et liveness ne servent pas à la même chose : retirer du trafic ou redémarrer."],
    kcsa: ["Une variable d'environnement fuit facilement (logs de crash, /proc/<pid>/environ, outils de debug). Un fichier monté en lecture seule est un peu plus discret.", "runAsUser: 10001 : un UID sans correspondance sur le node."]
  },
  r: ["kcna/01-kubernetes-fundamentals/02-core-concepts/08-replicaset-deployment", "kcna/01-kubernetes-fundamentals/02-core-concepts/11-configmap-secret", "kcsa/03-kubernetes-security-fundamentals/03-secrets/01-ce-que-protege-un-secret"]
},

/* ------------------------------------------------------------------ */
{ path: "base/commandes/service.yaml",
  s: {
kcna: `apiVersion: v1
kind: Service
metadata:
  name: commandes
spec:
  selector: { app: commandes }
  ports:
  - port: 80
    targetPort: 8080`
  },
  n: { kcna: ["Les autres services l'appellent par son nom DNS : http://commandes (même namespace)."] },
  r: ["kcna/02-container-orchestration/01-networking/02-services", "kcna/02-container-orchestration/01-networking/03-dns"]
},

/* ------------------------------------------------------------------ */
{ path: "base/commandes/hpa.yaml",
  s: {
kcna: `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: commandes
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: commandes
  minReplicas: 3
  maxReplicas: 15                       # la mi-temps du match : jusqu'à 15 Pods
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70          # en % des requests CPU (250m ici)`
  },
  n: { kcna: ["Le HPA calcule l'utilisation par rapport aux requests : sans requests CPU, il ne peut rien calculer.", "Il lit les métriques via metrics-server."] },
  r: ["kcna/01-kubernetes-fundamentals/04-scheduling/05-autoscaling-hpa-vpa-ca", "kcna/01-kubernetes-fundamentals/04-scheduling/02-requests-limits"]
},

/* ------------------------------------------------------------------ */
{ path: "base/paiement/secret.yaml",
  s: {
kcna: `apiVersion: v1
kind: Secret
metadata:
  name: paiement-secret
type: Opaque
stringData:                            # écrit en clair, stocké en base64 (PAS chiffré)
  BANQUE_API_KEY: "sk_live_51Hc...remplacer"
---
apiVersion: v1
kind: Secret
metadata:
  name: postgres-secret
type: Opaque
stringData:
  password: "Pizz4-Marg3rita!"`
  },
  n: { kcna: ["⚠️ Un Secret dans Git, c'est un mot de passe lisible par toute personne qui a accès au dépôt. C'est exactement ce que la KCSA va corriger.", "base64 est un encodage, pas un chiffrement."] },
  r: ["kcna/01-kubernetes-fundamentals/02-core-concepts/11-configmap-secret", "kcsa/03-kubernetes-security-fundamentals/03-secrets/01-ce-que-protege-un-secret"]
},

/* ------------------------------------------------------------------ */
{ path: "base/paiement/external-secret.yaml",
  s: {
kcsa: `# Le dépôt ne contient plus aucun secret : seulement OÙ le chercher.
# External Secrets Operator lit le coffre et crée le Secret Kubernetes.
apiVersion: external-secrets.io/v1
kind: ExternalSecret
metadata:
  name: paiement-secret
spec:
  refreshInterval: 1h                   # suit les rotations faites dans le coffre
  secretStoreRef:
    kind: ClusterSecretStore
    name: coffre-cloudpizza
  target:
    name: paiement-secret               # le Secret Kubernetes créé
  data:
  - secretKey: BANQUE_API_KEY
    remoteRef: { key: prod/paiement, property: banque_api_key }
---
apiVersion: external-secrets.io/v1
kind: ExternalSecret
metadata:
  name: postgres-secret
spec:
  refreshInterval: 1h
  secretStoreRef:
    kind: ClusterSecretStore
    name: coffre-cloudpizza
  target:
    name: postgres-secret
  data:
  - secretKey: password
    remoteRef: { key: prod/postgres, property: password }`
  },
  n: { kcsa: ["Après l'incident, le mot de passe PostgreSQL a été changé dans le coffre : il n'a jamais été réécrit dans Git.", "Le Secret Kubernetes existe toujours dans le cluster : il faut aussi le chiffrement au repos d'etcd et un RBAC strict."] },
  r: ["kcsa/03-kubernetes-security-fundamentals/03-secrets/02-chiffrer-et-externaliser"]
},

/* ------------------------------------------------------------------ */
{ path: "base/paiement/deployment.yaml",
  s: {
kcna: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: paiement
  labels: { app: paiement }
spec:
  replicas: 2
  selector:
    matchLabels: { app: paiement }
  template:
    metadata:
      labels: { app: paiement }
    spec:
      containers:
      - name: paiement
        image: registry.cloudpizza.fr/paiement:2.0     # image distroless : pas de shell
        ports:
        - containerPort: 8080
        envFrom:
        - secretRef: { name: paiement-secret }
        resources:
          requests: { cpu: 100m, memory: 128Mi }
          limits:   { memory: 256Mi }
        readinessProbe:
          httpGet: { path: /pret, port: 8080 }`,
kcsa: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: paiement
  labels: { app: paiement }
spec:
  replicas: 2
  selector:
    matchLabels: { app: paiement }
  template:
    metadata:
      labels: { app: paiement }
    spec:
      automountServiceAccountToken: false
      securityContext:
        runAsNonRoot: true
        seccompProfile: { type: RuntimeDefault }
      containers:
      - name: paiement
        image: registry.cloudpizza.fr/paiement@sha256:c81e77d0...
        ports:
        - containerPort: 8080
        envFrom:
        - secretRef: { name: paiement-secret }
        resources:
          requests: { cpu: 100m, memory: 128Mi }
          limits:   { cpu: 500m, memory: 256Mi }
        readinessProbe:
          httpGet: { path: /pret, port: 8080 }
        securityContext:
          allowPrivilegeEscalation: false
          readOnlyRootFilesystem: true
          capabilities: { drop: ["ALL"] }`
  },
  n: { kcna: ["Image distroless : pour déboguer, on utilise kubectl debug et un conteneur éphémère."], kcsa: ["Le paiement ne joint que la banque et rien d'autre : voir reseau/networkpolicies.yaml."] },
  r: ["kcna/03-cloud-native-application-delivery/02-debugging/02-kubectl-debug-conteneurs-ephemeres", "kcsa/01-overview-of-cloud-native-security/05-artifact-repository-and-image-security/01-construire-une-image-sure"]
},

/* ------------------------------------------------------------------ */
{ path: "base/paiement/service.yaml",
  s: {
kcna: `apiVersion: v1
kind: Service
metadata:
  name: paiement
spec:
  selector: { app: paiement }           # pas "payment" (voir l'enquête du 503)
  ports:
  - port: 80
    targetPort: 8080`
  },
  n: { kcna: ["Ce selector a déjà causé une panne : il cherchait app=payment."] },
  r: ["kcna/02-container-orchestration/04-troubleshooting/04-enquetes-cloudpizza", "kcna/01-kubernetes-fundamentals/03-administration/04-labels-selectors-annotations"]
},

/* ------------------------------------------------------------------ */
{ path: "base/cuisine/deployment.yaml",
  s: {
kcna: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: cuisine
  labels: { app: cuisine }
spec:
  replicas: 2
  selector:
    matchLabels: { app: cuisine }
  template:
    metadata:
      labels: { app: cuisine }
    spec:
      containers:
      - name: cuisine
        image: registry.cloudpizza.fr/cuisine:1.4
        ports:
        - containerPort: 8080
        resources:
          requests: { cpu: 100m, memory: 1Gi }   # 1Gi, pas 16Gi (voir l'enquête du Pending)
          limits:   { memory: 1Gi }
        readinessProbe:
          httpGet: { path: /pret, port: 8080 }`,
kcsa: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: cuisine
  labels: { app: cuisine }
spec:
  replicas: 2
  selector:
    matchLabels: { app: cuisine }
  template:
    metadata:
      labels: { app: cuisine }
    spec:
      automountServiceAccountToken: false
      securityContext:
        runAsNonRoot: true
        seccompProfile: { type: RuntimeDefault }
      containers:
      - name: cuisine
        image: registry.cloudpizza.fr/cuisine@sha256:e02b3f41...
        ports:
        - containerPort: 8080
        resources:
          requests: { cpu: 100m, memory: 1Gi }
          limits:   { cpu: 500m, memory: 1Gi }
        readinessProbe:
          httpGet: { path: /pret, port: 8080 }
        securityContext:
          allowPrivilegeEscalation: false
          readOnlyRootFilesystem: true
          capabilities: { drop: ["ALL"] }`
  },
  n: { kcna: ["Une request trop grosse rend le Pod impossible à placer : il reste Pending."], kcsa: ["Même durcissement que les autres services."] },
  r: ["kcna/01-kubernetes-fundamentals/04-scheduling/02-requests-limits", "kcna/02-container-orchestration/04-troubleshooting/04-enquetes-cloudpizza"]
},

/* ------------------------------------------------------------------ */
{ path: "base/cuisine/service.yaml",
  s: {
kcna: `apiVersion: v1
kind: Service
metadata:
  name: cuisine
spec:
  selector: { app: cuisine }
  ports:
  - port: 80
    targetPort: 8080`
  },
  n: { kcna: ["Appelé par commandes quand une commande est payée."] },
  r: ["kcna/02-container-orchestration/01-networking/02-services"]
},

/* ------------------------------------------------------------------ */
{ path: "base/livraison/rbac.yaml",
  s: {
kcna: `# « Pour aller vite » : livraison lit les ConfigMaps de son namespace…
# …et on a tout ajouté au cas où.
apiVersion: v1
kind: ServiceAccount
metadata:
  name: livraison
---
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: livraison
rules:
- apiGroups: [""]
  resources: ["configmaps", "secrets", "pods"]      # ⚠️ secrets et pods en trop
  verbs: ["get", "list", "watch", "create"]          # ⚠️ create en trop
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: livraison
subjects:
- kind: ServiceAccount
  name: livraison
  namespace: cloudpizza
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: Role
  name: livraison`,
kcsa: `# livraison a seulement besoin de lire SON ConfigMap (zones de livraison).
apiVersion: v1
kind: ServiceAccount
metadata:
  name: livraison
automountServiceAccountToken: false     # monté explicitement dans le Pod, avec un jeton court
---
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: livraison
rules:
- apiGroups: [""]
  resources: ["configmaps"]
  resourceNames: ["livraison-config"]   # un seul objet, nommé
  verbs: ["get", "watch"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: livraison
subjects:
- kind: ServiceAccount
  name: livraison
  namespace: cloudpizza
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: Role
  name: livraison`
  },
  n: {
    kcna: ["C'est ce Role qui a permis les étapes ③ (lire les Secrets) et ④ (créer un Pod privilégié) de l'attaque."],
    kcsa: ["resourceNames limite à un objet précis. Attention : il ne fonctionne pas avec list (on ne connaît pas les noms à l'avance)."]
  },
  r: ["kcna/02-container-orchestration/03-security/03-rbac-serviceaccount", "kcsa/03-kubernetes-security-fundamentals/02-authorization/02-rbac-moindre-privilege", "kcsa/04-kubernetes-threat-model/03-privilege-escalation/01-escalade-de-privileges"]
},

/* ------------------------------------------------------------------ */
{ path: "base/livraison/deployment.yaml",
  s: {
kcna: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: livraison
  labels: { app: livraison }
spec:
  replicas: 2
  selector:
    matchLabels: { app: livraison }
  template:
    metadata:
      labels: { app: livraison }
    spec:
      serviceAccountName: livraison     # jeton monté automatiquement (défaut)
      containers:
      - name: livraison
        image: registry.cloudpizza.fr/livraison:2.0
        ports:
        - containerPort: 8080
        envFrom:
        - configMapRef: { name: livraison-config }
        resources:
          requests: { cpu: 100m, memory: 256Mi }
          limits:   { memory: 256Mi }
        readinessProbe:
          httpGet: { path: /pret, port: 8080 }`,
kcsa: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: livraison
  labels: { app: livraison }
spec:
  replicas: 2
  selector:
    matchLabels: { app: livraison }
  template:
    metadata:
      labels: { app: livraison }
    spec:
      serviceAccountName: livraison
      automountServiceAccountToken: false
      securityContext:
        runAsNonRoot: true
        runAsUser: 10001
        seccompProfile: { type: RuntimeDefault }
      containers:
      - name: livraison
        image: registry.cloudpizza.fr/livraison@sha256:9f2c...
        ports:
        - containerPort: 8080
        envFrom:
        - configMapRef: { name: livraison-config }
        volumeMounts:
        - name: jeton-api
          mountPath: /var/run/secrets/tokens
          readOnly: true
        resources:
          requests: { cpu: 100m, memory: 256Mi }
          limits:   { cpu: 500m, memory: 512Mi }
        readinessProbe:
          httpGet: { path: /pret, port: 8080 }
        securityContext:
          allowPrivilegeEscalation: false
          readOnlyRootFilesystem: true
          capabilities: { drop: ["ALL"] }
      volumes:
      - name: jeton-api                 # jeton projeté : court, lié au Pod, renouvelé par le kubelet
        projected:
          sources:
          - serviceAccountToken:
              path: token
              expirationSeconds: 600
              audience: https://kubernetes.default.svc`
  },
  n: {
    kcna: ["Le service par lequel l'attaquant est entré (étape ①) : conteneur root, jeton monté, aucun securityContext."],
    kcsa: ["Le jeton existe encore (livraison lit son ConfigMap), mais il expire en 10 minutes et ne donne presque aucun droit.", "La faille applicative elle-même se corrige dans le code et les dépendances (scan, SBOM)."]
  },
  r: ["kcsa/00-prologue/02-la-nuit-ou-cloudpizza-a-ete-piratee", "kcsa/03-kubernetes-security-fundamentals/01-authentication/02-serviceaccounts-et-tokens", "kcsa/01-overview-of-cloud-native-security/06-workload-and-application-code-security/02-securitycontext"]
},

/* ------------------------------------------------------------------ */
{ path: "base/livraison/service.yaml",
  s: {
kcna: `apiVersion: v1
kind: Service
metadata:
  name: livraison
spec:
  selector: { app: livraison }
  ports:
  - port: 8080
    targetPort: 8080`
  },
  n: { kcna: ["Depuis un autre namespace, il faut le nom complet : livraison.cloudpizza (voir l'enquête de la recette)."] },
  r: ["kcna/02-container-orchestration/01-networking/03-dns", "kcna/03-cloud-native-application-delivery/02-debugging/03-enquetes-applicatives"]
},

/* ------------------------------------------------------------------ */
{ path: "base/postgres/service.yaml",
  s: {
kcna: `apiVersion: v1
kind: Service
metadata:
  name: postgres
spec:
  clusterIP: None                       # headless : un nom DNS par Pod (postgres-0.postgres…)
  selector: { app: postgres }
  ports:
  - port: 5432`
  },
  n: { kcna: ["Un Service headless n'a pas d'IP virtuelle : le DNS renvoie directement les IP des Pods."] },
  r: ["kcna/01-kubernetes-fundamentals/02-core-concepts/09-daemonset-statefulset", "kcna/02-container-orchestration/01-networking/03-dns"]
},

/* ------------------------------------------------------------------ */
{ path: "base/postgres/statefulset.yaml",
  s: {
kcna: `apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: postgres
spec:
  serviceName: postgres
  replicas: 3
  selector:
    matchLabels: { app: postgres }
  template:
    metadata:
      labels: { app: postgres }
    spec:
      containers:
      - name: postgres
        image: postgres:17
        ports:
        - containerPort: 5432
        env:
        - name: POSTGRES_PASSWORD
          valueFrom:
            secretKeyRef: { name: postgres-secret, key: password }
        volumeMounts:
        - name: donnees
          mountPath: /var/lib/postgresql/data
        resources:
          requests: { cpu: 500m, memory: 1Gi }
          limits:   { memory: 2Gi }
  volumeClaimTemplates:                 # un disque par Pod : donnees-postgres-0, -1, -2
  - metadata:
      name: donnees
    spec:
      storageClassName: rapide
      accessModes: ["ReadWriteOnce"]
      resources:
        requests:
          storage: 20Gi`,
kcsa: `apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: postgres
spec:
  serviceName: postgres
  replicas: 3
  selector:
    matchLabels: { app: postgres }
  template:
    metadata:
      labels: { app: postgres }
    spec:
      automountServiceAccountToken: false
      securityContext:
        runAsNonRoot: true
        runAsUser: 999                  # l'utilisateur postgres de l'image
        fsGroup: 999                    # le volume appartient à ce groupe
        seccompProfile: { type: RuntimeDefault }
      containers:
      - name: postgres
        image: registry.cloudpizza.fr/mirroir/postgres@sha256:5b0e9c...   # copie scannée dans NOTRE registre
        ports:
        - containerPort: 5432
        env:
        - name: POSTGRES_PASSWORD_FILE
          value: /run/secrets/db/password
        volumeMounts:
        - name: donnees
          mountPath: /var/lib/postgresql/data
        - name: db
          mountPath: /run/secrets/db
          readOnly: true
        resources:
          requests: { cpu: 500m, memory: 1Gi }
          limits:   { cpu: "2", memory: 2Gi }
        securityContext:
          allowPrivilegeEscalation: false
          capabilities: { drop: ["ALL"] }
      volumes:
      - name: db
        secret:
          secretName: postgres-secret
          items: [{ key: password, path: password }]
  volumeClaimTemplates:
  - metadata:
      name: donnees
    spec:
      storageClassName: rapide-chiffree   # disques chiffrés par le fournisseur
      accessModes: ["ReadWriteOnce"]
      resources:
        requests:
          storage: 20Gi`
  },
  n: {
    kcna: ["Chaque Pod garde son nom et son disque, même s'il est recréé."],
    kcsa: ["postgres:17 venait directement de Docker Hub : il est maintenant copié, scanné et épinglé dans le registre de l'entreprise.", "Pas de readOnlyRootFilesystem ici : PostgreSQL écrit aussi hors de son volume. Ce n'est pas exigé par le profil restricted."]
  },
  r: ["kcna/01-kubernetes-fundamentals/02-core-concepts/09-daemonset-statefulset", "kcna/02-container-orchestration/02-storage/03-storageclass-et-csi", "kcsa/02-kubernetes-cluster-component-security/10-storage/01-volumes-et-donnees", "kcsa/05-platform-security/02-image-repository/01-un-registre-de-confiance"]
},

/* ------------------------------------------------------------------ */
{ path: "base/redis/deployment.yaml",
  s: {
kcna: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: redis
  labels: { app: redis }
spec:
  replicas: 1                           # simple cache du menu : on accepte de le perdre
  selector:
    matchLabels: { app: redis }
  template:
    metadata:
      labels: { app: redis }
    spec:
      containers:
      - name: redis
        image: redis:7
        ports:
        - containerPort: 6379
        resources:
          requests: { cpu: 50m, memory: 64Mi }
          limits:   { memory: 256Mi }
        volumeMounts:
        - name: cache
          mountPath: /data
      volumes:
      - name: cache
        emptyDir: {}                    # effacé quand le Pod disparaît : très bien pour un cache`,
kcsa: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: redis
  labels: { app: redis }
spec:
  replicas: 1
  selector:
    matchLabels: { app: redis }
  template:
    metadata:
      labels: { app: redis }
    spec:
      automountServiceAccountToken: false
      securityContext:
        runAsNonRoot: true
        runAsUser: 999
        seccompProfile: { type: RuntimeDefault }
      containers:
      - name: redis
        image: registry.cloudpizza.fr/mirroir/redis@sha256:a1f5d2...
        ports:
        - containerPort: 6379
        resources:
          requests: { cpu: 50m, memory: 64Mi }
          limits:   { cpu: 250m, memory: 256Mi }
        volumeMounts:
        - name: cache
          mountPath: /data
        securityContext:
          allowPrivilegeEscalation: false
          readOnlyRootFilesystem: true  # Redis n'écrit que dans /data
          capabilities: { drop: ["ALL"] }
      volumes:
      - name: cache
        emptyDir: { sizeLimit: 256Mi }`
  },
  n: { kcna: ["emptyDir vit et meurt avec le Pod : parfait pour un cache, interdit pour une base."], kcsa: ["sizeLimit évite qu'un Pod remplisse le disque du node (déni de service)."] },
  r: ["kcna/02-container-orchestration/02-storage/01-volumes", "kcsa/04-kubernetes-threat-model/07-denial-of-service/01-deni-de-service"]
},

/* ------------------------------------------------------------------ */
{ path: "base/redis/service.yaml",
  s: {
kcna: `apiVersion: v1
kind: Service
metadata:
  name: redis
spec:
  selector: { app: redis }
  ports:
  - port: 6379`
  },
  n: { kcna: ["Sans targetPort, il prend la valeur de port (6379)."] },
  r: ["kcna/02-container-orchestration/01-networking/02-services"]
},

/* ------------------------------------------------------------------ */
{ path: "base/jobs/migration-job.yaml",
  s: {
kcna: `# Lancé par la CI avant chaque nouvelle version de commandes.
apiVersion: batch/v1
kind: Job
metadata:
  name: migration-v2-3
spec:
  backoffLimit: 2                       # 3 essais au total, puis le Job est en échec
  ttlSecondsAfterFinished: 86400        # nettoyé automatiquement après 24 h
  template:
    spec:
      restartPolicy: Never
      containers:
      - name: migration
        image: registry.cloudpizza.fr/commandes:2.3
        command: ["./migrer", "--jusqua", "2.3"]
        envFrom:
        - configMapRef: { name: commandes-config }`,
kcsa: `apiVersion: batch/v1
kind: Job
metadata:
  name: migration-v2-3
spec:
  backoffLimit: 2
  ttlSecondsAfterFinished: 86400
  activeDeadlineSeconds: 900            # une migration bloquée ne tourne pas indéfiniment
  template:
    spec:
      restartPolicy: Never
      automountServiceAccountToken: false
      securityContext:
        runAsNonRoot: true
        seccompProfile: { type: RuntimeDefault }
      containers:
      - name: migration
        image: registry.cloudpizza.fr/commandes@sha256:7d10aa92...
        command: ["./migrer", "--jusqua", "2.3"]
        envFrom:
        - configMapRef: { name: commandes-config }
        resources:
          requests: { cpu: 100m, memory: 128Mi }
          limits:   { cpu: 500m, memory: 256Mi }
        securityContext:
          allowPrivilegeEscalation: false
          readOnlyRootFilesystem: true
          capabilities: { drop: ["ALL"] }`
  },
  n: { kcna: ["Un Job va jusqu'au bout puis s'arrête : restartPolicy ne peut pas être Always."], kcsa: ["Les Jobs aussi passent par Pod Security et le quota : ils ont besoin du même securityContext et de resources."] },
  r: ["kcna/01-kubernetes-fundamentals/02-core-concepts/10-job-cronjob"]
},

/* ------------------------------------------------------------------ */
{ path: "base/jobs/rapports-cronjob.yaml",
  s: {
kcna: `# Chaque nuit à 2 h : le chiffre d'affaires de chaque pizzeria pour Bruno.
apiVersion: batch/v1
kind: CronJob
metadata:
  name: rapports
spec:
  schedule: "0 2 * * *"
  timeZone: "Europe/Paris"
  concurrencyPolicy: Forbid             # ne pas lancer si le précédent tourne encore
  successfulJobsHistoryLimit: 3
  jobTemplate:
    spec:
      template:
        spec:
          restartPolicy: OnFailure
          containers:
          - name: rapports
            image: registry.cloudpizza.fr/rapports:2.0`,
kcsa: `apiVersion: batch/v1
kind: CronJob
metadata:
  name: rapports
spec:
  schedule: "0 2 * * *"
  timeZone: "Europe/Paris"
  concurrencyPolicy: Forbid
  successfulJobsHistoryLimit: 3
  jobTemplate:
    spec:
      template:
        spec:
          restartPolicy: OnFailure
          automountServiceAccountToken: false
          securityContext:
            runAsNonRoot: true
            seccompProfile: { type: RuntimeDefault }
          containers:
          - name: rapports
            image: registry.cloudpizza.fr/rapports@sha256:0c3d81...
            resources:
              requests: { cpu: 100m, memory: 128Mi }
              limits:   { cpu: 500m, memory: 512Mi }
            securityContext:
              allowPrivilegeEscalation: false
              readOnlyRootFilesystem: true
              capabilities: { drop: ["ALL"] }`
  },
  n: { kcna: ["Le format cron : minute, heure, jour du mois, mois, jour de la semaine."], kcsa: ["Un CronJob inconnu est un signe de persistance (étape ⑤ de l'attaque) : on compare toujours le cluster au dépôt."] },
  r: ["kcna/01-kubernetes-fundamentals/02-core-concepts/10-job-cronjob", "kcsa/04-kubernetes-threat-model/04-persistence/01-persistance"]
},

/* ------------------------------------------------------------------ */
{ path: "base/reseau/httproute.yaml",
  s: {
kcna: `# La Gateway "passerelle-publique" est gérée par l'équipe plateforme (namespace infra).
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: cloudpizza
spec:
  parentRefs:
  - name: passerelle-publique
    namespace: infra
  hostnames: ["cloudpizza.fr"]
  rules:
  - matches:
    - path: { type: PathPrefix, value: /api }
    backendRefs:
    - name: commandes
      port: 80
  - matches:
    - path: { type: PathPrefix, value: / }
    backendRefs:
    - name: front
      port: 80`,
kcsa: `apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: cloudpizza
spec:
  parentRefs:
  - name: passerelle-publique
    namespace: infra
    sectionName: https                  # seulement l'écoute HTTPS (TLS terminé par la Gateway)
  hostnames: ["cloudpizza.fr"]
  rules:
  - matches:
    - path: { type: PathPrefix, value: /api }
    backendRefs:
    - name: commandes
      port: 80
  - matches:
    - path: { type: PathPrefix, value: / }
    backendRefs:
    - name: front
      port: 80
# Seuls front et commandes sont exposés. paiement, cuisine, livraison,
# postgres et redis ne sont joignables que depuis l'intérieur du cluster.`
  },
  n: { kcna: ["Le rôle de la Gateway (plateforme) et celui de la route (équipe applicative) sont séparés : c'est l'intérêt de la Gateway API."], kcsa: ["Exposer le moins de services possible réduit la surface d'attaque."] },
  r: ["kcna/02-container-orchestration/01-networking/04-ingress-et-gateway-api", "kcsa/05-platform-security/05-connectivity/01-les-chemins-reseau-du-cluster"]
},

/* ------------------------------------------------------------------ */
{ path: "base/reseau/networkpolicies.yaml",
  s: {
kcsa: `# 1. Tout est interdit par défaut, en entrée comme en sortie.
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny
spec:
  podSelector: {}                       # tous les Pods du namespace
  policyTypes: ["Ingress", "Egress"]
---
# 2. Tout le monde peut faire des requêtes DNS (sinon plus rien ne marche).
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: autoriser-dns
spec:
  podSelector: {}
  policyTypes: ["Egress"]
  egress:
  - to:
    - namespaceSelector:
        matchLabels: { kubernetes.io/metadata.name: kube-system }
      podSelector:
        matchLabels: { k8s-app: kube-dns }
    ports:
    - { protocol: UDP, port: 53 }
    - { protocol: TCP, port: 53 }
---
# 3. La Gateway peut joindre front et commandes.
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: depuis-la-gateway
spec:
  podSelector:
    matchExpressions:
    - { key: app, operator: In, values: [front, commandes] }
  policyTypes: ["Ingress"]
  ingress:
  - from:
    - namespaceSelector:
        matchLabels: { kubernetes.io/metadata.name: infra }
    ports:
    - { protocol: TCP, port: 8080 }
---
# 4. Seul commandes parle à postgres (et postgres à lui-même, pour la réplication).
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: postgres-entree
spec:
  podSelector:
    matchLabels: { app: postgres }
  policyTypes: ["Ingress"]
  ingress:
  - from:
    - podSelector:
        matchExpressions:
        - { key: app, operator: In, values: [commandes, postgres] }
    ports:
    - { protocol: TCP, port: 5432 }
---
# 5. commandes peut appeler postgres, redis, cuisine et paiement.
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: commandes-sortie
spec:
  podSelector:
    matchLabels: { app: commandes }
  policyTypes: ["Egress"]
  egress:
  - to:
    - podSelector:
        matchExpressions:
        - { key: app, operator: In, values: [postgres, redis, cuisine, paiement] }
---
# 6. paiement ne sort que vers la banque (et jamais vers les métadonnées du cloud).
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: paiement-sortie
spec:
  podSelector:
    matchLabels: { app: paiement }
  policyTypes: ["Egress"]
  egress:
  - to:
    - ipBlock:
        cidr: 203.0.113.0/24            # l'API de la banque
    ports:
    - { protocol: TCP, port: 443 }
# … et les règles d'entrée symétriques (redis, cuisine, paiement depuis commandes ;
# livraison depuis front) suivent le même modèle.`
  },
  n: { kcsa: ["Étape ⑥ de l'attaque : sans NetworkPolicy, le Pod compromis de livraison a joint postgres et le serveur de métadonnées du cloud (169.254.169.254).", "Une connexion doit être autorisée DEUX fois : en sortie chez l'appelant, en entrée chez l'appelé.", "Ces règles ne s'appliquent que si le CNI les gère (Calico, Cilium…)."] },
  r: ["kcsa/03-kubernetes-security-fundamentals/07-network-policy/01-default-deny-ingress-egress", "kcsa/03-kubernetes-security-fundamentals/07-network-policy/02-selecteurs-et-pieges", "kcna/02-container-orchestration/03-security/05-networkpolicy", "kcsa/04-kubernetes-threat-model/05-attacker-on-the-network/01-attaquant-sur-le-reseau"]
},

/* ------------------------------------------------------------------ */
{ path: "plateforme/storageclass.yaml",
  s: {
kcna: `apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: rapide
provisioner: ebs.csi.aws.com            # le pilote CSI du fournisseur
parameters:
  type: gp3
reclaimPolicy: Delete
allowVolumeExpansion: true
volumeBindingMode: WaitForFirstConsumer # créer le disque dans la zone du node choisi`,
kcsa: `apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: rapide
provisioner: ebs.csi.aws.com
parameters:
  type: gp3
reclaimPolicy: Delete
allowVolumeExpansion: true
volumeBindingMode: WaitForFirstConsumer
---
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: rapide-chiffree
provisioner: ebs.csi.aws.com
parameters:
  type: gp3
  encrypted: "true"                     # chiffrement du disque par le fournisseur (clé KMS)
reclaimPolicy: Retain                   # données de la base : on ne supprime pas le disque avec le PVC
allowVolumeExpansion: true
volumeBindingMode: WaitForFirstConsumer`
  },
  n: { kcna: ["WaitForFirstConsumer évite de créer un disque dans une zone où le Pod ne pourra pas aller."], kcsa: ["Retain : supprimer le PVC par erreur ne détruit plus les données de la base."] },
  r: ["kcna/02-container-orchestration/02-storage/03-storageclass-et-csi", "kcsa/02-kubernetes-cluster-component-security/10-storage/01-volumes-et-donnees"]
},

/* ------------------------------------------------------------------ */
{ path: "plateforme/control-plane/audit-policy.yaml",
  s: {
kcsa: `# Fichier lu par l'API server (--audit-policy-file). Pas appliqué avec kubectl.
apiVersion: audit.k8s.io/v1
kind: Policy
omitStages: ["RequestReceived"]
rules:
# Secrets, ConfigMaps, tokens : qui y a accédé, mais SANS écrire leur contenu dans le journal
- level: Metadata
  resources:
  - group: ""
    resources: ["secrets", "configmaps", "serviceaccounts/token"]
# exec, attach, port-forward : les gestes d'un attaquant (ou d'un admin pressé)
- level: RequestResponse
  resources:
  - group: ""
    resources: ["pods/exec", "pods/attach", "pods/portforward"]
# création ou modification de Pods, RBAC, CronJobs : tout le détail
- level: RequestResponse
  verbs: ["create", "update", "patch", "delete"]
  resources:
  - group: ""
    resources: ["pods"]
  - group: "rbac.authorization.k8s.io"
  - group: "batch"
    resources: ["cronjobs"]
# le bruit : lectures du kubelet et des health checks
- level: None
  users: ["system:kube-proxy"]
- level: None
  nonResourceURLs: ["/healthz*", "/readyz*", "/livez*"]
# tout le reste : les métadonnées
- level: Metadata`
  },
  n: { kcsa: ["La première règle qui correspond gagne : l'ordre compte.", "Avec cette politique, la lecture des Secrets par le jeton de livraison (étape ③) et la création du Pod privilégié (étape ④) auraient été enregistrées."] },
  r: ["kcsa/03-kubernetes-security-fundamentals/08-audit-logging/01-politique-d-audit"]
},

/* ------------------------------------------------------------------ */
{ path: "plateforme/control-plane/encryption-config.yaml",
  s: {
kcsa: `# Fichier lu par l'API server (--encryption-provider-config).
apiVersion: apiserver.config.k8s.io/v1
kind: EncryptionConfiguration
resources:
- resources: ["secrets"]
  providers:
  - kms:                                # la clé de chiffrement reste dans le KMS du fournisseur
      apiVersion: v2
      name: kms-cloudpizza
      endpoint: unix:///var/run/kms-plugin/socket.sock
  - identity: {}                        # en dernier : permet encore de LIRE les anciens Secrets non chiffrés`
  },
  n: { kcsa: ["Le premier provider chiffre les nouvelles écritures ; les suivants servent seulement à relire.", "Les Secrets existants ne sont chiffrés que lorsqu'ils sont réécrits (on les réécrit tous après avoir activé le chiffrement)."] },
  r: ["kcsa/03-kubernetes-security-fundamentals/03-secrets/02-chiffrer-et-externaliser", "kcsa/02-kubernetes-cluster-component-security/02-etcd/01-proteger-etcd"]
}

  ]
};
