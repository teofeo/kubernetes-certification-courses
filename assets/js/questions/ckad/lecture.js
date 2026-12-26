/* CKAD · Atelier de lecture : manifeste ou fichier (t: "yaml") ou sortie de commande (t: "sortie"). */

/* ---------- Domaine 1 ---------- */
(window.KQB = window.KQB || []).push({ bank: "ckad-1.2", qs: [
  { t: "sortie", cl: "sh",
    q: "Nora a appliqué son DaemonSet. Que dit cette erreur ?",
    c: `$ kubectl apply -f ds.yaml
Error from server (BadRequest): error when creating "ds.yaml": DaemonSet in version "v1" cannot be handled
as a DaemonSet: strict decoding error: unknown field "spec.replicas", unknown field "spec.strategy"`,
    o: ["Le fichier vient d'un Deployment",
        "Le cluster ne supporte pas les DaemonSets",
        "Il manque le champ `selector` du DaemonSet",
        "Le DaemonSet doit utiliser `apps/v1beta2`"],
    x: ["Juste : il faut retirer `replicas` et `strategy` ; un DaemonSet n'a ni nombre de réplicas ni `strategy` (il a `updateStrategy`).",
        "Faux : les DaemonSets sont natifs.",
        "Faux : l'erreur cite des champs inconnus, pas un champ manquant.",
        "Faux : `apps/v1` est la bonne version."],
    e: "« unknown field » = un champ qui n'existe pas pour ce type de ressource.", p: "03-daemonset-et-statefulset" },
  { t: "yaml",
    q: "Ce CronJob est refusé. Où est l'erreur ?",
    c: `apiVersion: batch/v1
kind: CronJob
metadata:
  name: expiration
spec:
  schedule: "0 3 * * *"
  jobTemplate:
    spec:
      template:
        spec:
          restartPolicy: Always
          containers:
          - name: expirer
            image: registry.cloudpizza.fr/fidelite:1.1`,
    o: ["`restartPolicy: Always` est interdit",
        "Il manque `concurrencyPolicy`",
        "Le schedule `0 3 * * *` est invalide",
        "`jobTemplate` devrait s'appeler `template`"],
    x: ["Juste : dans un Job, il faut `Never` ou `OnFailure` ; un Pod qui redémarre toujours ne se terminerait jamais.",
        "Faux : facultatif (Allow par défaut).",
        "Faux : tous les jours à 3 h, valide.",
        "Faux : `jobTemplate` est le bon champ pour un CronJob."],
    e: "`kubectl create cronjob` génère `restartPolicy: OnFailure`.", p: "04-job-et-cronjob" },
  { t: "sortie", cl: "sh",
    q: "Que montre cette sortie ?",
    c: `$ kubectl get job recalcul -n fidelite
NAME       STATUS    COMPLETIONS   DURATION   AGE
recalcul   Running   3/5           48s        48s
$ kubectl get pods -l job-name=recalcul -n fidelite
NAME             READY   STATUS      RESTARTS   AGE
recalcul-4kz2p   0/1     Completed   0          48s
recalcul-9q8wl   0/1     Completed   0          40s
recalcul-c7x1m   0/1     Completed   0          31s
recalcul-m2v5d   1/1     Running     0          22s
recalcul-x8b3r   1/1     Running     0          20s`,
    o: ["Un Job à 5 réussites, 2 Pods à la fois",
        "Un Job en échec qui réessaie",
        "Un Job avec 5 Pods lancés en même temps, dont 2 déjà finis",
        "Un CronJob qui a lancé 5 Jobs"],
    x: ["Juste : `completions: 5` et `parallelism: 2` : 3/5 terminés, et jamais plus de 2 Pods actifs à la fois.",
        "Faux : aucun Pod en Error.",
        "Faux : seuls 2 Pods tournent en même temps, et 3 sont terminés.",
        "Faux : un seul Job, nommé recalcul."],
    e: "Le label `job-name` est posé automatiquement sur les Pods d'un Job.", p: "04-job-et-cronjob" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-1.3", qs: [
  { t: "yaml",
    q: "Pourquoi ce Job ne se termine-t-il jamais ?",
    c: `spec:
  template:
    spec:
      restartPolicy: Never
      containers:
      - name: export
        image: registry.cloudpizza.fr/fidelite:1.1
        command: ["python", "-m", "fidelite.export"]
      - name: proxy
        image: registry.cloudpizza.fr/db-proxy:2.0     # tourne en continu`,
    o: ["Le proxy est un sidecar classique",
        "`restartPolicy: Never` empêche la fin",
        "Un Job ne peut avoir qu'un conteneur",
        "`backoffLimit` relance le Pod sans fin"],
    x: ["Juste : il ne s'arrête jamais, donc le Pod reste Running même après la fin de l'export. En sidecar natif (`initContainers` + `restartPolicy: Always`), le proxy serait arrêté.",
        "Faux : c'est une valeur valide pour un Job.",
        "Faux : plusieurs conteneurs sont acceptés.",
        "Faux : rien n'indique un échec ; le Pod reste Running."],
    e: "C'est le problème historique des proxys de service mesh dans les Jobs.", p: "02-sidecars" },
  { t: "sortie", cl: "sh",
    q: "Que se passe-t-il pour ce Pod ?",
    c: `$ kubectl get pod fidelite-7d9f -n fidelite
NAME            READY   STATUS                  RESTARTS      AGE
fidelite-7d9f   0/2     Init:CrashLoopBackOff   4 (30s ago)   3m
$ kubectl logs fidelite-7d9f -c migrer-schema -n fidelite | tail -1
psycopg.OperationalError: connection to server at "postgres-0.postgres" failed: Name or service not known`,
    o: ["L'init container ne résout pas le nom de la base",
        "Le conteneur principal plante au démarrage",
        "Le Pod attend qu'un node se libère",
        "La migration échoue car la base est pleine"],
    x: ["Juste : `postgres-0.postgres` ne se résout pas depuis `fidelite` ; la base est dans `cloudpizza`, il faut `postgres-0.postgres.cloudpizza`.",
        "Faux : il n'a pas encore démarré (`Init:`).",
        "Faux : il est placé, l'init container tourne.",
        "Faux : on n'a même pas joint la base."],
    e: "Un Service d'un autre namespace : `<service>.<namespace>` (et pour un Pod de StatefulSet : `<pod>.<service>.<namespace>`).", p: "01-init-containers" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-1.4", qs: [
  { t: "yaml",
    q: "Ce Pod est refusé. Pourquoi ?",
    c: `spec:
  containers:
  - name: fidelite
    image: registry.cloudpizza.fr/fidelite:1.1
    volumeMounts:
    - name: cache
      mountPath: /tmp
  volumes:
  - name: tmp
    emptyDir: {}`,
    o: ["Les noms du montage et du volume diffèrent",
        "`/tmp` ne peut pas être un point de montage",
        "Il manque `sizeLimit` sur l'emptyDir",
        "`emptyDir: {}` est une syntaxe invalide"],
    x: ["Juste : le montage s'appelle `cache` mais le volume `tmp` : « volumeMounts[0].name: Not found: \"cache\" ».",
        "Faux : on monte souvent un emptyDir sur `/tmp`.",
        "Faux : facultatif.",
        "Faux : `{}` = valeurs par défaut, valide."],
    e: "Le lien entre volume et montage se fait par le nom.", p: "01-volumes-ephemeres" },
  { t: "sortie", cl: "sh",
    q: "Quel est l'état de ces PVC ?",
    c: `$ kubectl get pvc -n fidelite
NAME           STATUS    VOLUME       CAPACITY   ACCESS MODES   STORAGECLASS
cartes-pdf     Bound     pvc-91c2…    5Gi        RWO            rapide
archives       Pending                                          manuel
data-soldes-0  Bound     pvc-3e1f…    500Mi      RWO            rapide`,
    o: ["`archives` n'a trouvé aucun PV compatible",
        "Les trois PVC sont utilisables",
        "`cartes-pdf` est en erreur car il est RWO",
        "`data-soldes-0` attend son StatefulSet"],
    x: ["Juste : classe `manuel` : vérifier taille, accessModes et classe du PV ; `kubectl describe pvc archives` donnera la raison exacte.",
        "Faux : `archives` est Pending.",
        "Faux : Bound, tout va bien.",
        "Faux : il est Bound ; c'est le PVC d'un Pod de StatefulSet."],
    e: "Pending + classe manuelle : aucun PV ne correspond (ou il est déjà lié à un autre PVC).", p: "02-pvc-cote-developpeur" }
]});

/* ---------- Domaine 4 ---------- */
(window.KQB = window.KQB || []).push({ bank: "ckad-4.2", qs: [
  { t: "yaml",
    q: "Ce RoleBinding doit donner le Role `lecteur-config` au ServiceAccount `fidelite`. Pourquoi les Pods n'ont-ils aucun droit ?",
    c: `apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: fidelite-lecteur
  namespace: fidelite
subjects:
- kind: ServiceAccount
  name: fidelite
  namespace: default
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: Role
  name: lecteur-config`,
    o: ["Le sujet est dans le namespace `default`",
        "Un RoleBinding ne peut pas viser un ServiceAccount",
        "Il manque `verbs` dans le RoleBinding",
        "`roleRef` doit être un ClusterRole"],
    x: ["Juste : il vise le ServiceAccount `fidelite` de `default`, pas celui de `fidelite` ; le namespace du sujet doit être `fidelite`.",
        "Faux : `kind: ServiceAccount` est valide.",
        "Faux : les verbes sont dans le Role.",
        "Faux : un Role du même namespace convient."],
    e: "Avec `kubectl create rolebinding --serviceaccount=fidelite:fidelite`, l'erreur est impossible.", p: "02-rbac-pour-le-developpeur" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-4.3", qs: [
  { t: "sortie", cl: "sh",
    q: "Pourquoi le Deployment `fidelite` est-il bloqué à 4 réplicas sur 6 ?",
    c: `$ kubectl describe quota -n fidelite
Name:            fidelite-quota
Resource         Used   Hard
--------         ----   ----
limits.memory    2Gi    2Gi
pods             4      10
requests.cpu     1      2`,
    o: ["Le quota de limits mémoire est atteint",
        "Le nombre de Pods est au maximum",
        "Le quota CPU est épuisé",
        "Les nodes n'ont plus assez de mémoire allouable pour placer les Pods"],
    x: ["Juste : 2Gi/2Gi ; chaque nouveau Pod ajouterait 512Mi de limit mémoire, le quota le refuse.",
        "Faux : 4 sur 10.",
        "Faux : 1 sur 2.",
        "Faux : le quota refuse avant même le placement."],
    e: "Le refus est visible dans les événements du ReplicaSet (exceeded quota).", p: "02-quotas-et-limitrange" },
  { t: "sortie", cl: "sh",
    q: "Que montre cette sortie ?",
    c: `$ kubectl describe pod fidelite-7d9f -n fidelite | grep -A4 "Last State"
    Last State:     Terminated
      Reason:       OOMKilled
      Exit Code:    137
$ kubectl get pod fidelite-7d9f -n fidelite -o jsonpath='{.spec.containers[0].resources.limits}'
{"memory":"128Mi"}`,
    o: ["Le conteneur a dépassé sa limit mémoire",
        "Le conteneur a été ralenti par sa limit CPU",
        "Le node a manqué de mémoire et l'a expulsé",
        "Le conteneur a reçu un SIGTERM normal"],
    x: ["Juste : OOMKilled + 137 : il a dépassé 128Mi et a été tué par le noyau ; augmenter la limit (après mesure).",
        "Faux : c'est le comportement du CPU.",
        "Faux : une expulsion donnerait le statut Evicted.",
        "Faux : SIGTERM donne 143, sans OOMKilled."],
    e: "Vérifier la consommation réelle avec `kubectl top`, et chercher une éventuelle fuite mémoire.", p: "01-requests-limits-et-qos" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-4.6", qs: [
  { t: "yaml",
    q: "Ce Pod reste en `ContainerCreating`. Où est l'erreur ?",
    c: `spec:
  containers:
  - name: smtp
    image: busybox:1.36
    command: ["sleep", "3600"]
    volumeMounts:
    - { name: smtp, mountPath: /etc/smtp }
  volumes:
  - name: smtp
    secret:
      secretName: fidelite-smpt`,
    o: ["Une faute de frappe dans `secretName`",
        "Il faut `name` au lieu de `secretName`",
        "Un Secret ne peut pas être monté en volume",
        "Il manque `defaultMode` sur le volume"],
    x: ["Juste : le Secret s'appelle `fidelite-smtp` ; l'événement « MountVolume.SetUp failed … secret \"fidelite-smpt\" not found » le dit.",
        "Faux : `secretName` est le bon champ pour un volume Secret.",
        "Faux : c'est un usage courant.",
        "Faux : facultatif."],
    e: "Volume absent = ContainerCreating ; variable absente = CreateContainerConfigError.", p: "02-consommer-des-secrets" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-4.8", qs: [
  { t: "yaml",
    q: "Pourquoi ce manifeste est-il refusé ?",
    c: `spec:
  securityContext:
    runAsUser: 10001
    readOnlyRootFilesystem: true
  containers:
  - name: fidelite
    image: registry.cloudpizza.fr/fidelite:1.1
    securityContext:
      fsGroup: 2000`,
    o: ["`readOnlyRootFilesystem` et `fsGroup` sont inversés",
        "`runAsUser` n'existe qu'au niveau du conteneur",
        "Il manque `runAsNonRoot: true` au niveau du conteneur",
        "Un Pod ne peut pas avoir deux securityContext"],
    x: ["Juste : `readOnlyRootFilesystem` n'existe qu'au niveau du conteneur, et `fsGroup` qu'au niveau du Pod.",
        "Faux : il existe aux deux niveaux.",
        "Faux : facultatif (sauf en restricted).",
        "Faux : les deux niveaux coexistent normalement."],
    e: "« unknown field \"spec.securityContext.readOnlyRootFilesystem\" ».", p: "01-securitycontext" },
  { t: "sortie", cl: "sh",
    q: "Dans un namespace en `enforce: restricted`, que manque-t-il au Pod ?",
    c: `Error from server (Forbidden): pods "vitrine" is forbidden: violates PodSecurity "restricted:latest":
unrestricted capabilities (container "nginx" must set securityContext.capabilities.drop=["ALL"]),
seccompProfile (pod or container "nginx" must set securityContext.seccompProfile.type to "RuntimeDefault" or "Localhost")`,
    k: 2,
    o: ["`capabilities: {drop: [\"ALL\"]}`",
        "`seccompProfile: {type: RuntimeDefault}`",
        "`privileged: false`",
        "`readOnlyRootFilesystem: true`"],
    x: ["Juste : dans le conteneur ; première violation listée.",
        "Juste : au niveau du Pod ou du conteneur ; deuxième violation listée.",
        "Faux : `false` est déjà la valeur par défaut, non citée.",
        "Faux : non exigé par restricted."],
    e: "Le message liste exactement ce qu'il faut ajouter.", p: "02-capabilities-et-pod-security" }
]});

/* ---------- Domaine 2 ---------- */
(window.KQB = window.KQB || []).push({ bank: "ckad-2.1", qs: [
  { t: "yaml",
    q: "Le canary ne reçoit jamais de trafic. Pourquoi ?",
    c: `# Service
spec:
  selector: { app: fidelite }
---
# Deployment fidelite-canary
spec:
  selector:
    matchLabels: { app: fidelite-canary }
  template:
    metadata:
      labels: { app: fidelite-canary }`,
    o: ["Les Pods canary n'ont pas `app=fidelite`",
        "Un canary doit démarrer à 0 réplica",
        "Le Service doit avoir deux selectors",
        "Les deux Deployments ont le même selector"],
    x: ["Juste : ils portent `app=fidelite-canary`, que le Service ne sélectionne pas ; il faut `app: fidelite` + un label distinct (`track: canary`).",
        "Faux : il aurait alors zéro Pod.",
        "Faux : un Service a un seul selector.",
        "Faux : c'est justement l'inverse : leurs labels diffèrent."],
    e: "C'est le label par défaut de `kubectl create deployment fidelite-canary` : il faut le modifier.", p: "02-canary" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-2.2", qs: [
  { t: "sortie", cl: "sh",
    q: "Que s'est-il passé ?",
    c: `$ kubectl rollout status deploy/fidelite -n fidelite
Waiting for deployment "fidelite" rollout to finish: 1 out of 4 new replicas have been updated...
error: deployment "fidelite" exceeded its progress deadline
$ kubectl get pods -l app=fidelite -n fidelite
NAME                         READY   STATUS             RESTARTS      AGE
fidelite-5c8d7b9f6-4dmx2     1/1     Running            0             2d
fidelite-5c8d7b9f6-8kfp1     1/1     Running            0             2d
fidelite-5c8d7b9f6-qz2rt     1/1     Running            0             2d
fidelite-5c8d7b9f6-w9h2c     1/1     Running            0             2d
fidelite-7f6e5d4c3-zz9q1     0/1     CrashLoopBackOff   6 (40s ago)   10m`,
    o: ["La nouvelle version plante ; les anciens Pods servent encore",
        "Les anciens Pods sont en panne",
        "Le rollout est terminé avec succès",
        "Kubernetes est revenu tout seul à l'ancienne version"],
    x: ["Juste : le rollout a dépassé `progressDeadlineSeconds` ; l'échec est signalé mais pas corrigé : faire `rollout undo` et lire les logs du nouveau Pod.",
        "Faux : ils sont tous Running et prêts.",
        "Faux : « exceeded its progress deadline ».",
        "Faux : aucun rollback automatique."],
    e: "`kubectl logs <nouveau-pod> --previous` pour la cause.", p: "01-le-rolling-update-en-detail" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-2.3", qs: [
  { t: "sortie", cl: "sh",
    q: "Que montre cet historique ?",
    c: `$ helm history fidelite-lyon -n lyon
REVISION  UPDATED                   STATUS      CHART           APP VERSION  DESCRIPTION
1         Mon Nov 16 09:12:01 2026  superseded  fidelite-1.4.0  1.1          Install complete
2         Wed Nov 18 14:40:22 2026  failed      fidelite-1.5.0  1.2          Upgrade "fidelite-lyon" failed: context deadline exceeded
3         Wed Nov 18 14:52:10 2026  deployed    fidelite-1.4.0  1.1          Rollback to 1`,
    o: ["L'upgrade a échoué, puis un rollback vers 1",
        "La release a été désinstallée puis réinstallée trois fois de suite",
        "La version 1.5.0 est en production",
        "La révision 1 a été supprimée"],
    x: ["Juste : « Rollback to 1 » crée la révision 3 avec le chart 1.4.0.",
        "Faux : une installation, un upgrade, un rollback.",
        "Faux : la révision deployed utilise 1.4.0.",
        "Faux : elle est toujours listée (superseded)."],
    e: "« context deadline exceeded » : souvent `--wait` avec des Pods qui ne deviennent jamais prêts.", p: "03-mettre-a-jour-et-revenir" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-2.4", qs: [
  { t: "yaml", cf: "overlays/prod/kustomization.yaml",
    q: "Quel nom aura le Deployment `fidelite` de la base une fois cet overlay appliqué, et dans quel namespace ?",
    c: `resources:
- ../../base
namespace: fidelite
namePrefix: prod-
nameSuffix: -v1`,
    o: ["`prod-fidelite-v1`, dans le namespace `fidelite`",
        "`fidelite-v1`, dans `prod`",
        "`prod-fidelite`, dans `default`",
        "`fidelite-v1-prod`, dans le namespace `fidelite` imposé par l'overlay"],
    x: ["Juste : préfixe + nom + suffixe, et namespace imposé.",
        "Faux : le préfixe n'est pas un namespace, et il est appliqué au nom.",
        "Faux : le suffixe et le namespace sont appliqués.",
        "Faux : le préfixe se place devant."],
    e: "Les références (Service → Deployment, volumes → ConfigMap) sont renommées aussi.", p: "01-base-et-overlays" }
]});

/* ---------- Domaine 5 ---------- */
(window.KQB = window.KQB || []).push({ bank: "ckad-5.1", qs: [
  { t: "yaml",
    q: "Qui peut joindre les Pods `app=soldes` avec cette politique ?",
    c: `spec:
  podSelector:
    matchLabels: { app: soldes }
  policyTypes: ["Ingress"]
  ingress:
  - from:
    - namespaceSelector:
        matchLabels: { kubernetes.io/metadata.name: cloudpizza }
    - podSelector:
        matchLabels: { app: fidelite }
    ports:
    - { protocol: TCP, port: 6379 }`,
    o: ["Tout `cloudpizza`, ou `app=fidelite` local, sur 6379",
        "Seulement les Pods `app=fidelite` qui tournent dans le namespace `cloudpizza`",
        "Seulement les Pods `app=fidelite` du namespace",
        "Tout le cluster sur le port 6379"],
    x: ["Juste : deux éléments dans `from` = deux sources indépendantes : tous les Pods de `cloudpizza`, ou les Pods `app=fidelite` du namespace de la politique.",
        "Faux : ce serait le cas sans le second tiret (même élément).",
        "Faux : la première source ouvre aussi tout `cloudpizza`.",
        "Faux : seules ces deux sources."],
    e: "Si Inès voulait « fidelite de cloudpizza », il fallait un seul élément.", p: "01-ecrire-une-networkpolicy" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-5.2", qs: [
  { t: "sortie", cl: "sh",
    q: "Le Service `vitrine` ne répond pas. Que montre cette sortie ?",
    c: `$ kubectl describe svc vitrine -n fidelite
Name:              vitrine
Selector:          app=vitrine,version=v1
Type:              ClusterIP
Port:              http  80/TCP
TargetPort:        8080/TCP
Endpoints:
$ kubectl get pods -n fidelite -l app=vitrine --show-labels
NAME                          READY   STATUS    LABELS
vitrine-v2-6d8f7b9c4-k2x9p    1/1     Running   app=vitrine,version=v2,pod-template-hash=6d8f7b9c4
vitrine-v2-6d8f7b9c4-r7q2m    1/1     Running   app=vitrine,version=v2,pod-template-hash=6d8f7b9c4`,
    o: ["Le selector vise `version=v1`",
        "Le `targetPort` du Service est faux",
        "Les Pods v2 ne sont pas prêts",
        "Le Service doit être de type NodePort"],
    x: ["Juste : seuls des Pods `version=v2` tournent, donc aucun endpoint ; après la suppression de v1, il fallait basculer le selector sur v2.",
        "Faux : on n'en sait rien tant qu'il n'y a pas d'endpoint.",
        "Faux : 1/1 Running.",
        "Faux : le type ne change rien : sans endpoint, aucun type de Service ne répond."],
    e: "Endpoints vide = commencer par le selector.", p: "03-depanner-un-service" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-5.3", qs: [
  { t: "yaml",
    q: "Cet Ingress renvoie 503. Où est l'erreur, sachant que le Service `fidelite` expose le port 80 vers le targetPort 8080 ?",
    c: `spec:
  ingressClassName: traefik
  rules:
  - host: fidelite.cloudpizza.fr
    http:
      paths:
      - path: /api
        pathType: Prefix
        backend:
          service:
            name: fidelite
            port: { number: 8080 }`,
    o: ["Le backend vise le port 8080 au lieu de 80",
        "`pathType` doit valoir `Exact`",
        "Il manque le bloc `tls`",
        "La classe doit être `nginx` pour que le contrôleur traite l'Ingress"],
    x: ["Juste : le port 8080 n'existe pas sur le Service ; un Ingress parle au Service, sur un port du Service.",
        "Faux : Prefix convient.",
        "Faux : sans TLS, ça marcherait en HTTP.",
        "Faux : la classe dépend du contrôleur installé (ici Traefik)."],
    e: "`kubectl describe ingress` affiche une erreur sur ce backend.", p: "01-regles-ingress" }
]});

/* ---------- Domaine 3 ---------- */
(window.KQB = window.KQB || []).push({ bank: "ckad-3.1", qs: [
  { t: "yaml",
    q: "Ce manifeste est refusé par un cluster récent. Pourquoi ?",
    c: `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: fidelite
spec:
  scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: fidelite }
  minReplicas: 2
  maxReplicas: 8
  targetCPUUtilizationPercentage: 70`,
    o: ["`targetCPUUtilizationPercentage` est un champ de v1",
        "`autoscaling/v2` n'existe pas encore",
        "`scaleTargetRef` doit viser un ReplicaSet",
        "`minReplicas` doit valoir 1"],
    x: ["Juste : en v2, on utilise `metrics: [{type: Resource, resource: {name: cpu, target: {type: Utilization, averageUtilization: 70}}}]`.",
        "Faux : c'est la version stable actuelle.",
        "Faux : viser le Deployment est correct.",
        "Faux : 2 est valide."],
    e: "Changer l'apiVersion sans adapter les champs : erreur classique de migration.", p: "02-migrer-un-manifeste" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-3.2", qs: [
  { t: "yaml",
    q: "Quand redis tombe, tous les Pods `fidelite` redémarrent en boucle. Quel est le problème de ces probes ?",
    c: `livenessProbe:
  httpGet: { path: /sante-complete, port: 8080 }   # vérifie aussi redis et postgres
  periodSeconds: 10
readinessProbe:
  tcpSocket: { port: 8080 }`,
    o: ["La liveness teste les dépendances",
        "La readiness devrait copier la liveness",
        "Il manque `initialDelaySeconds`",
        "`tcpSocket` n'est pas supporté en readiness"],
    x: ["Juste : elle devrait vérifier seulement le processus, et le test des dépendances aller dans la readiness ; redémarrer ne répare pas redis.",
        "Faux : on inverserait le problème à moitié ; la liveness resterait fausse.",
        "Faux : le problème n'est pas au démarrage.",
        "Faux : il l'est."],
    e: "Liveness = « suis-je bloqué ? » ; readiness = « puis-je servir ? ».", p: "01-les-trois-probes" },
  { t: "sortie", cl: "sh",
    q: "Que montre cette sortie ?",
    c: `$ kubectl describe pod import-historique -n fidelite | tail -4
  Warning  Unhealthy  2m (x6 over 4m)  kubelet  Liveness probe failed: Get "http://10.244.3.4:8080/vivant": dial tcp 10.244.3.4:8080: connect: connection refused
  Normal   Killing    2m (x2 over 4m)  kubelet  Container import failed liveness probe, will be restarted
$ kubectl logs import-historique -n fidelite --previous | tail -1
INFO chargement de l'historique… 61 %`,
    o: ["La liveness tue l'application pendant son démarrage",
        "L'application plante sur une erreur de chargement",
        "Le port 8080 est bloqué par une NetworkPolicy default deny en entrée",
        "La readinessProbe redémarre le conteneur"],
    x: ["Juste : elle n'écoute pas encore (chargement à 61 %), et la liveness la redémarre : ajouter une startupProbe.",
        "Faux : les logs montrent un chargement normal, interrompu.",
        "Faux : le kubelet sonde depuis le node, pas soumis aux mêmes règles ; et « refused » = rien n'écoute.",
        "Faux : une readiness ne redémarre jamais un conteneur."],
    e: "startupProbe avec failureThreshold × periodSeconds ≥ temps de démarrage.", p: "02-regler-ses-probes" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-3.3", qs: [
  { t: "sortie", cl: "sh",
    q: "Quelle commande a produit cette sortie ?",
    c: `POD                   NODE   RESTARTS
fidelite-7d9f-4kz2p   w1     0
fidelite-7d9f-r7q2m   w2     4
campagnes-5f8c-x8b3r  w2     0`,
    o: ["`kubectl get pods -o custom-columns=…`",
        "`kubectl get pods -o wide`",
        "`kubectl get pods -o jsonpath='{range .items[*]}…{end}'`",
        "`kubectl get pods --show-labels`"],
    x: ["Juste : `-o custom-columns=POD:.metadata.name,NODE:.spec.nodeName,RESTARTS:…restartCount` : trois colonnes choisies, avec leurs titres.",
        "Faux : `-o wide` affiche bien plus de colonnes (READY, STATUS, IP…).",
        "Faux : jsonpath n'affiche pas de ligne de titres.",
        "Faux : affiche les labels."],
    e: "Les titres de colonnes sont ceux donnés avant les deux-points.", p: "01-surveiller-au-clavier" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-3.5", qs: [
  { t: "sortie", cl: "sh",
    q: "Quel est le diagnostic ?",
    c: `$ kubectl get pod rapports-28911-abcde -n fidelite
NAME                   READY   STATUS    RESTARTS   AGE
rapports-28911-abcde   0/1     Pending   0          12m
$ kubectl describe pod rapports-28911-abcde -n fidelite | tail -2
  Warning  FailedScheduling  default-scheduler  0/3 nodes are available: persistentvolumeclaim "rapports-data" not found.
  preemption: 0/3 nodes are available: 3 Preemption is not helpful for scheduling.`,
    o: ["Le PVC `rapports-data` n'existe pas",
        "Les nodes manquent de mémoire",
        "Le PVC existe mais n'est pas encore lié",
        "Le CronJob est suspendu"],
    x: ["Juste : le Pod le référence, mais il n'est pas dans le namespace ; créer le PVC (ou corriger son nom).",
        "Faux : le message parle du PVC.",
        "Faux : le message dit « not found », pas « unbound ».",
        "Faux : le Pod a bien été créé."],
    e: "Pending : toujours lire FailedScheduling.", p: "01-la-methode" }
]});
