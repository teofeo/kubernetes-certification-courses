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
    o: ["`COPY . .` copie tout le code avant `RUN pip install` : le moindre changement invalide le cache de cette couche et de toutes les suivantes",
        "L'image `slim` ne garde pas de cache entre deux builds",
        "`WORKDIR` efface le cache à chaque build",
        "`CMD` force la reconstruction de toutes les couches"],
    x: ["Juste : il faut d'abord copier `requirements.txt` seul, lancer `pip install`, puis copier le reste du code. La couche des dépendances reste alors en cache.",
        "Faux : le cache de build ne dépend pas de l'image de base choisie.",
        "Faux : `WORKDIR` crée juste le dossier de travail, sans effet sur le cache.",
        "Faux : `CMD` ne fait que définir la commande de démarrage (métadonnée)."],
    e: "Chaque instruction crée une couche. Si une couche change, toutes celles qui suivent sont reconstruites : on place ce qui change le moins souvent en premier.", p: "02-images-et-couches" },
  { t: "sortie", cl: "sh",
    q: "Que manque-t-il pour que ce Pod démarre ?",
    c: `$ kubectl describe pod rapports-28911… | tail -3
  Warning  Failed   kubelet  Failed to pull image "registry.cloudpizza.fr/rapports:2.0":
           failed to authorize: failed to fetch oauth token: unexpected status: 401 Unauthorized
  Warning  Failed   kubelet  Error: ErrImagePull`,
    o: ["Des identifiants pour le registre privé : un `imagePullSecret` dans le Pod (ou son ServiceAccount)",
        "Le tag `2.0` n'existe pas dans le registre",
        "Le node n'a plus de place sur son disque",
        "Le runtime de conteneurs est arrêté"],
    x: ["Juste : 401 Unauthorized = le registre exige une authentification que le kubelet n'a pas fournie.",
        "Faux : un tag absent donnerait `manifest unknown` ou `not found`.",
        "Faux : on aurait une erreur d'écriture ou une éviction, pas un 401.",
        "Faux : c'est justement le runtime (via le kubelet) qui a contacté le registre et reçu la réponse."],
    e: "« unauthorized » = identifiants manquants ou faux ; « manifest unknown » = image ou tag introuvable.", p: "03-registres" },
  { t: "yaml",
    q: "Quelle image le kubelet va-t-il réellement télécharger ?",
    c: `containers:
- name: cuisine
  image: registry.cloudpizza.fr/cuisine:1.4@sha256:e02b3f41...`,
    o: ["Celle qui correspond au digest `sha256:e02b3f41...`, quel que soit l'endroit où pointe le tag 1.4",
        "Celle qui correspond au tag 1.4 ; le digest n'est qu'un commentaire",
        "La dernière version (`latest`), car il y a deux références",
        "Aucune : une référence avec tag et digest est refusée"],
    x: ["Juste : quand un digest est présent, c'est lui qui fait foi. Le tag est seulement informatif pour les humains.",
        "Faux : c'est l'inverse.",
        "Faux : `latest` n'est utilisé que si aucun tag ni digest n'est donné.",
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
    o: ["L'API server le refuse : le selector (`app: front`) ne correspond pas aux labels du template (`app: site`)",
        "Le Deployment est créé, mais aucun Pod n'apparaît",
        "Le Deployment crée des Pods en boucle, sans jamais les reconnaître",
        "Kubernetes corrige automatiquement le selector"],
    x: ["Juste : pour un Deployment, la validation exige que `selector` sélectionne les labels du template (« selector does not match template labels »).",
        "Faux : la validation a lieu avant la création ; rien n'est créé.",
        "Faux : c'est justement ce que la validation empêche.",
        "Faux : Kubernetes ne réécrit jamais un manifeste invalide."],
    e: "Le selector d'un Deployment doit correspondre aux labels de son template, sinon il ne pourrait pas retrouver ses propres Pods.", p: "08-replicaset-deployment" },
  { t: "sortie", cl: "sh",
    q: "Pourquoi y a-t-il deux ReplicaSets pour un seul Deployment ?",
    c: `$ kubectl get rs -l app=commandes
NAME                   DESIRED   CURRENT   READY   AGE
commandes-6f9b8c7d4    0         0         0       12d
commandes-7c5d9f8b6    3         3         3       2h`,
    o: ["Une mise à jour a eu lieu il y a 2 h : l'ancien ReplicaSet est gardé à 0 réplica pour permettre un retour arrière",
        "Le premier ReplicaSet est cassé et doit être supprimé à la main",
        "Le Deployment a été créé deux fois",
        "Un ReplicaSet sert aux Pods, l'autre aux Services"],
    x: ["Juste : chaque version du template crée un ReplicaSet. Les anciens restent (à 0) dans l'historique, ce qui permet `kubectl rollout undo`.",
        "Faux : il est normal, à 0 réplica. Le nombre gardé dépend de `revisionHistoryLimit` (10 par défaut).",
        "Faux : un nom de Deployment est unique dans un namespace.",
        "Faux : les ReplicaSets ne gèrent que des Pods."],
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
    o: ["La migration a échoué trois fois : avec `backoffLimit: 2` (1 essai + 2 nouveaux essais), le Job abandonne et passe en échec",
        "Le Job tourne encore et va réessayer indéfiniment",
        "La migration a réussi, les Pods en Error sont normaux",
        "Les trois Pods ont tourné en même temps"],
    x: ["Juste : `restartPolicy: Never` crée un nouveau Pod à chaque essai. Après `backoffLimit` nouveaux essais, le Job est `Failed`. Les logs des Pods expliquent l'erreur.",
        "Faux : le statut est `Failed` et le nombre d'essais est limité.",
        "Faux : COMPLETIONS vaut 0/1.",
        "Faux : leurs âges (4, 3 et 2 minutes) montrent qu'ils se sont suivis."],
    e: "Un Job réessaie jusqu'à `backoffLimit`, avec un délai croissant entre les essais.", p: "10-job-cronjob" },
  { t: "yaml",
    q: "Quand ce CronJob se déclenche-t-il ?",
    c: `spec:
  schedule: "*/15 9-23 * * *"
  timeZone: "Europe/Paris"`,
    o: ["Toutes les 15 minutes, de 9 h à 23 h 45, tous les jours",
        "À 9 h 15 et à 23 h 15 chaque jour",
        "Toutes les 15 heures",
        "Le 15 de chaque mois, entre le 9 et le 23"],
    x: ["Juste : champ 1 = minutes (`*/15` : 0, 15, 30, 45), champ 2 = heures (9 à 23), puis jour du mois, mois et jour de la semaine (tous).",
        "Faux : `*/15` veut dire « toutes les 15 minutes », pas « à la minute 15 ».",
        "Faux : `*/15` est dans le champ des minutes.",
        "Faux : le jour du mois est le 3e champ, ici `*`."],
    e: "Format cron : minute, heure, jour du mois, mois, jour de la semaine.", p: "10-job-cronjob" },
  { t: "yaml",
    q: "Jade modifie `LOG_LEVEL: \"debug\"` dans le ConfigMap. Que voient les Pods `commandes` déjà lancés ?",
    c: `containers:
- name: commandes
  envFrom:
  - configMapRef: { name: commandes-config }`,
    o: ["Rien : les variables d'environnement sont lues au démarrage. Il faut relancer les Pods (`kubectl rollout restart`)",
        "Ils passent en debug dans les secondes qui suivent",
        "Ils redémarrent automatiquement pour prendre la nouvelle valeur",
        "Le ConfigMap est verrouillé tant que des Pods l'utilisent"],
    x: ["Juste : l'environnement d'un processus est fixé à son lancement. Seuls les ConfigMaps montés en fichiers (sans subPath) se mettent à jour, et l'application doit relire le fichier.",
        "Faux : ce serait vrai seulement pour un volume, et si l'application relit le fichier.",
        "Faux : Kubernetes ne redémarre pas les Pods quand un ConfigMap change.",
        "Faux : un ConfigMap se modifie à tout moment (sauf s'il est marqué `immutable`)."],
    e: "Variable d'environnement = lue une fois, au démarrage. Fichier monté = mis à jour, avec un délai.", p: "11-configmap-secret" },
  { t: "sortie", cl: "sh",
    q: "Que signifie `1/2` dans la colonne READY ?",
    c: `$ kubectl get pod commandes-7c5d9f8b6-xk2lp
NAME                        READY   STATUS    RESTARTS   AGE
commandes-7c5d9f8b6-xk2lp   1/2     Running   0          5m`,
    o: ["Le Pod a deux conteneurs ; un seul est prêt. Le Pod n'est donc pas Ready et ne reçoit pas de trafic",
        "Le Pod a été lancé sur 1 node sur 2",
        "Une réplique sur deux du Deployment est prête",
        "Le Pod a utilisé la moitié de ses ressources"],
    x: ["Juste : READY = conteneurs prêts / conteneurs du Pod. Un Pod n'est Ready que si **tous** ses conteneurs le sont.",
        "Faux : un Pod tourne toujours sur un seul node.",
        "Faux : c'est la colonne READY de `kubectl get deploy` qui compte les réplicas.",
        "Faux : READY ne mesure pas les ressources."],
    e: "Dans `get pods`, READY compte les conteneurs ; dans `get deploy`, il compte les Pods.", p: "07-pod" },
  { t: "sortie", cl: "sh",
    q: "Comment corriger ce manifeste ?",
    c: `$ kubectl apply -f cuisine.yaml
error: resource mapping not found for name: "cuisine" namespace: "" from "cuisine.yaml":
no matches for kind "Deployment" in version "v1"
ensure CRDs are installed first`,
    o: ["Mettre `apiVersion: apps/v1` : les Deployments font partie du groupe d'API `apps`",
        "Installer la CRD des Deployments",
        "Ajouter `namespace: cloudpizza`",
        "Mettre `kind: deployment` en minuscules"],
    x: ["Juste : `v1` est le groupe « core » (Pod, Service, ConfigMap…). Deployment, StatefulSet et DaemonSet sont dans `apps/v1`.",
        "Faux : Deployment est une ressource native, pas une CRD. Le message suggère une CRD car c'est la cause la plus fréquente pour un `kind` inconnu.",
        "Faux : le namespace n'a rien à voir avec le type de ressource.",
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
    o: ["Le node du control plane a une taint `NoSchedule` que le DaemonSet ne tolère pas",
        "Un DaemonSet est limité à 3 Pods",
        "Le Pod du 4e node a planté",
        "Le scheduler a manqué de temps"],
    x: ["Juste : DESIRED vaut 3 : le contrôleur exclut lui-même cp1, à cause de sa taint `node-role.kubernetes.io/control-plane:NoSchedule`. Il faut une toleration pour y aller.",
        "Faux : un DaemonSet vise un Pod par node éligible, sans limite.",
        "Faux : DESIRED vaut 3 : aucun 4e Pod n'est même prévu.",
        "Faux : ce n'est pas une question de temps (âge : 30 jours)."],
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
    o: ["Celui du namespace `franchise-lyon`, sur le cluster `cluster-lyon` (contexte courant marqué *)",
        "Celui de la prod, car c'est le premier contexte de la liste",
        "Celui de tous les clusters du fichier kubeconfig",
        "Aucun : il faut toujours préciser `--context`"],
    x: ["Juste : sans `--context` ni `-n`, kubectl utilise le contexte courant et son namespace par défaut.",
        "Faux : l'ordre de la liste ne compte pas, seul l'astérisque compte.",
        "Faux : une commande ne vise qu'un cluster.",
        "Faux : c'est facultatif… et c'est bien le danger."],
    e: "Avant une commande destructrice : `kubectl config current-context`. Beaucoup d'équipes affichent le contexte dans leur invite de shell.", p: "02-kubeconfig-contextes" },
  { t: "sortie", cl: "sh",
    q: "Malik est sûr que les Pods existent. Pourquoi cette réponse ?",
    c: `$ kubectl get pods
No resources found in default namespace.`,
    o: ["Les Pods sont dans un autre namespace (ici `cloudpizza`) : il faut `-n cloudpizza` ou `-A`",
        "Les Pods ont été supprimés",
        "Malik n'a pas le droit de lister les Pods",
        "Le cluster est en panne"],
    x: ["Juste : kubectl cherche dans le namespace du contexte, ici `default`.",
        "Faux : rien ne l'indique ; la réponse précise bien « in default namespace ».",
        "Faux : sans droit, on aurait une erreur `Forbidden`.",
        "Faux : un cluster en panne ne répondrait pas du tout."],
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
    o: ["Aucun : un Pod doit porter **tous** les labels du selector, et `tier: web` manque",
        "3 : un label commun suffit",
        "3, car le Service ignore les labels qu'il ne trouve pas",
        "1 seul, choisi au hasard"],
    x: ["Juste : les conditions d'un selector s'additionnent (ET logique). Le Service n'aura aucun endpoint.",
        "Faux : ce serait un OU logique, ce que les selectors ne font pas.",
        "Faux : chaque label du selector doit être présent avec la même valeur.",
        "Faux : un selector sélectionne tous les objets qui correspondent, ou aucun."],
    e: "Un selector est une liste de conditions toutes obligatoires. Les Pods peuvent avoir d'autres labels en plus.", p: "04-labels-selectors-annotations" },
  { t: "sortie", cl: "sh",
    q: "Que signifie cet avertissement ?",
    c: `$ kubectl version
Client Version: v1.34.1
Server Version: v1.31.4
WARNING: version difference between client (1.34) and server (1.31) exceeds the supported minor version skew of +/-1`,
    o: ["kubectl n'est supporté qu'à une version mineure près de l'API server : ici, il a 3 versions d'avance",
        "Le cluster va être mis à jour automatiquement en 1.34",
        "Le client est trop vieux",
        "Les deux versions ne peuvent pas communiquer du tout"],
    x: ["Juste : kubectl peut avoir une version mineure de plus ou de moins que l'API server. Au-delà, ça marche souvent, mais rien n'est garanti.",
        "Faux : kubectl ne met jamais à jour le cluster.",
        "Faux : c'est le client qui est plus récent (1.34 contre 1.31).",
        "Faux : c'est un avertissement : la commande a bien répondu."],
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
    o: ["Les 2 workers n'ont plus assez de CPU libre (au sens des requests), et le 3e node est le control plane, protégé par une taint",
        "Le Pod a planté au démarrage",
        "Les 2 workers sont à 100 % d'utilisation CPU réelle",
        "L'image est trop grosse"],
    x: ["Juste : le scheduler compare les **requests** du Pod à ce qui reste de réservable sur chaque node.",
        "Faux : un Pod Pending n'a jamais démarré.",
        "Faux : « Insufficient cpu » parle des requests réservées, pas de la consommation réelle. Un node peut être plein en requests et presque inactif.",
        "Faux : la taille de l'image ne joue pas dans le placement."],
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
    o: ["Il reste Pending : la règle est obligatoire (`required…`) et aucun node n'est en zone `eu-west-3c`",
        "Il est placé dans la zone la plus proche",
        "Il est placé n'importe où, la règle n'étant qu'une préférence",
        "Il est refusé par l'API server"],
    x: ["Juste : une affinité `required` est une condition stricte, comme un nodeSelector.",
        "Faux : Kubernetes ne connaît pas de notion de « zone la plus proche ».",
        "Faux : ce serait le cas de `preferredDuringScheduling…`.",
        "Faux : le manifeste est valide ; c'est le placement qui est impossible."],
    e: "`required` = obligatoire, `preferred` = si possible. `IgnoredDuringExecution` = un Pod déjà placé n'est pas déplacé si les labels changent.", p: "03-nodeselector-affinity" },
  { t: "yaml",
    q: "Les nodes GPU portent la taint `dedie=gpu:NoSchedule`. Où ce Pod peut-il être placé ?",
    c: `tolerations:
- key: dedie
  operator: Equal
  value: gpu
  effect: NoSchedule`,
    o: ["Sur les nodes GPU **et** sur les nodes ordinaires : une toleration autorise, elle n'attire pas",
        "Uniquement sur les nodes GPU",
        "Nulle part tant qu'un nodeSelector n'est pas ajouté",
        "Uniquement sur les nodes sans taint"],
    x: ["Juste : pour réserver les nodes GPU à ce Pod **et** l'y envoyer, il faut une toleration plus un nodeSelector ou une affinity.",
        "Faux : la toleration n'oblige pas à aller sur ces nodes.",
        "Faux : la toleration suffit pour être placé ; il n'y a juste aucune garantie d'aller sur un node GPU.",
        "Faux : la toleration ouvre justement l'accès aux nodes qui ont cette taint."],
    e: "Taint = le node repousse. Toleration = le Pod accepte. Affinity/nodeSelector = le Pod préfère ou exige.", p: "04-taints-tolerations" },
  { t: "yaml",
    q: "Que se passe-t-il à l'application de ce manifeste ?",
    c: `resources:
  requests:
    cpu: 500m
  limits:
    cpu: 250m`,
    o: ["Il est refusé : la limit ne peut pas être inférieure à la request",
        "Le Pod reçoit 500m réservés, mais il est limité à 250m",
        "Kubernetes inverse les deux valeurs",
        "Le Pod est placé, puis tué au démarrage"],
    x: ["Juste : la validation exige request ≤ limit pour chaque ressource.",
        "Faux : ce serait incohérent, et la validation l'empêche.",
        "Faux : Kubernetes ne corrige pas les manifestes.",
        "Faux : le refus a lieu avant même la création du Pod."],
    e: "Request = réservé pour le placement. Limit = plafond. Toujours request ≤ limit.", p: "02-requests-limits" },
  { t: "yaml",
    q: "Quelle est la classe de QoS de ce Pod (un seul conteneur) ?",
    c: `resources:
  requests: { cpu: 500m, memory: 512Mi }
  limits:   { cpu: 500m, memory: 512Mi }`,
    o: ["Guaranteed : requests = limits pour le CPU et la mémoire",
        "Burstable", "BestEffort", "Critical"],
    x: ["Juste : c'est la classe la mieux protégée : ces Pods sont expulsés en dernier quand le node manque de mémoire.",
        "Faux : Burstable = des requests sont définies, mais pas égales aux limits partout.",
        "Faux : BestEffort = aucune request ni limit.",
        "Faux : cette classe de QoS n'existe pas (il existe des PriorityClass, c'est autre chose)."],
    e: "QoS : Guaranteed (requests = limits), Burstable (au moins une request), BestEffort (rien).", p: "02-requests-limits" },
  { t: "sortie", cl: "sh",
    q: "Que montre cette sortie ?",
    c: `$ kubectl get hpa commandes
NAME        REFERENCE              TARGETS         MINPODS   MAXPODS   REPLICAS
commandes   Deployment/commandes   cpu: 140%/70%   3         4         4`,
    o: ["Le HPA est au maximum (4) et la charge reste au double de la cible : il faudrait relever `maxReplicas`",
        "Le HPA est en panne car l'utilisation dépasse 100 %",
        "Le HPA va bientôt descendre à 3 Pods",
        "Les Pods utilisent 140 % de leur limit CPU"],
    x: ["Juste : le HPA voudrait 8 Pods (4 × 140/70), mais `maxReplicas` l'arrête à 4.",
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
    o: ["`targetPort` doit être le port où le conteneur écoute vraiment : 3000",
        "`port` doit valoir 3000",
        "Le selector est faux",
        "Il manque `type: LoadBalancer`"],
    x: ["Juste : `port` = le port du Service (ce que les clients appellent), `targetPort` = le port du conteneur. Le trafic arrive sur 8080, où rien n'écoute.",
        "Faux : `port` peut garder la valeur 80 ; c'est la destination qui est fausse.",
        "Faux : avec un selector faux, il n'y aurait aucun endpoint et la connexion échouerait autrement (pas de « refused » venant d'un Pod).",
        "Faux : un ClusterIP suffit pour un appel interne au cluster."],
    e: "« connection refused » = on a bien joint une machine, mais rien n'écoute sur ce port.", p: "02-services" },
  { t: "sortie", cl: "sh",
    q: "Un Pod du namespace `recette` doit appeler le Service `commandes` du namespace `cloudpizza`. Quel nom utiliser ?",
    c: `$ kubectl run -it test --rm --image=busybox:1.36 -n recette -- nslookup commandes
** server can't find commandes.recette.svc.cluster.local: NXDOMAIN
$ kubectl run -it test --rm --image=busybox:1.36 -n recette -- nslookup commandes.cloudpizza
Name:    commandes.cloudpizza.svc.cluster.local
Address: 10.96.44.12`,
    o: ["`commandes.cloudpizza` (ou le nom complet `commandes.cloudpizza.svc.cluster.local`)",
        "`commandes` suffit, le DNS cherche dans tous les namespaces",
        "L'IP `10.96.44.12`, plus fiable que le nom",
        "`cloudpizza.commandes`"],
    x: ["Juste : `<service>.<namespace>` est complété par le domaine de recherche `svc.cluster.local`.",
        "Faux : le nom court est cherché dans le namespace du Pod (`recette`) : NXDOMAIN.",
        "Faux : l'IP change si le Service est recréé ; on utilise toujours le nom.",
        "Faux : l'ordre est service, puis namespace."],
    e: "Nom DNS complet d'un Service : `<service>.<namespace>.svc.cluster.local`.", p: "03-dns" },
  { t: "sortie", cl: "sh",
    q: "Que signifie `80:31234/TCP` ?",
    c: `$ kubectl get svc front-test
NAME         TYPE       CLUSTER-IP     EXTERNAL-IP   PORT(S)        AGE
front-test   NodePort   10.96.80.21    <none>        80:31234/TCP   2m`,
    o: ["Le Service écoute sur le port 80 de son ClusterIP, et sur le port 31234 de **chaque** node",
        "Le trafic va du port 80 du Pod au port 31234 du conteneur",
        "Seul le node qui héberge le Pod écoute sur 31234",
        "Le port 31234 est ouvert sur Internet par le fournisseur cloud"],
    x: ["Juste : un NodePort ouvre le même port (30000-32767 par défaut) sur tous les nodes, qui renvoient vers les Pods.",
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
    o: ["Un déploiement canary : 90 % des requêtes `/api` vont à la version stable, 10 % à la v2",
        "Un blue/green : tout le trafic va à `commandes`, `commandes-v2` attend",
        "Une répartition par client : les 10 premiers clients vont en v2",
        "Une erreur : deux backends ne peuvent pas avoir le même port"],
    x: ["Juste : la Gateway API sait répartir le trafic par poids, nativement.",
        "Faux : en blue/green, on bascule 100 % d'un coup.",
        "Faux : les poids sont des proportions de requêtes, pas des clients identifiés.",
        "Faux : ce sont deux Services différents, chacun avec son port 80."],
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
    o: ["C'est un Service headless (`ClusterIP: None`) : le DNS renvoie directement les IP des Pods",
        "Le Service a trois ClusterIP",
        "Le DNS est mal configuré",
        "Ce sont les IP des trois nodes"],
    x: ["Juste : sans IP virtuelle, pas de répartition par kube-proxy : le client choisit lui-même. Avec un StatefulSet, chaque Pod a en plus son nom (`postgres-0.postgres`).",
        "Faux : CLUSTER-IP vaut None.",
        "Faux : c'est le comportement attendu d'un Service headless.",
        "Faux : 10.244.x.x est la plage des Pods, pas celle des nodes."],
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
    o: ["La StorageClass `rapid` n'existe pas (faute de frappe : la classe s'appelle `rapide`)",
        "Le disque est plein",
        "Il faut attendre qu'un Pod utilise le PVC",
        "Le pilote CSI est en panne"],
    x: ["Juste : le message est explicite. Aucun provisionneur ne peut créer le volume.",
        "Faux : le volume n'a même pas été créé.",
        "Faux : avec `WaitForFirstConsumer`, le message serait « waiting for first consumer », et la classe existerait.",
        "Faux : on n'a même pas atteint le pilote : la classe est introuvable."],
    e: "Un PVC Pending : lire ses événements. Classe introuvable, attente du premier Pod, ou échec du pilote CSI.", p: "03-storageclass-et-csi" },
  { t: "sortie", cl: "sh",
    q: "Le Deployment `rapports-web` (3 réplicas) partage un PVC `ReadWriteOnce`. Un seul Pod démarre. Pourquoi ?",
    c: `$ kubectl describe pod rapports-web-6d8f…-k2x9p | tail -3
  Warning  FailedAttachVolume  attachdetach-controller  Multi-Attach error for volume "pvc-91c2…"
           Volume is already used by pod(s) rapports-web-6d8f…-a1b2c`,
    o: ["`ReadWriteOnce` = le volume ne peut être attaché qu'à un seul node à la fois ; les Pods placés sur d'autres nodes ne peuvent pas l'attacher",
        "Le volume est plein",
        "Les Pods n'ont pas le droit d'écrire",
        "Un PVC ne peut jamais être partagé"],
    x: ["Juste : pour partager entre nodes, il faut un volume `ReadWriteMany` (stockage réseau de type fichiers), ou donner un PVC à chaque Pod (StatefulSet).",
        "Faux : le message parle d'attachement, pas de place.",
        "Faux : ce n'est pas une question de droits mais d'attachement.",
        "Faux : un PVC `ReadWriteMany` se partage, et même un RWO peut servir à plusieurs Pods sur le **même** node."],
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
    o: ["Le volume et ses données sont conservés (`Retain`), mais il n'est plus lié à aucun PVC et n'est pas réutilisé automatiquement",
        "Le disque a été effacé et attend un nouveau PVC",
        "Le volume est en cours de suppression",
        "Le volume est disponible pour n'importe quel nouveau PVC"],
    x: ["Juste : `Released` + `Retain` : un admin doit décider (récupérer les données, puis supprimer ou réutiliser le volume à la main).",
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
    o: ["Les droits de lecture du ClusterRole `view`, mais **seulement** dans le namespace `cloudpizza`",
        "La lecture sur tout le cluster, car `view` est un ClusterRole",
        "Aucun droit : un RoleBinding ne peut pas référencer un ClusterRole",
        "Tous les droits dans `cloudpizza`"],
    x: ["Juste : c'est le **binding** qui fixe la portée. Un RoleBinding limite les droits du ClusterRole à son namespace.",
        "Faux : il faudrait un ClusterRoleBinding pour tout le cluster.",
        "Faux : c'est autorisé, et très pratique pour réutiliser des rôles communs.",
        "Faux : `view` ne donne que la lecture (et pas les Secrets)."],
    e: "ClusterRole = un ensemble de droits réutilisable. RoleBinding = dans un namespace ; ClusterRoleBinding = partout.", p: "03-rbac-serviceaccount" },
  { t: "sortie", cl: "sh",
    q: "Que t'apprend cette commande ?",
    c: `$ kubectl auth can-i create deployments --as=malik -n cloudpizza
no
$ kubectl auth can-i list pods --as=malik -n cloudpizza
yes`,
    o: ["Malik peut lister les Pods de `cloudpizza`, mais pas y créer de Deployment",
        "Malik n'existe pas dans le cluster",
        "Les commandes ont été exécutées par Malik lui-même",
        "Malik peut tout faire sauf créer des Pods"],
    x: ["Juste : `--as` permet à un admin de tester les droits d'un autre utilisateur, sans son mot de passe.",
        "Faux : Kubernetes ne stocke pas les utilisateurs ; il évalue les règles RBAC pour ce nom.",
        "Faux : `--as` fait l'usurpation par l'admin, qui doit avoir le droit `impersonate`.",
        "Faux : on ne sait rien des autres actions ; c'est l'inverse pour les deux testées."],
    e: "`kubectl auth can-i` = vérifier un droit ; `--list` = tous les droits dans le namespace.", p: "03-rbac-serviceaccount" },
  { t: "sortie", cl: "sh",
    q: "Quel composant a refusé ce Pod ?",
    c: `$ kubectl apply -f debug.yaml
Error from server (Forbidden): error when creating "debug.yaml": pods "debug" is forbidden:
violates PodSecurity "restricted:latest": privileged (container "debug" must not set
securityContext.privileged=true)`,
    o: ["Le contrôleur d'admission Pod Security, intégré à l'API server",
        "Le kubelet du node", "RBAC", "Le scheduler"],
    x: ["Juste : l'admission a lieu après l'authentification et l'autorisation, avant l'écriture dans etcd. Le namespace applique le profil `restricted`.",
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
    o: ["Seulement les Pods `app: commandes` du **même** namespace, sur le port 5432",
        "Les Pods `app: commandes` de tous les namespaces",
        "Tous les Pods du namespace, sur le port 5432",
        "Personne : `default-deny` l'emporte toujours"],
    x: ["Juste : un `podSelector` seul dans `from` ne vise que le namespace de la politique.",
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
    o: ["Le Pod référence un Secret qui n'existe pas dans le namespace : le conteneur ne peut pas être créé",
        "L'application plante au démarrage", "L'image est introuvable", "Le node manque de mémoire"],
    x: ["Juste : `CreateContainerConfigError` = la configuration du conteneur (Secret, ConfigMap, clé) est introuvable.",
        "Faux : l'application n'a même pas démarré (ce serait CrashLoopBackOff).",
        "Faux : ce serait `ErrImagePull` / `ImagePullBackOff`.",
        "Faux : le Pod a été placé ; c'est sa configuration qui manque."],
    e: "Le Secret doit exister dans le **même** namespace que le Pod.", p: "02-lire-les-etats-des-pods" },
  { t: "sortie", cl: "sh",
    q: "Que signifie le statut `Init:0/1` ?",
    c: `$ kubectl get pod commandes-5c8d…
NAME              READY   STATUS     RESTARTS   AGE
commandes-5c8d…   0/1     Init:0/1   0          6m`,
    o: ["Le Pod a un init container (par exemple « attendre postgres ») qui ne s'est pas encore terminé ; le conteneur principal attend",
        "Le Pod est en cours de téléchargement de son image", "Le Pod attend d'être placé",
        "Le conteneur principal a redémarré 0 fois sur 1"],
    x: ["Juste : les init containers s'exécutent un par un, jusqu'au bout, avant les conteneurs principaux. `kubectl logs <pod> -c <init>` dit ce qu'il attend.",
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
    o: ["`kubectl logs cuisine-6c… --previous` : l'application s'est arrêtée seule en erreur, ses derniers logs expliquent pourquoi",
        "Augmenter la limite mémoire",
        "`kubectl get nodes`",
        "Supprimer le Deployment"],
    x: ["Juste : code 1 en une seconde = l'application a planté elle-même (configuration, dépendance…). `--previous` montre les logs du conteneur qui vient de mourir.",
        "Faux : un manque de mémoire donnerait `OOMKilled` et le code 137.",
        "Faux : le conteneur a bien démarré sur son node.",
        "Faux : on ne détruit pas avant de comprendre."],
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
    o: ["Le kubelet va expulser des Pods pour libérer de la place, et le node refuse les nouveaux Pods (taint `disk-pressure`)",
        "Le node va redémarrer", "Rien : le node est Ready", "Les Pods vont passer en lecture seule"],
    x: ["Juste : sous pression, le kubelet nettoie d'abord images et conteneurs arrêtés, puis expulse des Pods (BestEffort en premier).",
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
    o: ["Les manifestes de la base, placés dans le namespace `cloudpizza`, avec l'image du front passée en `3.2`",
        "Seulement le Deployment du front",
        "Une erreur : il manque un gabarit Helm",
        "Les manifestes de la base sans modification"],
    x: ["Juste : Kustomize part de la base et applique les modifications déclarées, sans gabarit.",
        "Faux : `resources` inclut toute la base.",
        "Faux : Kustomize n'utilise pas de gabarits, c'est sa différence avec Helm.",
        "Faux : `namespace` et `images` modifient la sortie."],
    e: "Kustomize : une base + des surcouches (overlays) par environnement. Intégré à kubectl (`kubectl apply -k`).", p: "03-helm-et-kustomize" },
  { t: "sortie", cl: "sh",
    q: "Que signifie cet état ?",
    c: `$ argocd app get cloudpizza-prod
Sync Status:    OutOfSync from main (7f2c1a9)
Health Status:  Healthy`,
    o: ["Le cluster ne correspond pas à Git (nouveau commit non appliqué, ou modification manuelle), mais les applications fonctionnent",
        "L'application est en panne",
        "Git est en avance et le cluster va être effacé",
        "Argo CD a perdu l'accès au dépôt"],
    x: ["Juste : Sync = l'écart avec Git ; Health = l'état de santé des ressources. Ce sont deux choses différentes.",
        "Faux : Healthy = les ressources sont saines.",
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
    o: ["Tous les anciens Pods sont arrêtés avant la création des nouveaux : il y a une coupure",
        "Les Pods sont remplacés un par un, sans coupure",
        "Les nouveaux Pods reçoivent 10 % du trafic",
        "Les anciens Pods sont recréés à l'identique"],
    x: ["Juste : utile quand deux versions ne peuvent pas tourner en même temps (schéma de base incompatible, volume RWO…).",
        "Faux : c'est `RollingUpdate`, la stratégie par défaut.",
        "Faux : c'est un canary, qui demande un outil ou la Gateway API.",
        "Faux : ce sont bien les nouveaux Pods, avec le nouveau template."],
    e: "Deux stratégies natives : RollingUpdate (par défaut) et Recreate. Canary et blue/green demandent des outils en plus.", p: "04-strategies-de-deploiement" }
]});

/* ---------- 3.2 Debugging ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcna-3.2", qs: [
  { t: "sortie", cl: "sh",
    q: "Comment examiner ce conteneur de l'intérieur ?",
    c: `$ kubectl exec -it paiement-8f4c… -- sh
error: Internal error occurred: error executing command in container: failed to exec in container:
exec: "sh": executable file not found in $PATH`,
    o: ["Avec un conteneur éphémère : `kubectl debug -it paiement-8f4c… --image=busybox:1.36 --target=paiement`",
        "En reconstruisant l'image avec un shell, en urgence, en production",
        "Avec `kubectl exec -- bash`",
        "C'est impossible sans accès SSH au node"],
    x: ["Juste : l'image est distroless (sans shell). Le conteneur éphémère apporte ses outils et partage l'espace des processus du conteneur visé (`--target`).",
        "Faux : on perdrait l'avantage de sécurité de l'image distroless, et le bug ne serait peut-être plus là.",
        "Faux : s'il n'y a pas de `sh`, il n'y a sûrement pas de `bash`.",
        "Faux : `kubectl debug` passe par l'API."],
    e: "`kubectl debug` : conteneur éphémère dans un Pod, copie d'un Pod, ou Pod de débogage sur un node.", p: "02-kubectl-debug-conteneurs-ephemeres" },
  { t: "sortie", cl: "sh",
    q: "Qui peut joindre l'API à travers cette commande ?",
    c: `$ kubectl port-forward svc/commandes 8080:80
Forwarding from 127.0.0.1:8080 -> 8080
Forwarding from [::1]:8080 -> 8080`,
    o: ["Seulement la machine de Malik : le tunnel écoute sur 127.0.0.1, en passant par l'API server",
        "Tout le monde sur Internet", "Tous les Pods du cluster", "Tous les nodes du cluster"],
    x: ["Juste : port-forward ouvre un tunnel du poste local vers un Pod (choisi derrière le Service), via l'API server. Il dure tant que la commande tourne.",
        "Faux : rien n'est exposé publiquement.",
        "Faux : les Pods peuvent déjà joindre le Service directement.",
        "Faux : le port est ouvert sur le poste local seulement."],
    e: "Pratique pour isoler une couche (tester l'API sans l'Ingress ni le front).", p: "01-exec-logs-port-forward" },
  { t: "sortie", cl: "sh",
    q: "Malik cherche une erreur qui a pu se produire dans n'importe lequel des 3 Pods. Que montre cette commande, et que faire ?",
    c: `$ kubectl logs deploy/commandes --since=1h | grep ERROR
Found 3 pods, using pod/commandes-5c8d7b9f6-4dmx2
(aucune ligne)`,
    o: ["Les logs d'un seul des 3 Pods : utiliser plutôt `kubectl logs -l app=commandes --prefix --since=1h`",
        "Les logs des 3 Pods : il n'y a donc aucune erreur",
        "Les logs du Deployment lui-même, qui n'en produit pas",
        "Rien : `--since` ne fonctionne pas avec un Deployment"],
    x: ["Juste : avec `deploy/…`, kubectl choisit un seul Pod. Le selector `-l` lit tous les Pods correspondants, et `--prefix` indique de quel Pod vient chaque ligne.",
        "Faux : le message « using pod/… » montre qu'un seul Pod a été lu.",
        "Faux : un Deployment n'a pas de logs ; seuls les conteneurs en produisent.",
        "Faux : `--since` fonctionne, il s'applique au Pod choisi."],
    e: "Pour de vrais besoins à plusieurs Pods, on centralise les logs (Fluent Bit vers Loki ou Elasticsearch, par exemple).", p: "01-exec-logs-port-forward" }
]});

/* ---------- 4.1 Observability ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcna-4.1", qs: [
  { t: "yaml", cl: "txt",
    q: "Que calcule cette requête PromQL ?",
    c: `sum(rate(http_requests_total{service="commandes", code=~"5.."}[5m]))`,
    o: ["Le nombre moyen d'erreurs serveur (codes 5xx) par seconde sur `commandes`, calculé sur les 5 dernières minutes",
        "Le nombre total d'erreurs depuis le démarrage", "Le pourcentage d'erreurs", "Le temps de réponse moyen sur 5 minutes"],
    x: ["Juste : `rate` transforme un compteur (qui ne fait qu'augmenter) en vitesse par seconde, et `sum` additionne toutes les séries (tous les Pods).",
        "Faux : ce serait la valeur brute du compteur.",
        "Faux : il faudrait diviser par le total des requêtes.",
        "Faux : il faudrait une métrique de durée (histogramme)."],
    e: "Un counter s'interroge presque toujours avec `rate()` ou `increase()`.", p: "02-prometheus-grafana" },
  { t: "sortie", cl: "txt",
    q: "Cette trace d'une commande lente indique quel coupable ?",
    c: `Trace 4bf92f35…  POST /api/commandes  (830 ms)
├─ front          830 ms
│  └─ commandes   805 ms
│     ├─ redis      2 ms
│     ├─ postgres  760 ms   SELECT * FROM commandes WHERE client_id = $1
│     └─ cuisine    18 ms`,
    o: ["La requête SQL vers postgres : elle prend 760 ms sur 830", "Le front", "Le réseau entre front et commandes", "Redis"],
    x: ["Juste : chaque span montre le temps d'une étape. Presque tout le temps est passé dans l'appel à postgres.",
        "Faux : le front attend juste commandes (830 ms au total, dont 805 dans commandes).",
        "Faux : 830 − 805 = 25 ms seulement entre les deux.",
        "Faux : 2 ms."],
    e: "Le tracing distribué montre où le temps est perdu à travers plusieurs services.", p: "03-opentelemetry" },
  { t: "sortie", cl: "txt",
    q: "Le SLO de `commandes` est 99,9 % de disponibilité par mois de 30 jours. Que dit ce tableau de bord ?",
    c: `SLO disponibilité commandes      cible 99,9 % / 30 jours
Disponibilité mesurée            99,93 %
Budget d'erreur total            43 min
Budget d'erreur consommé         30 min  (70 %)`,
    o: ["Il reste environ 13 minutes d'indisponibilité acceptables ce mois-ci : prudence avec les mises en production risquées",
        "Le SLO est raté", "Le service a été indisponible 99,93 % du temps", "Il faut viser 100 %"],
    x: ["Juste : 0,1 % de 30 jours ≈ 43 minutes de budget. Il en reste 13.",
        "Faux : 99,93 % est au-dessus de la cible de 99,9 %.",
        "Faux : c'est la disponibilité, pas l'indisponibilité.",
        "Faux : 100 % est impossible et figerait les évolutions ; le budget d'erreur sert justement à prendre des risques mesurés."],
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
    o: ["Des processus sans état : les sessions sont stockées dans chaque Pod, alors que les requêtes d'un client arrivent sur des Pods différents",
        "La configuration dans l'environnement", "Les logs comme flux", "La parité entre environnements"],
    x: ["Juste : 12-factor, facteur VI : l'état partagé va dans un service externe (redis, base), pour que n'importe quel Pod puisse servir n'importe quelle requête.",
        "Faux : la configuration est bien passée par une variable d'environnement.",
        "Faux : rien ne concerne les logs ici.",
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
    o: ["Elle déploie le générateur de factures en mode serverless : 0 Pod quand il n'y a aucune requête, et des Pods créés à la demande",
        "Elle crée un Service Kubernetes classique de type ClusterIP",
        "Elle lance le générateur une fois par jour",
        "Elle désactive le générateur"],
    x: ["Juste : Knative Serving gère le routage et l'autoscaling, jusqu'à zéro. Contrepartie : un démarrage à froid à la première requête.",
        "Faux : c'est une ressource Knative (`serving.knative.dev`), qui crée bien plus qu'un Service.",
        "Faux : ce serait un CronJob.",
        "Faux : `min-scale: 0` autorise l'arrêt complet quand il n'y a pas de trafic, pas plus."],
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
    o: ["Corriger `DB_HOST` dans la configuration de prod (dans Git), puis redémarrer les Pods, car les variables d'environnement ne sont lues qu'au démarrage",
        "Lancer `kubectl exec … -- export DB_HOST=postgres` dans chaque Pod",
        "Redémarrer CoreDNS, qui résout mal le nom",
        "Ajouter une NetworkPolicy qui bloque le namespace `recette`"],
    x: ["Juste : la configuration de prod pointe vers la base de recette. On corrige la source, puis `kubectl rollout restart` (ou le déploiement GitOps) recrée les Pods avec la bonne valeur.",
        "Faux : un `export` dans un shell à part ne change pas l'environnement du processus déjà lancé, et disparaîtrait de toute façon au redémarrage.",
        "Faux : le DNS fonctionne très bien : il résout le nom qu'on lui donne, et c'est ce nom qui est faux.",
        "Faux : cela couperait l'accès sans corriger la configuration, et l'application tomberait en erreur."],
    e: "`exec … -- env` montre la configuration réellement vue. Une variable d'environnement corrigée ne s'applique qu'aux nouveaux Pods.", p: "03-enquetes-applicatives" },
  { t: "sortie", cl: "sh",
    q: "Que faire avant de pouvoir utiliser ce tunnel ?",
    c: `$ kubectl port-forward pod/commandes-7c9d4-qz8wn 8080:8080
error: unable to forward port because pod is not running. Current status=Pending`,
    o: ["Comprendre pourquoi le Pod est Pending (`kubectl describe pod`, events de scheduling) : port-forward exige un Pod qui tourne",
        "Choisir un autre port local, 8080 est déjà pris",
        "Relancer la commande avec `sudo`",
        "Créer un Service NodePort à la place"],
    x: ["Juste : le tunnel aboutit dans le Pod. Tant qu'il n'est pas placé et démarré, il n'y a rien à joindre. C'est un problème de troubleshooting d'abord.",
        "Faux : un port local occupé donnerait `address already in use`.",
        "Faux : il ne s'agit pas de droits sur le poste local.",
        "Faux : un Service n'enverrait aucun trafic à un Pod qui ne tourne pas."],
    e: "Debugging applicatif seulement quand le Pod tourne. Un Pod Pending relève du troubleshooting (scheduling, ressources, PVC…).", p: "01-exec-logs-port-forward" },
  { t: "sortie", cl: "sh",
    q: "Malik a fini son enquête et quitté le shell du conteneur de debug. Comment retirer ce conteneur du Pod ?",
    c: `$ kubectl get pod paiement-8f4c9-k2x7d -o jsonpath='{.spec.ephemeralContainers[*].name}'
debugger-x7k2p`,
    o: ["On ne peut pas : il reste déclaré dans le Pod (arrêté, jamais redémarré) jusqu'à ce que le Pod soit remplacé",
        "`kubectl debug paiement-8f4c9-k2x7d --remove debugger-x7k2p`",
        "`kubectl edit pod` et supprimer la ligne du conteneur",
        "`kubectl delete container debugger-x7k2p`"],
    x: ["Juste : un conteneur éphémère ne peut pas être retiré. Son processus s'est arrêté avec le shell, et il disparaîtra avec le Pod (lors du prochain déploiement, par exemple).",
        "Faux : cette option n'existe pas.",
        "Faux : la liste des conteneurs éphémères ne se modifie pas après coup.",
        "Faux : `container` n'est pas un type d'objet Kubernetes."],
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
    o: ["Il signale l'application `OutOfSync`, mais ne remet pas 3 réplicas tout seul, car `selfHeal` n'est pas activé",
        "Il remet immédiatement 3 réplicas",
        "Il modifie Git pour y inscrire 6 réplicas",
        "Il supprime le Deployment, à cause de `prune: true`"],
    x: ["Juste : la synchronisation automatique se déclenche sur un changement dans Git. Sans `selfHeal: true`, une modification faite dans le cluster est seulement détectée.",
        "Faux : il faudrait `selfHeal: true` pour corriger automatiquement la dérive.",
        "Faux : l'agent GitOps lit Git, il n'y écrit jamais.",
        "Faux : `prune` supprime les objets retirés de Git. Le Deployment est toujours dans Git."],
    e: "`automated` = appliquer les changements de Git. `selfHeal` = annuler aussi les changements faits à la main. `prune` = supprimer ce qui a disparu de Git.", p: "02-gitops" },
  { t: "sortie", cl: "sh",
    q: "Le chart déclare `replicas: 2` dans `values.yaml`, et `values-prod.yaml` contient `replicas: 5`. Combien de réplicas aura la release ?",
    c: `$ helm install commandes ./chart-commandes -f values-prod.yaml --set replicas=3`,
    o: ["3 : `--set` l'emporte sur `-f`, qui l'emporte sur le `values.yaml` du chart",
        "5 : le fichier de prod l'emporte sur tout",
        "2 : les valeurs du chart ne peuvent pas être surchargées",
        "Helm refuse : deux valeurs différentes pour le même champ"],
    x: ["Juste : ordre de priorité croissant : `values.yaml` du chart, puis les fichiers `-f` (dans l'ordre), puis `--set`.",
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
    o: ["Inchangée : l'image n'a pas été publiée, donc rien ne peut la déployer. La production garde la version précédente",
        "La nouvelle version est déployée, avec un avertissement",
        "La production est arrêtée jusqu'à la correction de la faille",
        "L'image est publiée, mais marquée « vulnérable » dans le registre"],
    x: ["Juste : `--exit-code 1` fait échouer l'étape, la chaîne s'arrête et la publication est ignorée. Il faut mettre à jour openssl (3.0.14) et relancer.",
        "Faux : le pipeline s'est arrêté avant la publication.",
        "Faux : un échec de CI n'a aucun effet sur ce qui tourne déjà.",
        "Faux : l'étape « Publier » n'a pas été exécutée."],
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
    o: ["Rien n'est envoyé : la condition doit rester vraie pendant 10 minutes d'affilée avant que l'alerte se déclenche",
        "Une alerte est envoyée dès que le taux dépasse 5 %",
        "Une alerte est envoyée 10 minutes après le pic, même s'il est terminé",
        "Prometheus redémarre `commandes`"],
    x: ["Juste : pendant les 4 minutes, l'alerte est en attente (`pending`), puis elle redevient inactive. Le `for` évite les alertes sur des pics passagers.",
        "Faux : sans `for`, ce serait le cas. Ici, il faut 10 minutes continues.",
        "Faux : si la condition redevient fausse, le compteur repart de zéro.",
        "Faux : Prometheus mesure et alerte, il n'agit pas sur les applications."],
    e: "`expr` = la condition, `for` = la durée pendant laquelle elle doit rester vraie. Alertmanager envoie ensuite la notification.", p: "02-prometheus-grafana" },
  { t: "sortie", cl: "txt",
    q: "À quoi sert le champ `trace_id` de cette ligne de log ?",
    c: `{"ts":"2026-12-02T12:41:07Z","level":"error","service":"paiement",
 "msg":"autorisation refusée","commande":"C-4812","trace_id":"4bf92f3577b34da6"}`,
    o: ["À retrouver la trace complète de cette requête (par exemple dans Jaeger), avec tous les services traversés et leurs durées",
        "À identifier le Pod qui a écrit le log",
        "À chiffrer la ligne de log",
        "À compter le nombre d'erreurs dans Prometheus"],
    x: ["Juste : le `trace_id` relie le log à la trace. On passe ainsi du symptôme (le log) au parcours complet de la requête.",
        "Faux : le Pod est ajouté par l'agent de collecte (métadonnées Kubernetes), pas par le `trace_id`.",
        "Faux : c'est un identifiant, pas une clé de chiffrement.",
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
    o: ["Après 30 s, Kubernetes envoie SIGKILL : les commandes encore en cours sont perdues. Il faut augmenter le délai (par exemple à 60 s)",
        "Kubernetes attend la fin des commandes, quelle que soit la durée",
        "Le Pod est arrêté immédiatement, sans SIGTERM",
        "Le déploiement est bloqué tant que les commandes ne sont pas terminées"],
    x: ["Juste : SIGTERM, puis attente de `terminationGracePeriodSeconds`, puis SIGKILL. Le délai doit couvrir l'arrêt propre de l'application.",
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
    o: ["Il manque le `/approve` d'un approver déclaré dans le fichier OWNERS concerné",
        "Il manque la signature du CLA de la CNCF",
        "Il faut d'abord un KEP pour toute modification",
        "Seuls les membres du TOC peuvent fusionner une PR"],
    x: ["Juste : un reviewer a donné `/lgtm`, mais la fusion attend l'approbation d'un approver listé dans OWNERS. Le robot fusionne ensuite automatiquement.",
        "Faux : le label `cncf-cla: yes` montre que le CLA est signé.",
        "Faux : les KEP concernent les évolutions importantes de Kubernetes, pas une correction de documentation.",
        "Faux : le TOC de la CNCF ne fusionne pas les PR. Ce sont les approvers déclarés dans les fichiers OWNERS."],
    e: "Dans le projet Kubernetes : `/lgtm` (relecture) + `/approve` (approver dans OWNERS) → fusion automatique par le robot.", p: "02-sigs-keps-releases" }
]});
