/* KCNA · Atelier de lecture : questions avec un manifeste (t: "yaml") ou une sortie de commande (t: "sortie").
   c = bloc affiché sous la question, cl = langage. Les k premières options sont les bonnes ; x = une explication par option. */

/* ---------- 1.4 Containerization ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcna-1.4", qs: [
  { t: "yaml", cl: "txt", cf: "commandes/Dockerfile",
    q: "Malik se plaint : chaque modification d'une seule ligne de code relance l'installation complète des dépendances (4 minutes). Pourquoi ?",
    c: `FROM python:3.12-slim
WORKDIR /app
COPY . .
RUN pip install -r requirements.txt
CMD ["python", "serveur.py"]`,
    o: ["`COPY . .` copie tout le code avant `RUN pip install`, ce qui invalide le cache",
        "L'image `slim` ne garde pas de cache entre deux builds",
        "`WORKDIR` invalide le cache des couches qui le suivent",
        "`CMD` force la reconstruction de toutes les couches"],
    x: ["Juste : `COPY . .` copie tout le code avant `RUN pip install`, donc le moindre changement invalide le cache de cette couche et des suivantes. Il faut d'abord copier `requirements.txt` seul, lancer `pip install`, puis copier le reste du code.",
        "Faux : le cache de build ne dépend pas de l'image de base choisie.",
        "Faux : `WORKDIR` crée juste le dossier de travail. Sa couche reste en cache tant qu'il ne change pas.",
        "Faux : `CMD` ne fait que définir la commande de démarrage (métadonnée)."],
    e: "Chaque instruction crée une couche. Si une couche change, toutes celles qui suivent sont reconstruites : on place ce qui change le moins souvent en premier.", p: "02-images-et-couches" },
  { t: "sortie", cl: "sh",
    q: "Que manque-t-il pour que ce Pod démarre ?",
    c: `$ kubectl describe pod rapports-28911… | tail -3
  Warning  Failed   kubelet  Failed to pull image "registry.cloudpizza.fr/rapports:2.0":
           failed to authorize: failed to fetch oauth token: unexpected status: 401 Unauthorized
  Warning  Failed   kubelet  Error: ErrImagePull`,
    o: ["Un `imagePullSecret` pour le registre",
        "Le tag `2.0` est absent",
        "Le node n'a pas accès au réseau du registre",
        "Le registre n'accepte que les références par digest"],
    x: ["Juste : 401 Unauthorized = le registre exige une authentification que le kubelet n'a pas fournie. Il faut des identifiants : un `imagePullSecret` dans le Pod (ou son ServiceAccount).",
        "Faux : un tag absent donnerait `manifest unknown` ou `not found`.",
        "Faux : sans réseau, on n'aurait aucune réponse (timeout). Ici, le registre a répondu 401.",
        "Faux : un registre accepte les tags. Le 401 parle d'authentification, pas de format de référence."],
    e: "« unauthorized » = identifiants manquants ou faux ; « manifest unknown » = image ou tag introuvable.", p: "03-registres" },
  { t: "yaml",
    q: "Quelle image le kubelet va-t-il réellement télécharger ?",
    c: `containers:
- name: cuisine
  image: registry.cloudpizza.fr/cuisine:1.4@sha256:e02b3f41...`,
    o: ["Celle du digest",
        "Celle du tag 1.4 ; le digest n'est qu'un commentaire",
        "Celle du tag 1.4, après vérification que le digest correspond",
        "Aucune : une référence avec tag et digest est refusée"],
    x: ["Juste : quand un digest est présent (`sha256:e02b3f41...`), c'est lui qui fait foi, quel que soit l'endroit où pointe le tag 1.4. Le tag est seulement informatif pour les humains.",
        "Faux : c'est l'inverse.",
        "Faux : le tag n'est pas résolu. Seul le digest sert au téléchargement.",
        "Faux : la forme `nom:tag@digest` est valide."],
    e: "Un digest désigne un contenu précis et immuable ; un tag peut être déplacé vers une autre image.", p: "02-images-et-couches" }
]});

/* ---------- 1.1 Core Concepts ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcna-1.1", qs: [
  { t: "yaml",
    q: "Que se passe-t-il quand on applique ce manifeste ?",
    c: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: front
spec:
  replicas: 3
  selector:
    matchLabels: { app: front }
  template:
    metadata:
      labels: { app: site }
    spec:
      containers:
      - name: front
        image: registry.cloudpizza.fr/front:3.1`,
    o: ["L'API server le refuse : le selector ne correspond pas aux labels du template",
        "Le Deployment est créé, mais aucun Pod n'apparaît",
        "Les Pods sont créés, mais le Deployment ne les compte pas",
        "Kubernetes aligne le selector sur les labels du template"],
    x: ["Juste : le selector (`app: front`) ne correspond pas aux labels du template (`app: site`). Pour un Deployment, la validation de l'API server l'exige (« selector does not match template labels »).",
        "Faux : la validation a lieu avant la création ; rien n'est créé.",
        "Faux : la validation a lieu avant la création ; rien n'est créé.",
        "Faux : Kubernetes ne réécrit jamais un manifeste invalide."],
    e: "Le selector d'un Deployment doit correspondre aux labels de son template, sinon il ne pourrait pas retrouver ses propres Pods.", p: "08-replicaset-deployment" },
  { t: "sortie", cl: "sh",
    q: "Pourquoi y a-t-il deux ReplicaSets pour un seul Deployment ?",
    c: `$ kubectl get rs -l app=commandes
NAME                   DESIRED   CURRENT   READY   AGE
commandes-6f9b8c7d4    0         0         0       12d
commandes-7c5d9f8b6    3         3         3       2h`,
    o: ["L'ancien est gardé à 0 pour le rollback",
        "Le premier ReplicaSet est cassé et doit être supprimé à la main",
        "Le Deployment est en cours de mise à l'échelle sur deux zones",
        "Un rollout est bloqué"],
    x: ["Juste : une mise à jour a eu lieu il y a 2 h. Chaque version du template crée un ReplicaSet ; les anciens restent (à 0) dans l'historique, ce qui permet `kubectl rollout undo`.",
        "Faux : il est normal, à 0 réplica. Le nombre gardé dépend de `revisionHistoryLimit` (10 par défaut).",
        "Faux : un Deployment ne crée pas un ReplicaSet par zone.",
        "Faux : un rollout bloqué laisserait des Pods dans les deux ReplicaSets. Ici l'ancien est à 0."],
    e: "Rolling update = le nouveau ReplicaSet monte pendant que l'ancien descend. L'ancien est conservé pour le rollback.", p: "08-replicaset-deployment" },
  { t: "sortie", cl: "sh",
    q: "Que s'est-il passé pour ce Job de migration ?",
    c: `$ kubectl get job,pods -l job-name=migration-v2-3
NAME                       STATUS   COMPLETIONS   DURATION   AGE
job.batch/migration-v2-3   Failed   0/1           4m         4m

NAME                       READY   STATUS   RESTARTS   AGE
migration-v2-3-7xk2p       0/1     Error    0          4m
migration-v2-3-q8r4d       0/1     Error    0          3m
migration-v2-3-zt5wm       0/1     Error    0          2m`,
    o: ["La migration a échoué trois fois : le Job abandonne et passe en échec",
        "Le Job tourne encore et va réessayer indéfiniment",
        "Il a réussi au 3e essai, les Pods en Error sont normaux",
        "Le Job a été suspendu après deux échecs en parallèle"],
    x: ["Juste : la migration a échoué trois fois. Avec `backoffLimit: 2` (1 essai + 2 nouveaux essais) et `restartPolicy: Never`, chaque essai crée un nouveau Pod, puis le Job passe `Failed`. Les logs des Pods expliquent l'erreur.",
        "Faux : le statut est `Failed` et le nombre d'essais est limité.",
        "Faux : COMPLETIONS vaut 0/1.",
        "Faux : leurs âges (4, 3 et 2 minutes) montrent qu'ils se sont suivis, et le Job est `Failed`, pas suspendu."],
    e: "Un Job réessaie jusqu'à `backoffLimit`, avec un délai croissant entre les essais.", p: "10-job-cronjob" },
  { t: "yaml",
    q: "Quand ce CronJob se déclenche-t-il ?",
    c: `spec:
  schedule: "*/15 9-23 * * *"
  timeZone: "Europe/Paris"`,
    o: ["Toutes les 15 minutes, de 9 h à 23 h 45",
        "À 9 h 15 et à 23 h 15 chaque jour",
        "Toutes les 15 minutes, de 9 h à 23 h, les jours ouvrés",
        "Le 15 de chaque mois, entre 9 h et 23 h"],
    x: ["Juste : champ 1 = minutes (`*/15` : 0, 15, 30, 45), champ 2 = heures (9 à 23), puis jour du mois, mois et jour de la semaine (tous, donc tous les jours).",
        "Faux : `*/15` veut dire « toutes les 15 minutes », pas « à la minute 15 ».",
        "Faux : le jour de la semaine (5e champ) vaut `*` : tous les jours, week-end compris.",
        "Faux : le jour du mois est le 3e champ, ici `*`."],
    e: "Format cron : minute, heure, jour du mois, mois, jour de la semaine.", p: "10-job-cronjob" },
  { t: "yaml",
    q: "Jade modifie `LOG_LEVEL: \"debug\"` dans le ConfigMap. Que voient les Pods `commandes` déjà lancés ?",
    c: `containers:
- name: commandes
  envFrom:
  - configMapRef: { name: commandes-config }`,
    o: ["Rien, jusqu'à leur redémarrage",
        "Ils passent en debug après la synchronisation du kubelet",
        "Ils redémarrent automatiquement pour prendre la nouvelle valeur",
        "Seuls les Pods recréés après la modification passent en debug"],
    x: ["Juste : les variables d'environnement sont lues au démarrage. Il faut relancer les Pods (`kubectl rollout restart`). Seuls les ConfigMaps montés en fichiers (sans subPath) se mettent à jour, et l'application doit relire le fichier.",
        "Faux : ce serait vrai seulement pour un volume, et si l'application relit le fichier.",
        "Faux : Kubernetes ne redémarre pas les Pods quand un ConfigMap change.",
        "Faux : c'est vrai, mais la question porte sur les Pods déjà lancés : eux ne voient rien."],
    e: "Variable d'environnement = lue une fois, au démarrage. Fichier monté = mis à jour, avec un délai.", p: "11-configmap-secret" },
  { t: "sortie", cl: "sh",
    q: "Que signifie `1/2` dans la colonne READY ?",
    c: `$ kubectl get pod commandes-7c5d9f8b6-xk2lp
NAME                        READY   STATUS    RESTARTS   AGE
commandes-7c5d9f8b6-xk2lp   1/2     Running   0          5m`,
    o: ["1 conteneur prêt sur 2 : Pod non Ready",
        "Le Pod a été lancé sur 1 node sur 2",
        "Une réplique sur deux du Deployment est prête",
        "1 conteneur prêt sur 2 : le Pod reçoit la moitié du trafic"],
    x: ["Juste : READY = conteneurs prêts / conteneurs du Pod. Un Pod n'est Ready que si **tous** ses conteneurs le sont ; il ne reçoit donc pas de trafic.",
        "Faux : un Pod tourne toujours sur un seul node.",
        "Faux : c'est la colonne READY de `kubectl get deploy` qui compte les réplicas.",
        "Faux : il n'y a pas de demi-trafic. Un Pod non Ready est retiré des endpoints."],
    e: "Dans `get pods`, READY compte les conteneurs ; dans `get deploy`, il compte les Pods.", p: "07-pod" },
  { t: "sortie", cl: "sh",
    q: "Comment corriger ce manifeste ?",
    c: `$ kubectl apply -f cuisine.yaml
error: resource mapping not found for name: "cuisine" namespace: "" from "cuisine.yaml":
no matches for kind "Deployment" in version "v1"
ensure CRDs are installed first`,
    o: ["`apiVersion: apps/v1`",
        "Installer la CRD des Deployments",
        "`apiVersion: apps/v1beta1`",
        "`kind: deployment`, en minuscules"],
    x: ["Juste : `v1` est le groupe « core » (Pod, Service, ConfigMap…). Deployment, StatefulSet et DaemonSet font partie du groupe d'API `apps`, en `apps/v1`.",
        "Faux : Deployment est une ressource native, pas une CRD. Le message suggère une CRD car c'est la cause la plus fréquente pour un `kind` inconnu.",
        "Faux : cette ancienne version a été retirée depuis longtemps. Le groupe actuel est `apps/v1`.",
        "Faux : `kind` est sensible à la casse, et `Deployment` est la bonne forme."],
    e: "`kubectl api-resources` liste chaque ressource avec son groupe d'API.", p: "06-anatomie-d-un-yaml" },
  { t: "sortie", cl: "sh",
    q: "Ce DaemonSet de collecte de logs ne tourne que sur 3 nodes, alors que le cluster en compte 4. Explication la plus probable ?",
    c: `$ kubectl get ds -n kube-system fluent-bit
NAME         DESIRED   CURRENT   READY   NODE SELECTOR   AGE
fluent-bit   3         3         3       <none>          30d
$ kubectl get nodes
NAME   STATUS   ROLES           AGE
cp1    Ready    control-plane   90d
w1     Ready    <none>          90d
w2     Ready    <none>          90d
w3     Ready    <none>          90d`,
    o: ["Une taint du control plane non tolérée",
        "Le Pod du 4e node a planté et attend son redémarrage",
        "Le 4e node manque de CPU",
        "Le DaemonSet a un nodeSelector qui exclut un node"],
    x: ["Juste : DESIRED vaut 3 : le contrôleur exclut lui-même cp1, à cause de sa taint `node-role.kubernetes.io/control-plane:NoSchedule` que le DaemonSet ne tolère pas. Il faut une toleration pour y aller.",
        "Faux : DESIRED vaut 3 : aucun 4e Pod n'est même prévu.",
        "Faux : un manque de ressources laisserait un Pod Pending, mais il serait compté dans DESIRED.",
        "Faux : c'est possible en théorie, mais le 4e node est le control plane : sa taint est l'explication la plus probable."],
    e: "Un DaemonSet place un Pod sur chaque node qui accepte ses Pods (taints, nodeSelector, affinity).", p: "09-daemonset-statefulset" }
]});

/* ---------- 1.2 Administration ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcna-1.2", qs: [
  { t: "sortie", cl: "sh",
    q: "Jade tape `kubectl delete deploy commandes`. Quel Deployment est supprimé ?",
    c: `$ kubectl config get-contexts
CURRENT   NAME     CLUSTER        AUTHINFO   NAMESPACE
          prod     cluster-prod   jade       cloudpizza
*         lyon     cluster-lyon   jade       franchise-lyon
          recette  cluster-prod   jade       recette`,
    o: ["Celui du contexte courant (`cluster-lyon`)",
        "Celui de la prod, premier contexte de la liste",
        "Celui du namespace `default` du cluster de prod",
        "Aucun : il faut toujours préciser `--context`"],
    x: ["Juste : sans `--context` ni `-n`, kubectl utilise le contexte courant (marqué *) et son namespace par défaut : `franchise-lyon` sur `cluster-lyon`.",
        "Faux : l'ordre de la liste ne compte pas, seul l'astérisque compte.",
        "Faux : ni le cluster ni le namespace ne sont ceux-là. Le contexte courant fixe les deux.",
        "Faux : c'est facultatif… et c'est bien le danger."],
    e: "Avant une commande destructrice : `kubectl config current-context`. Beaucoup d'équipes affichent le contexte dans leur invite de shell.", p: "02-kubeconfig-contextes" },
  { t: "sortie", cl: "sh",
    q: "Malik est sûr que les Pods existent. Pourquoi cette réponse ?",
    c: `$ kubectl get pods
No resources found in default namespace.`,
    o: ["Ils sont dans un autre namespace que celui du contexte (`default`)",
        "Ils ont été supprimés par un rollout récent",
        "Malik n'a le droit de lister que son propre namespace",
        "Le contexte pointe vers un autre cluster que prévu"],
    x: ["Juste : kubectl cherche dans le namespace du contexte, ici `default`. Les Pods sont dans `cloudpizza` : il faut `-n cloudpizza` ou `-A`.",
        "Faux : rien ne l'indique ; la réponse précise bien « in default namespace ».",
        "Faux : sans droit, on aurait une erreur `Forbidden`.",
        "Faux : c'est possible en général, mais le message montre le namespace `default` : c'est la piste évidente."],
    e: "`kubectl config set-context --current --namespace=cloudpizza` change le namespace par défaut du contexte.", p: "03-namespaces" },
  { t: "yaml",
    q: "Combien de Pods ce Service va-t-il trouver ?",
    c: `# Service
selector:
  app: front
  tier: web
---
# labels des 3 Pods du Deployment front
labels:
  app: front
  version: "3.1"`,
    o: ["Aucun",
        "3 : un label commun suffit",
        "3, car le Service ignore les labels qu'il ne trouve pas",
        "Ceux qui ont `tier: web`, quels que soient les autres"],
    x: ["Juste : un Pod doit porter **tous** les labels du selector, et `tier: web` manque. Les conditions s'additionnent (ET logique) : le Service n'aura aucun endpoint.",
        "Faux : ce serait un OU logique, ce que les selectors ne font pas.",
        "Faux : chaque label du selector doit être présent avec la même valeur.",
        "Faux : chaque label du selector doit correspondre, pas seulement un."],
    e: "Un selector est une liste de conditions toutes obligatoires. Les Pods peuvent avoir d'autres labels en plus.", p: "04-labels-selectors-annotations" },
  { t: "sortie", cl: "sh",
    q: "Que signifie cet avertissement ?",
    c: `$ kubectl version
Client Version: v1.34.1
Server Version: v1.31.4
WARNING: version difference between client (1.34) and server (1.31) exceeds the supported minor version skew of +/-1`,
    o: ["kubectl a 3 mineures d'avance, hors de la plage supportée",
        "Le cluster va être mis à jour automatiquement en 1.34",
        "Le client est trop ancien pour cet API server",
        "Les commandes qui écrivent seront refusées par l'API server"],
    x: ["Juste : kubectl peut avoir une version mineure de plus ou de moins que l'API server. Ici, il a 3 versions d'avance : ça marche souvent, mais rien n'est garanti.",
        "Faux : kubectl ne met jamais à jour le cluster.",
        "Faux : c'est le client qui est plus récent (1.34 contre 1.31).",
        "Faux : c'est un simple avertissement. Rien n'est refusé à cause de la version."],
    e: "Le cluster en 1.31 est aussi bien vieux : Kubernetes maintient environ les trois dernières versions mineures.", p: "05-versions-et-cycle-de-vie" }
]});

/* ---------- 1.3 Scheduling ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcna-1.3", qs: [
  { t: "sortie", cl: "sh",
    q: "Pourquoi ce Pod reste-t-il Pending ?",
    c: `Events:
  Warning  FailedScheduling  default-scheduler  0/3 nodes are available:
           1 node(s) had untolerated taint {node-role.kubernetes.io/control-plane: },
           2 Insufficient cpu. preemption: 0/3 nodes are available: ...`,
    o: ["Plus assez de CPU réservable, et une taint",
        "Les 2 workers sont à 100 % d'utilisation CPU réelle",
        "Le Pod demande plus de CPU que sa limit",
        "Le quota CPU du namespace est atteint"],
    x: ["Juste : les 2 workers n'ont plus assez de CPU libre au sens des requests, et le 3e node est le control plane, protégé par une taint. Le scheduler compare les **requests** du Pod à ce qui reste de réservable sur chaque node.",
        "Faux : un Pod Pending n'a jamais démarré.",
        "Faux : une request supérieure à la limit serait refusée à la création. Le Pod n'existerait pas.",
        "Faux : un quota atteint fait refuser la création du Pod. Il ne serait pas Pending."],
    e: "Pending + Insufficient cpu/memory : réduire les requests, libérer de la place, ou ajouter des nodes (Cluster Autoscaler).", p: "01-kube-scheduler" },
  { t: "yaml",
    q: "Le cluster a des nodes en `eu-west-3a` et `eu-west-3b`. Que devient ce Pod ?",
    c: `affinity:
  nodeAffinity:
    requiredDuringSchedulingIgnoredDuringExecution:
      nodeSelectorTerms:
      - matchExpressions:
        - key: topology.kubernetes.io/zone
          operator: In
          values: ["eu-west-3c"]`,
    o: ["Il reste Pending",
        "Il est placé dans la zone la plus proche",
        "Il est placé n'importe où, la règle n'étant qu'une préférence",
        "Il est placé, puis expulsé faute de zone correspondante"],
    x: ["Juste : la règle est obligatoire (`required…`) et aucun node n'est en zone `eu-west-3c`. Une affinité `required` est une condition stricte, comme un nodeSelector.",
        "Faux : Kubernetes ne connaît pas de notion de « zone la plus proche ».",
        "Faux : ce serait le cas de `preferredDuringScheduling…`.",
        "Faux : le Pod n'est jamais placé. Et `IgnoredDuringExecution` n'expulse rien."],
    e: "`required` = obligatoire, `preferred` = si possible. `IgnoredDuringExecution` = un Pod déjà placé n'est pas déplacé si les labels changent.", p: "03-nodeselector-affinity" },
  { t: "yaml",
    q: "Les nodes GPU portent la taint `dedie=gpu:NoSchedule`. Où ce Pod peut-il être placé ?",
    c: `tolerations:
- key: dedie
  operator: Equal
  value: gpu
  effect: NoSchedule`,
    o: ["Sur tous les nodes, GPU compris",
        "Uniquement sur les nodes GPU",
        "Uniquement sur les nodes sans taint",
        "Sur les nodes GPU en priorité, ailleurs sinon"],
    x: ["Juste : une toleration autorise, elle n'attire pas. Le Pod peut aller sur les nodes GPU **et** sur les nodes ordinaires. Pour l'y envoyer, il faut en plus un nodeSelector ou une affinity.",
        "Faux : la toleration n'oblige pas à aller sur ces nodes.",
        "Faux : la toleration suffit pour être placé ; il n'y a juste aucune garantie d'aller sur un node GPU.",
        "Faux : une toleration ne donne aucune priorité. Le scheduler ne préfère pas les nodes GPU."],
    e: "Taint = le node repousse. Toleration = le Pod accepte. Affinity/nodeSelector = le Pod préfère ou exige.", p: "04-taints-tolerations" },
  { t: "yaml",
    q: "Que se passe-t-il à l'application de ce manifeste ?",
    c: `resources:
  requests:
    cpu: 500m
  limits:
    cpu: 250m`,
    o: ["L'API server le refuse : la limit est inférieure à la request",
        "Le Pod reçoit 500m réservés, mais il est limité à 250m",
        "La request est ramenée à la valeur de la limit",
        "Le Pod est placé, puis throttlé en permanence"],
    x: ["Juste : la validation exige request ≤ limit pour chaque ressource. Le manifeste est refusé.",
        "Faux : ce serait incohérent, et la validation l'empêche.",
        "Faux : Kubernetes ne corrige pas les manifestes.",
        "Faux : le refus a lieu avant même la création du Pod."],
    e: "Request = réservé pour le placement. Limit = plafond. Toujours request ≤ limit.", p: "02-requests-limits" },
  { t: "yaml",
    q: "Quelle est la classe de QoS de ce Pod (un seul conteneur) ?",
    c: `resources:
  requests: { cpu: 500m, memory: 512Mi }
  limits:   { cpu: 500m, memory: 512Mi }`,
    o: ["Guaranteed",
        "Burstable",
        "BestEffort",
        "Critical"],
    x: ["Juste : requests = limits pour le CPU et la mémoire. C'est la classe la mieux protégée : ces Pods sont expulsés en dernier quand le node manque de mémoire.",
        "Faux : Burstable = des requests sont définies, mais pas égales aux limits partout.",
        "Faux : BestEffort = aucune request ni limit.",
        "Faux : cette classe de QoS n'existe pas (il existe des PriorityClass, c'est autre chose)."],
    e: "QoS : Guaranteed (requests = limits), Burstable (au moins une request), BestEffort (rien).", p: "02-requests-limits" },
  { t: "sortie", cl: "sh",
    q: "Que montre cette sortie ?",
    c: `$ kubectl get hpa commandes
NAME        REFERENCE              TARGETS         MINPODS   MAXPODS   REPLICAS
commandes   Deployment/commandes   cpu: 140%/70%   3         4         4`,
    o: ["Le HPA est bloqué par `maxReplicas`",
        "Le HPA est en panne car l'utilisation dépasse 100 %",
        "Le HPA va redescendre",
        "Les Pods utilisent 140 % de leur limit CPU"],
    x: ["Juste : le HPA est au maximum (4) et la charge reste au double de la cible. Il voudrait 8 Pods (4 × 140/70), mais `maxReplicas` l'arrête à 4 : il faudrait le relever.",
        "Faux : l'utilisation est calculée par rapport aux requests et peut dépasser 100 %.",
        "Faux : la charge est au-dessus de la cible, il voudrait monter.",
        "Faux : le pourcentage est calculé par rapport aux **requests**, pas aux limits."],
    e: "Calcul du HPA : réplicas voulus = réplicas actuels × (valeur actuelle / cible), dans la limite de min et max.", p: "05-autoscaling-hpa-vpa-ca" }
]});

/* ---------- 2.1 Networking ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcna-2.1", qs: [
  { t: "yaml",
    q: "Le front reçoit « connection refused » en appelant `http://livraison`. Le conteneur de livraison écoute sur le port 3000. Où est l'erreur ?",
    c: `apiVersion: v1
kind: Service
metadata:
  name: livraison
spec:
  selector: { app: livraison }
  ports:
  - port: 80
    targetPort: 8080`,
    o: ["`targetPort` doit valoir 3000",
        "`port` doit valoir 3000, comme le conteneur",
        "Le selector ne vise pas les Pods de livraison",
        "Il manque `containerPort: 3000` dans le Pod"],
    x: ["Juste : `targetPort` doit être le port où le conteneur écoute vraiment. `port` = le port du Service (ce que les clients appellent), `targetPort` = le port du conteneur. Le trafic arrive sur 8080, où rien n'écoute.",
        "Faux : `port` peut garder la valeur 80 ; c'est la destination qui est fausse.",
        "Faux : avec un selector faux, il n'y aurait aucun endpoint et la connexion échouerait autrement (pas de « refused » venant d'un Pod).",
        "Faux : `containerPort` est informatif. Le trafic atteint le port 3000 même sans lui, si `targetPort` est bon."],
    e: "« connection refused » = on a bien joint une machine, mais rien n'écoute sur ce port.", p: "02-services" },
  { t: "sortie", cl: "sh",
    q: "Un Pod du namespace `recette` doit appeler le Service `commandes` du namespace `cloudpizza`. Quel nom utiliser ?",
    c: `$ kubectl run -it test --rm --image=busybox:1.36 -n recette -- nslookup commandes
** server can't find commandes.recette.svc.cluster.local: NXDOMAIN
$ kubectl run -it test --rm --image=busybox:1.36 -n recette -- nslookup commandes.cloudpizza
Name:    commandes.cloudpizza.svc.cluster.local
Address: 10.96.44.12`,
    o: ["`commandes.cloudpizza`",
        "`commandes`, le DNS cherche dans tous les namespaces",
        "`commandes.recette.svc.cluster.local`",
        "`cloudpizza.commandes`"],
    x: ["Juste : `<service>.<namespace>` est complété par le domaine de recherche `svc.cluster.local` (le nom complet est `commandes.cloudpizza.svc.cluster.local`).",
        "Faux : le nom court est cherché dans le namespace du Pod (`recette`) : NXDOMAIN.",
        "Faux : ce nom vise un Service `commandes` dans `recette`, qui n'existe pas.",
        "Faux : l'ordre est service, puis namespace."],
    e: "Nom DNS complet d'un Service : `<service>.<namespace>.svc.cluster.local`.", p: "03-dns" },
  { t: "sortie", cl: "sh",
    q: "Que signifie `80:31234/TCP` ?",
    c: `$ kubectl get svc front-test
NAME         TYPE       CLUSTER-IP     EXTERNAL-IP   PORT(S)        AGE
front-test   NodePort   10.96.80.21    <none>        80:31234/TCP   2m`,
    o: ["Port 80 sur la ClusterIP, 31234 sur chaque node",
        "Le trafic va du port 80 du Pod au port 31234 du conteneur",
        "Port 80 sur la ClusterIP, 31234 sur le node du Pod",
        "Port 31234 ouvert sur Internet par le fournisseur cloud"],
    x: ["Juste : un NodePort ouvre le même port (30000-32767 par défaut) sur **tous** les nodes, qui renvoient vers les Pods.",
        "Faux : le second nombre est le nodePort, pas le targetPort.",
        "Faux : tous les nodes écoutent, même ceux qui n'ont aucun Pod du Service.",
        "Faux : c'est le rôle d'un Service LoadBalancer (EXTERNAL-IP serait renseignée)."],
    e: "ClusterIP ⊂ NodePort ⊂ LoadBalancer : chaque type ajoute une couche au précédent.", p: "02-services" },
  { t: "yaml",
    q: "Que fait cette route ?",
    c: `rules:
- matches:
  - path: { type: PathPrefix, value: /api }
  backendRefs:
  - name: commandes
    port: 80
    weight: 90
  - name: commandes-v2
    port: 80
    weight: 10`,
    o: ["Un canary : 90 % / 10 % des requêtes `/api`",
        "Un blue/green : tout va à `commandes`, `commandes-v2` attend",
        "Un A/B testing : 10 % des clients restent sur la v2",
        "Un miroir : la v2 reçoit une copie de 10 % du trafic"],
    x: ["Juste : 90 % des requêtes `/api` vont à la version stable, 10 % à la v2. La Gateway API sait répartir le trafic par poids, nativement.",
        "Faux : en blue/green, on bascule 100 % d'un coup.",
        "Faux : les poids sont des proportions de requêtes, pas des clients identifiés.",
        "Faux : avec des poids, les requêtes sont réparties, pas copiées. Le miroir est un filtre distinct."],
    e: "Avec un Ingress classique, la même chose demande souvent des annotations propres au contrôleur.", p: "04-ingress-et-gateway-api" },
  { t: "sortie", cl: "sh",
    q: "Pourquoi le DNS renvoie-t-il 3 adresses pour `postgres` ?",
    c: `$ kubectl get svc postgres
NAME       TYPE        CLUSTER-IP   EXTERNAL-IP   PORT(S)    AGE
postgres   ClusterIP   None         <none>        5432/TCP   40d
$ nslookup postgres.cloudpizza.svc.cluster.local
Address: 10.244.1.12
Address: 10.244.2.31
Address: 10.244.3.7`,
    o: ["C'est un Service headless, qui renvoie les IP des Pods",
        "Le Service a trois ClusterIP, une par zone",
        "Ce sont les IP des trois nodes du cluster",
        "CoreDNS renvoie toutes les IP déjà attribuées au Service"],
    x: ["Juste : avec `ClusterIP: None`, le DNS renvoie directement les IP des Pods. Sans IP virtuelle, pas de répartition par kube-proxy : le client choisit lui-même. Avec un StatefulSet, chaque Pod a en plus son nom (`postgres-0.postgres`).",
        "Faux : CLUSTER-IP vaut None.",
        "Faux : c'est le comportement attendu d'un Service headless.",
        "Faux : un Service n'accumule pas d'IP. Ce sont celles des Pods prêts."],
    e: "Headless = DNS seulement, pas d'IP virtuelle. Utile pour les bases répliquées.", p: "03-dns" }
]});

/* ---------- 2.4 Storage ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcna-2.4", qs: [
  { t: "sortie", cl: "sh",
    q: "Pourquoi ce PVC reste-t-il Pending ?",
    c: `$ kubectl describe pvc donnees-kafka
Status:        Pending
StorageClass:  rapid
Events:
  Warning  ProvisioningFailed  persistentvolume-controller
           storageclass.storage.k8s.io "rapid" not found`,
    o: ["La StorageClass `rapid` n'existe pas",
        "Aucun PV statique ne correspond à la taille demandée",
        "Il faut attendre qu'un Pod utilise le PVC",
        "Le pilote CSI est en panne"],
    x: ["Juste : c'est une faute de frappe (la classe s'appelle `rapide`). Le message est explicite : aucun provisionneur ne peut créer le volume.",
        "Faux : le PVC demande une classe précise. Le problème est que cette classe est introuvable.",
        "Faux : avec `WaitForFirstConsumer`, le message serait « waiting for first consumer », et la classe existerait.",
        "Faux : on n'a même pas atteint le pilote : la classe est introuvable."],
    e: "Un PVC Pending : lire ses événements. Classe introuvable, attente du premier Pod, ou échec du pilote CSI.", p: "03-storageclass-et-csi" },
  { t: "sortie", cl: "sh",
    q: "Le Deployment `rapports-web` (3 réplicas) partage un PVC `ReadWriteOnce`. Un seul Pod démarre. Pourquoi ?",
    c: `$ kubectl describe pod rapports-web-6d8f…-k2x9p | tail -3
  Warning  FailedAttachVolume  attachdetach-controller  Multi-Attach error for volume "pvc-91c2…"
           Volume is already used by pod(s) rapports-web-6d8f…-a1b2c`,
    o: ["RWO : un seul node peut l'attacher",
        "Le volume est plein",
        "Les autres Pods n'ont pas le droit d'écrire dessus",
        "RWO : un seul Pod peut le monter, même sur le même node"],
    x: ["Juste : `ReadWriteOnce` = le volume ne peut être attaché qu'à un seul node à la fois ; les Pods placés sur d'autres nodes ne peuvent pas l'attacher. Pour partager entre nodes, il faut un volume `ReadWriteMany`, ou donner un PVC à chaque Pod (StatefulSet).",
        "Faux : le message parle d'attachement, pas de place.",
        "Faux : ce n'est pas une question de droits mais d'attachement.",
        "Faux : un seul Pod, c'est `ReadWriteOncePod`. Avec RWO, plusieurs Pods du **même** node peuvent le monter."],
    e: "RWO = un node, RWX = plusieurs nodes, ROX = lecture seule sur plusieurs nodes, RWOP = un seul Pod.", p: "02-pv-pvc" },
  { t: "yaml",
    q: "Le Pod `redis` est supprimé puis recréé. Que contient `/data` ?",
    c: `volumeMounts:
- name: cache
  mountPath: /data
volumes:
- name: cache
  emptyDir: {}`,
    o: ["Rien : un `emptyDir` naît et meurt avec le Pod", "Les données d'avant, gardées sur le node",
        "Les données d'avant, car le Deployment les sauvegarde", "Le contenu de l'image"],
    x: ["Juste : parfait pour un cache ou des fichiers temporaires, jamais pour des données à garder. (Il survit au redémarrage d'un conteneur, pas à la suppression du Pod.)",
        "Faux : le dossier est supprimé avec le Pod.",
        "Faux : un Deployment ne gère pas les données.",
        "Faux : le volume vide masque ce qui se trouvait dans l'image à cet endroit."],
    e: "Données à conserver : PersistentVolumeClaim. Cache jetable : emptyDir.", p: "01-volumes" },
  { t: "sortie", cl: "sh",
    q: "Le PVC de l'ancienne base de test a été supprimé. Que signifie l'état de son PV ?",
    c: `$ kubectl get pv
NAME          CAPACITY   ACCESS MODES   RECLAIM POLICY   STATUS     CLAIM                    STORAGECLASS
pvc-7a3e…     20Gi       RWO            Retain           Released   recette/donnees-test-0   rapide`,
    o: ["Conservé, mais plus lié ni réutilisé",
        "Le disque a été effacé et attend un nouveau PVC",
        "Le volume est en cours de suppression",
        "Le volume est disponible pour un nouveau PVC"],
    x: ["Juste : `Released` + `Retain` : le volume et ses données sont conservés, mais il n'est plus lié à aucun PVC et n'est pas réutilisé automatiquement. Un admin doit décider (récupérer les données, puis supprimer ou réutiliser le volume à la main).",
        "Faux : `Retain` ne nettoie rien.",
        "Faux : avec `Delete`, le PV aurait disparu avec son disque.",
        "Faux : ce serait l'état `Available`."],
    e: "reclaimPolicy : `Delete` (le disque part avec le PVC) ou `Retain` (on garde, un humain décide).", p: "02-pv-pvc" }
]});

/* ---------- 2.2 Security ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcna-2.2", qs: [
  { t: "yaml",
    q: "Quels droits Malik obtient-il ?",
    c: `apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: malik-lecture
  namespace: cloudpizza
subjects:
- kind: User
  name: malik
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: view`,
    o: ["`view`, seulement dans `cloudpizza`",
        "La lecture sur tout le cluster, car `view` est un ClusterRole",
        "Aucun droit : un RoleBinding ne peut pas viser un ClusterRole",
        "`view` dans `cloudpizza`, Secrets compris"],
    x: ["Juste : Malik obtient les droits de lecture du ClusterRole `view`, mais seulement dans `cloudpizza`. C'est le **binding** qui fixe la portée : un RoleBinding limite les droits du ClusterRole à son namespace.",
        "Faux : il faudrait un ClusterRoleBinding pour tout le cluster.",
        "Faux : c'est autorisé, et très pratique pour réutiliser des rôles communs.",
        "Faux : `view` ne donne que la lecture, et pas les Secrets."],
    e: "ClusterRole = un ensemble de droits réutilisable. RoleBinding = dans un namespace ; ClusterRoleBinding = partout.", p: "03-rbac-serviceaccount" },
  { t: "sortie", cl: "sh",
    q: "Que t'apprend cette commande ?",
    c: `$ kubectl auth can-i create deployments --as=malik -n cloudpizza
no
$ kubectl auth can-i list pods --as=malik -n cloudpizza
yes`,
    o: ["Lister les Pods : oui ; créer un Deployment : non",
        "Malik n'existe pas dans le cluster",
        "Les commandes ont été exécutées par Malik lui-même",
        "Malik a les droits de lecture sur tout le namespace"],
    x: ["Juste : Malik peut lister les Pods de `cloudpizza`, mais pas y créer de Deployment. `--as` permet à un admin de tester les droits d'un autre utilisateur, sans son mot de passe.",
        "Faux : Kubernetes ne stocke pas les utilisateurs ; il évalue les règles RBAC pour ce nom.",
        "Faux : `--as` fait l'usurpation par l'admin, qui doit avoir le droit `impersonate`.",
        "Faux : on ne sait rien des autres actions. Seules deux ont été testées."],
    e: "`kubectl auth can-i` = vérifier un droit ; `--list` = tous les droits dans le namespace.", p: "03-rbac-serviceaccount" },
  { t: "sortie", cl: "sh",
    q: "Quel composant a refusé ce Pod ?",
    c: `$ kubectl apply -f debug.yaml
Error from server (Forbidden): error when creating "debug.yaml": pods "debug" is forbidden:
violates PodSecurity "restricted:latest": privileged (container "debug" must not set
securityContext.privileged=true)`,
    o: ["Pod Security Admission",
        "Le kubelet du node",
        "RBAC",
        "Le scheduler"],
    x: ["Juste : le contrôleur d'admission Pod Security, intégré à l'API server. L'admission a lieu après l'authentification et l'autorisation, avant l'écriture dans etcd. Le namespace applique le profil `restricted`.",
        "Faux : le Pod n'a jamais atteint de node.",
        "Faux : RBAC aurait répondu « cannot create resource pods » ; ici l'utilisateur a le droit, c'est le contenu qui est refusé.",
        "Faux : le scheduler ne refuse pas de Pods ; il les laisse Pending."],
    e: "Ordre dans l'API server : authentification → autorisation (RBAC) → admission (Pod Security, webhooks…) → etcd.", p: "04-pod-security" },
  { t: "yaml",
    q: "Le namespace a déjà un default-deny. Avec cette politique en plus, qui peut joindre postgres ?",
    c: `apiVersion: networking.k8s.io/v1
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
        matchLabels: { app: commandes }
    ports:
    - { protocol: TCP, port: 5432 }`,
    o: ["Seuls les Pods `app: commandes` du même namespace, sur le port 5432",
        "Les Pods `app: commandes` de tous les namespaces",
        "Tous les Pods du namespace, sur le port 5432",
        "Personne : `default-deny` l'emporte toujours"],
    x: ["Juste : seulement les Pods `app: commandes` du **même** namespace, sur le port 5432. Un `podSelector` seul dans `from` ne vise que le namespace de la politique.",
        "Faux : il faudrait ajouter un `namespaceSelector`.",
        "Faux : seuls les Pods qui ont le label `app: commandes` sont autorisés.",
        "Faux : les NetworkPolicies s'additionnent : ce qui est autorisé par l'une passe."],
    e: "Les NetworkPolicies ne font qu'autoriser : on part d'un default-deny et on ajoute des ouvertures.", p: "05-networkpolicy" }
]});

/* ---------- 2.3 Troubleshooting ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcna-2.3", qs: [
  { t: "sortie", cl: "sh",
    q: "Quelle est la cause ?",
    c: `$ kubectl get pods -l app=paiement
NAME                        READY   STATUS                       RESTARTS   AGE
paiement-7d4c9b8f5-mq2zx    0/1     CreateContainerConfigError   0          2m
$ kubectl describe pod paiement-7d4c9b8f5-mq2zx | tail -1
  Warning  Failed  kubelet  Error: secret "paiement-secret" not found`,
    o: ["Un Secret référencé est absent",
        "L'application plante au démarrage",
        "Le registre refuse l'image",
        "Le node manque de mémoire"],
    x: ["Juste : le Pod référence un Secret qui n'existe pas dans le namespace, le conteneur ne peut pas être créé. `CreateContainerConfigError` = la configuration du conteneur (Secret, ConfigMap, clé) est introuvable.",
        "Faux : l'application n'a même pas démarré (ce serait CrashLoopBackOff).",
        "Faux : ce serait `ErrImagePull` / `ImagePullBackOff`.",
        "Faux : le Pod a été placé ; c'est sa configuration qui manque."],
    e: "Le Secret doit exister dans le **même** namespace que le Pod.", p: "02-lire-les-etats-des-pods" },
  { t: "sortie", cl: "sh",
    q: "Que signifie le statut `Init:0/1` ?",
    c: `$ kubectl get pod commandes-5c8d…
NAME              READY   STATUS     RESTARTS   AGE
commandes-5c8d…   0/1     Init:0/1   0          6m`,
    o: ["Un init container n'a pas fini",
        "Le Pod télécharge encore l'image de son conteneur principal",
        "Le Pod attend que le scheduler lui trouve un node",
        "Le conteneur principal a redémarré 0 fois sur 1 autorisée"],
    x: ["Juste : le Pod a un init container (par exemple « attendre postgres ») qui ne s'est pas encore terminé ; le conteneur principal attend. Les init containers s'exécutent un par un, jusqu'au bout. `kubectl logs <pod> -c <init>` dit ce qu'il attend.",
        "Faux : on verrait `ContainerCreating` (ou `PodInitializing`).",
        "Faux : on verrait `Pending`.",
        "Faux : `0/1` compte les init containers terminés sur le total."],
    e: "Un init container bloqué = souvent une dépendance (base, Service, DNS) pas encore joignable.", p: "02-lire-les-etats-des-pods" },
  { t: "sortie", cl: "sh",
    q: "Quelle est la meilleure prochaine commande ?",
    c: `$ kubectl describe pod cuisine-6c… | grep -A4 "Last State"
    Last State:     Terminated
      Reason:       Error
      Exit Code:    1
      Started:      Thu, 19 Nov 2026 14:02:11 +0100
      Finished:     Thu, 19 Nov 2026 14:02:12 +0100`,
    o: ["`kubectl logs … --previous`",
        "Augmenter la limite mémoire du conteneur",
        "`kubectl describe node` pour voir la pression",
        "`kubectl rollout restart`"],
    x: ["Juste : code 1 en une seconde = l'application s'est arrêtée seule en erreur (configuration, dépendance…). `--previous` montre les derniers logs du conteneur qui vient de mourir.",
        "Faux : un manque de mémoire donnerait `OOMKilled` et le code 137.",
        "Faux : le conteneur a bien démarré sur son node ; le node n'est pas en cause.",
        "Faux : redémarrer ne corrige rien et on ne sait toujours pas pourquoi l'application plante."],
    e: "Code 137 = tué (SIGKILL, souvent OOM) ; code 1 (ou autre) = l'application s'est arrêtée en erreur.", p: "03-describe-events-logs" },
  { t: "sortie", cl: "sh",
    q: "Que va-t-il se passer sur ce node ?",
    c: `$ kubectl describe node w2 | grep -A6 Conditions
Conditions:
  Type             Status  Reason
  MemoryPressure   False   KubeletHasSufficientMemory
  DiskPressure     True    KubeletHasDiskPressure
  PIDPressure      False   KubeletHasSufficientPID
  Ready            True    KubeletReady`,
    o: ["Expulsions, et plus de nouveaux Pods",
        "Le node va redémarrer pour libérer son disque",
        "Rien : le node est Ready",
        "Les conteneurs passent en lecture seule sur ce node"],
    x: ["Juste : le kubelet va expulser des Pods pour libérer de la place, et le node refuse les nouveaux Pods (taint `disk-pressure`). Sous pression, il nettoie d'abord images et conteneurs arrêtés, puis expulse des Pods (BestEffort en premier).",
        "Faux : Kubernetes ne redémarre pas les machines.",
        "Faux : Ready ne veut pas dire « sans problème » ; la condition DiskPressure a des effets.",
        "Faux : ce n'est pas un mécanisme de Kubernetes."],
    e: "Causes fréquentes : logs ou images qui remplissent le disque, emptyDir sans `sizeLimit`.", p: "03-describe-events-logs" }
]});

/* ---------- 3.1 Application Delivery ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcna-3.1", qs: [
  { t: "yaml", cf: "environnements/prod/kustomization.yaml",
    q: "Que produit `kubectl kustomize environnements/prod` ?",
    c: `namespace: cloudpizza
resources:
- ../../base
images:
- name: registry.cloudpizza.fr/front
  newTag: "3.2"`,
    o: ["La base, dans `cloudpizza`, front en `3.2`",
        "Seulement le Deployment du front, avec l'image `3.2`",
        "Une erreur : il manque un gabarit Helm",
        "La base dans `cloudpizza`, avec toutes les images en `3.2`"],
    x: ["Juste : les manifestes de la base, placés dans le namespace `cloudpizza`, avec l'image du front passée en `3.2`. Kustomize part de la base et applique les modifications déclarées, sans gabarit.",
        "Faux : `resources` inclut toute la base.",
        "Faux : Kustomize n'utilise pas de gabarits, c'est sa différence avec Helm.",
        "Faux : `images` ne modifie que l'image nommée, celle du front."],
    e: "Kustomize : une base + des surcouches (overlays) par environnement. Intégré à kubectl (`kubectl apply -k`).", p: "03-helm-et-kustomize" },
  { t: "sortie", cl: "sh",
    q: "Que signifie cet état ?",
    c: `$ argocd app get cloudpizza-prod
Sync Status:    OutOfSync from main (7f2c1a9)
Health Status:  Healthy`,
    o: ["Écart avec Git, mais applications saines",
        "L'application est en panne, mais Git est à jour",
        "Git est en avance et le cluster va être effacé",
        "Argo CD a perdu l'accès au dépôt Git"],
    x: ["Juste : le cluster ne correspond pas à Git (nouveau commit non appliqué, ou modification manuelle), mais les applications fonctionnent. Sync = l'écart avec Git ; Health = l'état de santé des ressources.",
        "Faux : Healthy = les ressources sont saines, et OutOfSync = le cluster ne suit pas Git.",
        "Faux : la synchronisation appliquerait l'écart, sans effacer ce qui est dans Git.",
        "Faux : il connaît le dernier commit (7f2c1a9), il lit donc bien le dépôt."],
    e: "Un écart peut venir d'un commit pas encore appliqué ou d'un `kubectl edit` (drift).", p: "02-gitops" },
  { t: "sortie", cl: "sh",
    q: "Malik lance `helm rollback cloudpizza 2`. Quel sera le nouvel historique ?",
    c: `$ helm history cloudpizza
REVISION   STATUS       CHART              DESCRIPTION
1          superseded   cloudpizza-1.0.0   Install complete
2          superseded   cloudpizza-1.1.0   Upgrade complete
3          deployed     cloudpizza-1.2.0   Upgrade complete`,
    o: ["Une révision 4 est créée, avec le contenu de la révision 2",
        "La révision 3 est supprimée et la 2 redevient « deployed »",
        "Les révisions 2 et 3 sont fusionnées",
        "Le rollback échoue : on ne peut revenir qu'à la révision précédente"],
    x: ["Juste : Helm n'efface pas l'historique : un rollback est une nouvelle révision.",
        "Faux : l'historique est conservé.",
        "Faux : ça n'existe pas.",
        "Faux : on peut revenir à n'importe quelle révision gardée."],
    e: "Helm stocke chaque révision (dans des Secrets du namespace) : c'est ce qui permet `helm rollback`.", p: "03-helm-et-kustomize" },
  { t: "yaml",
    q: "Quel est l'effet de cette stratégie lors d'une mise à jour ?",
    c: `spec:
  replicas: 3
  strategy:
    type: Recreate`,
    o: ["Tous les anciens Pods sont arrêtés avant les nouveaux : il y a une coupure",
        "Les Pods sont remplacés un par un, sans coupure",
        "Les nouveaux Pods reçoivent 10 % du trafic",
        "Les nouveaux Pods démarrent avant l'arrêt des anciens"],
    x: ["Juste : tous les anciens Pods sont arrêtés avant la création des nouveaux, d'où une coupure. Utile quand deux versions ne peuvent pas tourner en même temps (schéma de base incompatible, volume RWO…).",
        "Faux : c'est `RollingUpdate`, la stratégie par défaut.",
        "Faux : c'est un canary, qui demande un outil ou la Gateway API.",
        "Faux : c'est l'inverse avec Recreate."],
    e: "Deux stratégies natives : RollingUpdate (par défaut) et Recreate. Canary et blue/green demandent des outils en plus.", p: "04-strategies-de-deploiement" }
]});

/* ---------- 3.2 Debugging ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcna-3.2", qs: [
  { t: "sortie", cl: "sh",
    q: "Comment examiner ce conteneur de l'intérieur ?",
    c: `$ kubectl exec -it paiement-8f4c… -- sh
error: Internal error occurred: error executing command in container: failed to exec in container:
exec: "sh": executable file not found in $PATH`,
    o: ["`kubectl debug -it … --image=busybox --target=paiement`",
        "`kubectl exec -it … -- /busybox/sh`",
        "`kubectl debug node/… -it --image=busybox`",
        "`kubectl attach -it paiement-8f4c… -c paiement`"],
    x: ["Juste : l'image est distroless (sans shell). Le conteneur éphémère apporte ses outils et partage l'espace des processus du conteneur visé (`--target`).",
        "Faux : une image distroless n'embarque pas busybox.",
        "Faux : cela ouvre un shell sur le node, pas dans l'espace du conteneur.",
        "Faux : `attach` se branche sur le processus de l'application, sans apporter de shell."],
    e: "`kubectl debug` : conteneur éphémère dans un Pod, copie d'un Pod, ou Pod de débogage sur un node.", p: "02-kubectl-debug-conteneurs-ephemeres" },
  { t: "sortie", cl: "sh",
    q: "Qui peut joindre l'API à travers cette commande ?",
    c: `$ kubectl port-forward svc/commandes 8080:80
Forwarding from 127.0.0.1:8080 -> 8080
Forwarding from [::1]:8080 -> 8080`,
    o: ["Seulement la machine de Malik",
        "Tous les Pods du cluster, via le port 8080",
        "Toutes les machines du réseau local de Malik",
        "Tous les nodes du cluster, sur le port 8080"],
    x: ["Juste : le tunnel écoute sur 127.0.0.1, en passant par l'API server. port-forward ouvre un tunnel du poste local vers un Pod (choisi derrière le Service). Il dure tant que la commande tourne.",
        "Faux : rien n'est exposé publiquement.",
        "Faux : l'adresse 127.0.0.1 n'est joignable que depuis la machine elle-même (il faudrait `--address 0.0.0.0`).",
        "Faux : le port est ouvert sur le poste local seulement."],
    e: "Pratique pour isoler une couche (tester l'API sans l'Ingress ni le front).", p: "01-exec-logs-port-forward" },
  { t: "sortie", cl: "sh",
    q: "Malik cherche une erreur qui a pu se produire dans n'importe lequel des 3 Pods. Que montre cette commande, et que faire ?",
    c: `$ kubectl logs deploy/commandes --since=1h | grep ERROR
Found 3 pods, using pod/commandes-5c8d7b9f6-4dmx2
(aucune ligne)`,
    o: ["Un seul Pod : utiliser `-l app=commandes --prefix`",
        "Les 3 Pods : il n'y a donc aucune erreur",
        "Les 3 Pods, mais seulement le dernier conteneur redémarré",
        "Un seul Pod : ajouter `--all-containers` pour voir les autres"],
    x: ["Juste : avec `deploy/…`, kubectl choisit un seul des 3 Pods. Le selector `-l` (`kubectl logs -l app=commandes --prefix --since=1h`) lit tous les Pods correspondants, et `--prefix` indique de quel Pod vient chaque ligne.",
        "Faux : le message « using pod/… » montre qu'un seul Pod a été lu.",
        "Faux : un seul Pod a été lu, comme l'indique le message « using pod/… ».",
        "Faux : `--all-containers` lit tous les conteneurs du Pod choisi, pas les autres Pods."],
    e: "Pour de vrais besoins à plusieurs Pods, on centralise les logs (Fluent Bit vers Loki ou Elasticsearch, par exemple).", p: "01-exec-logs-port-forward" }
]});

/* ---------- 4.1 Observability ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcna-4.1", qs: [
  { t: "yaml", cl: "txt",
    q: "Que calcule cette requête PromQL ?",
    c: `sum(rate(http_requests_total{service="commandes", code=~"5.."}[5m]))`,
    o: ["Les erreurs 5xx par seconde, sur 5 minutes",
        "Le nombre total d'erreurs 5xx depuis le démarrage",
        "Le pourcentage de requêtes en erreur 5xx",
        "Le nombre d'erreurs 5xx sur les 5 dernières minutes"],
    x: ["Juste : c'est le nombre moyen d'erreurs serveur par seconde sur `commandes`, calculé sur 5 minutes. `rate` transforme un compteur en vitesse par seconde, et `sum` additionne toutes les séries (tous les Pods).",
        "Faux : ce serait la valeur brute du compteur.",
        "Faux : il faudrait diviser par le total des requêtes.",
        "Faux : ce serait `increase(...[5m])`. `rate` donne une vitesse par seconde."],
    e: "Un counter s'interroge presque toujours avec `rate()` ou `increase()`.", p: "02-prometheus-grafana" },
  { t: "sortie", cl: "txt",
    q: "Cette trace d'une commande lente indique quel coupable ?",
    c: `Trace 4bf92f35…  POST /api/commandes  (830 ms)
├─ front          830 ms
│  └─ commandes   805 ms
│     ├─ redis      2 ms
│     ├─ postgres  760 ms   SELECT * FROM commandes WHERE client_id = $1
│     └─ cuisine    18 ms`,
    o: ["La requête SQL vers postgres",
        "Le front, qui attend 830 ms au total",
        "Le service commandes, qui prend 805 ms",
        "Le réseau"],
    x: ["Juste : elle prend 760 ms sur 830. Chaque span montre le temps d'une étape : presque tout le temps est passé dans l'appel à postgres.",
        "Faux : le front attend juste commandes (830 ms au total, dont 805 dans commandes).",
        "Faux : commandes dure 805 ms, mais 760 ms sont passées à attendre postgres. Son propre travail est court.",
        "Faux : 2 ms."],
    e: "Le tracing distribué montre où le temps est perdu à travers plusieurs services.", p: "03-opentelemetry" },
  { t: "sortie", cl: "txt",
    q: "Le SLO de `commandes` est 99,9 % de disponibilité par mois de 30 jours. Que dit ce tableau de bord ?",
    c: `SLO disponibilité commandes      cible 99,9 % / 30 jours
Disponibilité mesurée            99,93 %
Budget d'erreur total            43 min
Budget d'erreur consommé         30 min  (70 %)`,
    o: ["Il reste ~13 minutes de budget d'erreur",
        "Le SLO est raté : le budget est presque épuisé",
        "Le service a été indisponible 99,93 % du temps",
        "Il reste 30 minutes, car 43 − 13 = 30"],
    x: ["Juste : 0,1 % de 30 jours ≈ 43 minutes de budget, il en reste environ 13. Prudence avec les mises en production risquées.",
        "Faux : 99,93 % est au-dessus de la cible de 99,9 %. Le budget est entamé, pas dépassé.",
        "Faux : c'est la disponibilité, pas l'indisponibilité.",
        "Faux : le tableau indique le budget restant (13 minutes), pas le budget consommé."],
    e: "SLI = la mesure ; SLO = l'objectif ; budget d'erreur = 100 % − SLO.", p: "04-sli-slo-et-couts" }
]});

/* ---------- 4.2 Cloud Native Ecosystem and Principles ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcna-4.2", qs: [
  { t: "yaml",
    q: "Depuis le passage à 3 réplicas, des clients sont déconnectés au hasard. Quel principe ce Deployment ne respecte-t-il pas ?",
    c: `containers:
- name: front
  image: registry.cloudpizza.fr/front:3.1
  env:
  - name: SESSIONS_DIR
    value: /tmp/sessions        # les paniers des clients sont stockés ici
replicas: 3`,
    o: ["Des processus sans état (sessions hors des Pods)",
        "La configuration dans l'environnement",
        "Les services externes vus comme des ressources attachées",
        "La parité entre environnements"],
    x: ["Juste : les sessions sont stockées dans chaque Pod, alors que les requêtes d'un client arrivent sur des Pods différents. 12-factor, facteur VI : l'état partagé va dans un service externe (redis, base), pour que n'importe quel Pod puisse servir n'importe quelle requête.",
        "Faux : la configuration est bien passée par une variable d'environnement.",
        "Faux : c'est justement en traitant le stockage des sessions comme un service externe qu'on corrige le problème. Le principe violé est l'absence d'état.",
        "Faux : rien ne concerne les différences entre environnements ici."],
    e: "Un Pod doit pouvoir disparaître à tout moment sans perdre de données : c'est ce qui permet de scaler et de mettre à jour librement.", p: "02-12-factor-et-resilience" },
  { t: "yaml",
    q: "Que fait cette ressource Knative ?",
    c: `apiVersion: serving.knative.dev/v1
kind: Service
metadata:
  name: generateur-factures
spec:
  template:
    metadata:
      annotations:
        autoscaling.knative.dev/min-scale: "0"
    spec:
      containers:
      - image: registry.cloudpizza.fr/factures:1.0`,
    o: ["Elle déploie un service qui descend à zéro",
        "Elle crée un Service Kubernetes classique de type ClusterIP",
        "Elle lance le générateur une fois par jour",
        "Elle garde toujours au moins un Pod prêt"],
    x: ["Juste : elle déploie le générateur de factures en mode serverless : 0 Pod quand il n'y a aucune requête, des Pods créés à la demande. Knative Serving gère le routage et l'autoscaling, jusqu'à zéro. Contrepartie : un démarrage à froid à la première requête.",
        "Faux : c'est une ressource Knative (`serving.knative.dev`), qui crée bien plus qu'un Service.",
        "Faux : ce serait un CronJob.",
        "Faux : `min-scale: 0` autorise justement l'arrêt complet quand il n'y a pas de trafic."],
    e: "Serverless sur Kubernetes : Knative, OpenFaaS, KEDA (autoscaling événementiel).", p: "03-serverless" }
]});

/* ---------- Ajouts du 2026-12-02 : D3 et D4 ---------- */

/* 3.2 Debugging */
(window.KQB = window.KQB || []).push({ bank: "kcna-3.2", qs: [
  { t: "sortie", cl: "sh",
    q: "En production, les commandes apparaissent dans la base de recette. Que faut-il faire ?",
    c: `$ kubectl exec -n cloudpizza deploy/commandes -- env | grep DB_
DB_HOST=postgres.recette.svc.cluster.local
DB_PORT=5432`,
    o: ["Corriger `DB_HOST` dans Git, puis redémarrer les Pods",
        "Lancer `kubectl exec … -- export DB_HOST=postgres` dans chaque Pod",
        "Corriger `DB_HOST` dans le ConfigMap : les Pods le reliront",
        "Ajouter une NetworkPolicy qui bloque le namespace `recette`"],
    x: ["Juste : la configuration de prod pointe vers la base de recette. On corrige la source (dans Git), puis `kubectl rollout restart` (ou le déploiement GitOps) recrée les Pods, car les variables d'environnement ne sont lues qu'au démarrage.",
        "Faux : un `export` dans un shell à part ne change pas l'environnement du processus déjà lancé, et disparaîtrait de toute façon au redémarrage.",
        "Faux : sans redémarrage, des variables d'environnement ne sont jamais relues. Et une modification hors de Git serait écrasée.",
        "Faux : cela couperait l'accès sans corriger la configuration, et l'application tomberait en erreur."],
    e: "`exec … -- env` montre la configuration réellement vue. Une variable d'environnement corrigée ne s'applique qu'aux nouveaux Pods.", p: "03-enquetes-applicatives" },
  { t: "sortie", cl: "sh",
    q: "Que faire avant de pouvoir utiliser ce tunnel ?",
    c: `$ kubectl port-forward pod/commandes-7c9d4-qz8wn 8080:8080
error: unable to forward port because pod is not running. Current status=Pending`,
    o: ["Comprendre pourquoi le Pod est Pending",
        "Choisir un autre port local, 8080 est déjà pris",
        "Relancer la commande avec `sudo`",
        "Passer par le Service au lieu du Pod"],
    x: ["Juste : port-forward exige un Pod qui tourne. Tant qu'il n'est pas placé et démarré, il n'y a rien à joindre : on regarde d'abord `kubectl describe pod` et les events de scheduling.",
        "Faux : un port local occupé donnerait `address already in use`.",
        "Faux : il ne s'agit pas de droits sur le poste local.",
        "Faux : avec un Service, port-forward choisit un Pod derrière lui. Il faut toujours un Pod qui tourne."],
    e: "Debugging applicatif seulement quand le Pod tourne. Un Pod Pending relève du troubleshooting (scheduling, ressources, PVC…).", p: "01-exec-logs-port-forward" },
  { t: "sortie", cl: "sh",
    q: "Malik a fini son enquête et quitté le shell du conteneur de debug. Comment retirer ce conteneur du Pod ?",
    c: `$ kubectl get pod paiement-8f4c9-k2x7d -o jsonpath='{.spec.ephemeralContainers[*].name}'
debugger-x7k2p`,
    o: ["On ne peut pas, il reste jusqu'au remplacement du Pod",
        "`kubectl debug paiement-8f4c9-k2x7d --remove debugger-x7k2p`",
        "`kubectl edit pod` et supprimer la ligne du conteneur",
        "Il est retiré automatiquement à la sortie du shell"],
    x: ["Juste : un conteneur éphémère ne peut pas être retiré. Il reste déclaré (arrêté, jamais redémarré) et disparaîtra avec le Pod (lors du prochain déploiement, par exemple).",
        "Faux : cette option n'existe pas.",
        "Faux : la liste des conteneurs éphémères ne se modifie pas après coup.",
        "Faux : son processus s'arrête avec le shell, mais il reste listé dans le Pod."],
    e: "Conteneur éphémère : ajouté à un Pod vivant, jamais redémarré, impossible à retirer. Il vit et meurt avec le Pod.", p: "02-kubectl-debug-conteneurs-ephemeres" }
]});

/* 3.1 Application Delivery */
(window.KQB = window.KQB || []).push({ bank: "kcna-3.1", qs: [
  { t: "yaml", cf: "argocd/cloudpizza-prod.yaml",
    q: "Git déclare 3 réplicas pour `front`. Jade lance `kubectl scale deploy front --replicas=6`. Que fait Argo CD avec cette configuration ?",
    c: `spec:
  source:
    repoURL: https://git.cloudpizza.fr/plateforme/deploiements.git
    path: environnements/prod
  syncPolicy:
    automated:
      prune: true`,
    o: ["Il signale `OutOfSync`, sans remettre 3 réplicas tout seul",
        "Il remet immédiatement 3 réplicas",
        "Il modifie Git pour y inscrire 6 réplicas",
        "Il remet 3 réplicas à la prochaine synchronisation périodique"],
    x: ["Juste : il signale l'application `OutOfSync`, mais ne remet pas 3 réplicas tout seul, car `selfHeal` n'est pas activé. La synchronisation automatique se déclenche sur un changement dans Git ; une modification faite dans le cluster est seulement détectée.",
        "Faux : il faudrait `selfHeal: true` pour corriger automatiquement la dérive.",
        "Faux : l'agent GitOps lit Git, il n'y écrit jamais.",
        "Faux : sans `selfHeal`, la synchronisation automatique ne réagit qu'aux nouveaux commits, pas à une dérive du cluster."],
    e: "`automated` = appliquer les changements de Git. `selfHeal` = annuler aussi les changements faits à la main. `prune` = supprimer ce qui a disparu de Git.", p: "02-gitops" },
  { t: "sortie", cl: "sh",
    q: "Le chart déclare `replicas: 2` dans `values.yaml`, et `values-prod.yaml` contient `replicas: 5`. Combien de réplicas aura la release ?",
    c: `$ helm install commandes ./chart-commandes -f values-prod.yaml --set replicas=3`,
    o: ["3",
        "5",
        "2",
        "Helm refuse"],
    x: ["Juste : `--set` l'emporte sur `-f`, qui l'emporte sur le `values.yaml` du chart. Ordre de priorité croissant : `values.yaml` du chart, puis les fichiers `-f` (dans l'ordre), puis `--set`.",
        "Faux : `--set` est appliqué après les fichiers `-f`.",
        "Faux : surcharger les valeurs par défaut, c'est tout l'intérêt de `values.yaml`.",
        "Faux : Helm fusionne les valeurs, la dernière source gagne."],
    e: "Helm : chart `values.yaml` < `-f fichier.yaml` < `--set`. La source la plus spécifique gagne.", p: "03-helm-et-kustomize" },
  { t: "sortie", cl: "txt",
    q: "Ce pipeline de CI vient d'échouer à l'étape de scan. Où en est la production ?",
    c: `✓ Tests                 12 s
✓ Construire l'image    48 s
✗ Scanner l'image
  registry.cloudpizza.fr/commandes:a1b2c3 (debian 12.5)
  Total: 1 (CRITICAL: 1)
  │ openssl │ CVE-2026-1234 │ CRITICAL │ 3.0.11 │ 3.0.14 │
  Error: Process completed with exit code 1.
○ Publier               (ignoré)`,
    o: ["Inchangée",
        "La nouvelle version est déployée, avec un avertissement",
        "La production est arrêtée jusqu'à la correction de la faille",
        "L'image est publiée, mais l'agent GitOps refuse de la déployer"],
    x: ["Juste : `--exit-code 1` fait échouer l'étape, la chaîne s'arrête et la publication est ignorée. L'image n'a pas été publiée, rien ne peut la déployer : la production garde la version précédente. Il faut mettre à jour openssl (3.0.14) et relancer.",
        "Faux : le pipeline s'est arrêté avant la publication.",
        "Faux : un échec de CI n'a aucun effet sur ce qui tourne déjà.",
        "Faux : l'étape « Publier » n'a pas été exécutée, il n'y a rien à refuser."],
    e: "Un pipeline s'arrête à la première étape en échec. Un scan bloquant empêche une image vulnérable d'atteindre le registre.", p: "01-ci-cd" }
]});

/* 4.1 Observability */
(window.KQB = window.KQB || []).push({ bank: "kcna-4.1", qs: [
  { t: "yaml",
    q: "Le taux d'erreurs de `commandes` monte à 8 % pendant 4 minutes, puis redescend à 1 %. Que fait cette règle ?",
    c: `- alert: CommandesTropDErreurs
  expr: |
    sum(rate(http_requests_total{service="commandes",code=~"5.."}[5m]))
      / sum(rate(http_requests_total{service="commandes"}[5m])) > 0.05
  for: 10m`,
    o: ["Rien n'est envoyé",
        "Une alerte est envoyée dès que le taux dépasse 5 %",
        "Une alerte est envoyée 10 minutes après le pic",
        "Une alerte est envoyée, puis résolue au retour à 1 %"],
    x: ["Juste : la condition doit rester vraie pendant 10 minutes d'affilée avant que l'alerte se déclenche. Pendant les 4 minutes, elle est en attente (`pending`), puis elle redevient inactive. Le `for` évite les alertes sur des pics passagers.",
        "Faux : sans `for`, ce serait le cas. Ici, il faut 10 minutes continues.",
        "Faux : si la condition redevient fausse, le compteur repart de zéro.",
        "Faux : l'alerte n'a jamais atteint l'état `firing`, donc rien n'a été envoyé ni résolu."],
    e: "`expr` = la condition, `for` = la durée pendant laquelle elle doit rester vraie. Alertmanager envoie ensuite la notification.", p: "02-prometheus-grafana" },
  { t: "sortie", cl: "txt",
    q: "À quoi sert le champ `trace_id` de cette ligne de log ?",
    c: `{"ts":"2026-12-02T12:41:07Z","level":"error","service":"paiement",
 "msg":"autorisation refusée","commande":"C-4812","trace_id":"4bf92f3577b34da6"}`,
    o: ["À retrouver la trace de la requête",
        "À identifier le Pod",
        "À regrouper les logs d'un même utilisateur",
        "À compter le nombre d'erreurs dans Prometheus"],
    x: ["Juste : le `trace_id` relie le log à la trace complète (par exemple dans Jaeger), avec tous les services traversés et leurs durées. On passe ainsi du symptôme au parcours complet.",
        "Faux : le Pod est ajouté par l'agent de collecte (métadonnées Kubernetes), pas par le `trace_id`.",
        "Faux : un utilisateur fait de nombreuses requêtes. Le `trace_id` identifie une requête, pas un utilisateur.",
        "Faux : un identifiant unique ne doit jamais devenir un label Prometheus (explosion de la cardinalité)."],
    e: "Logs structurés + `trace_id` = corrélation entre logs et traces. C'est ce qui rend les trois signaux complémentaires.", p: "01-logs-metriques-traces" }
]});

/* 4.2 Ecosystem & principles */
(window.KQB = window.KQB || []).push({ bank: "kcna-4.2", qs: [
  { t: "yaml",
    q: "Après réception de SIGTERM, l'application `commandes` peut mettre jusqu'à 45 secondes pour terminer les commandes en cours. Que se passe-t-il à chaque déploiement ?",
    c: `spec:
  terminationGracePeriodSeconds: 30
  containers:
  - name: api
    image: registry.cloudpizza.fr/commandes:a1b2c3`,
    o: ["SIGKILL après 30 s : commandes perdues",
        "Kubernetes attend la fin des commandes, quelle que soit la durée",
        "Il n'y a pas de SIGTERM",
        "Le rolling update attend la fin des commandes en cours"],
    x: ["Juste : après 30 s, Kubernetes envoie SIGKILL, et les commandes encore en cours sont perdues. SIGTERM, puis attente de `terminationGracePeriodSeconds`, puis SIGKILL : il faut augmenter ce délai (par exemple à 60 s).",
        "Faux : le délai est plafonné par `terminationGracePeriodSeconds`.",
        "Faux : SIGTERM est toujours envoyé en premier.",
        "Faux : le rolling update continue. Les anciens Pods sont simplement tués à la fin du délai."],
    e: "Arrêt propre (12-factor, « jetable ») : l'application gère SIGTERM, et le délai de grâce doit lui laisser le temps de finir.", p: "02-12-factor-et-resilience" }
]});

/* 4.3 Community & collaboration */
(window.KQB = window.KQB || []).push({ bank: "kcna-4.3", qs: [
  { t: "sortie", cl: "txt",
    q: "Inès a proposé une correction de la documentation en français. Pourquoi sa pull request n'est-elle pas encore fusionnée ?",
    c: `PR #48412 · kubernetes/website
Labels : language/fr · lgtm · cncf-cla: yes
k8s-ci-robot : This PR is NOT APPROVED
  Needs approval from an approver in each of these files:
  - content/fr/OWNERS`,
    o: ["Il manque le `/approve` d'un approver",
        "Il manque la signature du CLA de la CNCF",
        "Il manque le `/lgtm` d'un reviewer",
        "Elle attend la fin du gel du code de la release"],
    x: ["Juste : un approver déclaré dans le fichier OWNERS concerné doit l'approuver. Un reviewer a donné `/lgtm`, et le robot fusionnera automatiquement après l'approbation.",
        "Faux : le label `cncf-cla: yes` montre que le CLA est signé.",
        "Faux : le `/lgtm` a déjà été donné (label `lgtm`).",
        "Faux : le gel du code concerne le dépôt de Kubernetes, pas la documentation, et rien ne l'indique ici."],
    e: "Dans le projet Kubernetes : `/lgtm` (relecture) + `/approve` (approver dans OWNERS) → fusion automatique par le robot.", p: "02-sigs-keps-releases" }
]});
