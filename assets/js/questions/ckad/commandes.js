/* CKAD · Commandes à taper (t: "cmd"). r = commandes acceptées ; la comparaison tolère l'alias k,
   les abréviations de ressources, options courtes/longues, « --opt valeur » ou « --opt=valeur », et l'ordre des options. */

/* ---------- Domaine 1 ---------- */
(window.KQB = window.KQB || []).push({ bank: "ckad-1.1", qs: [
  { t: "cmd", q: "Construis l'image `fidelite:1.2` à partir du Dockerfile du dossier courant, avec Docker.",
    r: ["docker build -t fidelite:1.2 .", "docker build --tag fidelite:1.2 ."], e: "Le `.` est le contexte de build.", p: "02-construire-taguer-pousser" },
  { t: "cmd", q: "Avec Podman, exporte l'image `fidelite:1.2` dans l'archive `/opt/course/2/fidelite.tar`.",
    r: ["podman save -o /opt/course/2/fidelite.tar fidelite:1.2", "podman save --output /opt/course/2/fidelite.tar fidelite:1.2", "podman save fidelite:1.2 -o /opt/course/2/fidelite.tar"], e: "`load -i` fait l'opération inverse.", p: "02-construire-taguer-pousser" },
  { t: "cmd", q: "Lance un Pod `debug` avec l'image `registry.cloudpizza.fr/fidelite:1.0` en remplaçant son ENTRYPOINT par `sleep 3600`.",
    r: ["kubectl run debug --image=registry.cloudpizza.fr/fidelite:1.0 --command -- sleep 3600"], e: "`--command` : ce qui suit `--` va dans `command`.", p: "01-un-bon-dockerfile" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-1.2", qs: [
  { t: "cmd", q: "Crée le Deployment `fidelite` (image `registry.cloudpizza.fr/fidelite:1.0`, 3 réplicas) dans le namespace `fidelite`.",
    r: ["kubectl create deployment fidelite --image=registry.cloudpizza.fr/fidelite:1.0 --replicas=3 -n fidelite"], e: "Ajouter `--dry-run=client -o yaml` pour seulement générer le YAML.", p: "02-deployment-au-clavier" },
  { t: "cmd", q: "Passe le conteneur `api` du Deployment `fidelite` (namespace `fidelite`) à l'image `registry.cloudpizza.fr/fidelite:1.1`.",
    r: ["kubectl set image deployment/fidelite api=registry.cloudpizza.fr/fidelite:1.1 -n fidelite"], e: "Le nom avant `=` est celui du conteneur.", p: "02-deployment-au-clavier" },
  { t: "cmd", q: "Mets le Deployment `fidelite` (namespace `fidelite`) à 5 réplicas.",
    r: ["kubectl scale deployment fidelite --replicas=5 -n fidelite"], e: "Changer replicas ne crée pas de nouvelle révision.", p: "02-deployment-au-clavier" },
  { t: "cmd", q: "Génère, sans rien créer, le YAML d'un CronJob `expiration` (image `busybox:1.36`, tous les jours à 3 h) qui exécute `date`, et enregistre-le dans `cj.yaml`.",
    c: "# indice : redirection avec >", cl: "sh",
    r: ["kubectl create cronjob expiration --image=busybox:1.36 --schedule=\"0 3 * * *\" --dry-run=client -o yaml -- date > cj.yaml"],
    e: "Les options se placent avant `--`, la commande du conteneur après. (La redirection `> cj.yaml` est comparée telle quelle, en fin de commande.)", p: "04-job-et-cronjob" },
  { t: "cmd", q: "Lance tout de suite un Job `test-exp` à partir du CronJob `expiration-points` (namespace `fidelite`).",
    r: ["kubectl create job test-exp --from=cronjob/expiration-points -n fidelite"], e: "Le Job reprend le jobTemplate du CronJob.", p: "04-job-et-cronjob" },
  { t: "cmd", q: "Crée le Service headless `redis` (port 6379) dans le namespace `fidelite`, pour un StatefulSet.",
    r: ["kubectl create service clusterip redis --clusterip=None --tcp=6379 -n fidelite", "kubectl create service clusterip redis --clusterip=None --tcp=6379:6379 -n fidelite"], e: "`--clusterip=None` = headless.", p: "03-daemonset-et-statefulset" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-1.3", qs: [
  { t: "cmd", q: "Affiche les logs de l'init container `migrer-schema` du Pod `fidelite-7d9f` (namespace `fidelite`).",
    r: ["kubectl logs fidelite-7d9f -c migrer-schema -n fidelite"], e: "`-c` choisit le conteneur, init compris.", p: "01-init-containers" },
  { t: "cmd", q: "Affiche les logs de tous les conteneurs du Pod `fidelite-7d9f` (namespace `fidelite`), avec le nom du conteneur devant chaque ligne.",
    r: ["kubectl logs fidelite-7d9f --all-containers --prefix -n fidelite"], e: "`--prefix` ajoute pod/conteneur devant chaque ligne.", p: "02-sidecars" },
  { t: "cmd", q: "Recrée le Pod décrit dans `p.yaml` (le Pod existe déjà et on a ajouté un conteneur).",
    r: ["kubectl replace --force -f p.yaml"], e: "`--force` supprime puis recrée : nécessaire pour un champ immuable.", p: "02-sidecars" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-1.4", qs: [
  { t: "cmd", q: "Affiche la documentation des champs d'un volume `emptyDir` dans un Pod.",
    r: ["kubectl explain pod.spec.volumes.emptyDir", "kubectl explain pods.spec.volumes.emptyDir"], e: "`--recursive` affiche toute l'arborescence des champs.", p: "01-volumes-ephemeres" },
  { t: "cmd", q: "Liste les PVC du namespace `fidelite`.",
    r: ["kubectl get pvc -n fidelite"], e: "Colonne STATUS : Bound ou Pending.", p: "02-pvc-cote-developpeur" }
]});

/* ---------- Domaine 4 ---------- */
(window.KQB = window.KQB || []).push({ bank: "ckad-4.1", qs: [
  { t: "cmd", q: "Liste les types de ressources du groupe d'API `fidelite.cloudpizza.fr`.",
    r: ["kubectl api-resources --api-group=fidelite.cloudpizza.fr"], e: "Affiche nom, abréviations, version, portée et kind.", p: "01-les-crd" },
  { t: "cmd", q: "Affiche la documentation du champ `spec` des ressources `campagne`.",
    r: ["kubectl explain campagne.spec", "kubectl explain campagnes.spec"], e: "Possible grâce au schéma OpenAPI de la CRD.", p: "01-les-crd" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-4.2", qs: [
  { t: "cmd", q: "Fais du namespace `fidelite` le namespace par défaut du contexte courant.",
    r: ["kubectl config set-context --current --namespace=fidelite"], e: "Pratique, mais attention aux tâches qui visent un autre namespace.", p: "01-le-parcours-d-une-requete" },
  { t: "cmd", q: "Crée le Role `lecteur-logs` dans `fidelite`, avec les verbes `get` et `list` sur `pods` et `pods/log`.",
    r: ["kubectl create role lecteur-logs --verb=get,list --resource=pods,pods/log -n fidelite", "kubectl create role lecteur-logs --verb=get --verb=list --resource=pods,pods/log -n fidelite"], e: "Les sous-ressources s'accordent séparément.", p: "02-rbac-pour-le-developpeur" },
  { t: "cmd", q: "Donne le Role `lecteur-logs` au ServiceAccount `rapports` du namespace `fidelite`, avec un RoleBinding nommé `rapports-logs`.",
    r: ["kubectl create rolebinding rapports-logs --role=lecteur-logs --serviceaccount=fidelite:rapports -n fidelite"], e: "Format `--serviceaccount=<namespace>:<nom>`.", p: "02-rbac-pour-le-developpeur" },
  { t: "cmd", q: "Vérifie si le ServiceAccount `rapports` (namespace `fidelite`) peut supprimer des Pods dans `fidelite`.",
    r: ["kubectl auth can-i delete pods -n fidelite --as=system:serviceaccount:fidelite:rapports"], e: "Réponse yes ou no.", p: "02-rbac-pour-le-developpeur" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-4.3", qs: [
  { t: "cmd", q: "Crée le ResourceQuota `recette` dans `fidelite-recette` : 5 Pods, 1 CPU en requests.",
    r: ["kubectl create quota recette --hard=pods=5,requests.cpu=1 -n fidelite-recette", "kubectl create quota recette --hard=requests.cpu=1,pods=5 -n fidelite-recette", "kubectl create resourcequota recette --hard=pods=5,requests.cpu=1 -n fidelite-recette"], e: "`kubectl describe quota` montre l'utilisé et le plafond.", p: "02-quotas-et-limitrange" },
  { t: "cmd", q: "Affiche l'utilisation des quotas du namespace `fidelite`.",
    r: ["kubectl describe quota -n fidelite", "kubectl describe resourcequota -n fidelite"], e: "Colonnes Used et Hard.", p: "02-quotas-et-limitrange" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-4.4", qs: [
  { t: "cmd", q: "Crée le ConfigMap `fidelite-config` dans `fidelite` avec `TAUX=10` et `SEUIL=100`.",
    r: ["kubectl create configmap fidelite-config --from-literal=TAUX=10 --from-literal=SEUIL=100 -n fidelite"], e: "Une option `--from-literal` par clé (l'ordre des options n'est pas vérifié).", p: "01-creer-des-configmaps" },
  { t: "cmd", q: "Crée le ConfigMap `fidelite-env` dans `fidelite`, avec une clé par ligne du fichier `app.env`.",
    r: ["kubectl create configmap fidelite-env --from-env-file=app.env -n fidelite"], e: "`--from-file=app.env` ne créerait qu'une seule clé.", p: "01-creer-des-configmaps" },
  { t: "cmd", q: "Injecte toutes les clés du ConfigMap `fidelite-env` comme variables d'environnement dans le Deployment `fidelite` (namespace `fidelite`).",
    r: ["kubectl set env deployment/fidelite --from=configmap/fidelite-env -n fidelite"], e: "Équivalent d'un `envFrom` dans le template.", p: "02-consommer-des-configmaps" },
  { t: "cmd", q: "Relance tous les Pods du Deployment `fidelite` (namespace `fidelite`) pour qu'ils relisent leurs variables.",
    r: ["kubectl rollout restart deployment/fidelite -n fidelite"], e: "Redémarrage progressif, sans coupure.", p: "02-consommer-des-configmaps" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-4.5", qs: [
  { t: "cmd", q: "Affiche la consommation des Pods de `fidelite`, triée par mémoire.",
    r: ["kubectl top pod -n fidelite --sort-by=memory", "kubectl top pods -n fidelite --sort-by=memory"], e: "Nécessite metrics-server.", p: "01-dimensionner-son-application" },
  { t: "cmd", q: "Donne au conteneur `fidelite` du Deployment `fidelite` (namespace `fidelite`) une request de 200m CPU et 256Mi, et une limit mémoire de 400Mi.",
    r: ["kubectl set resources deployment/fidelite -c fidelite --requests=cpu=200m,memory=256Mi --limits=memory=400Mi -n fidelite", "kubectl set resources deployment fidelite -c fidelite --requests=cpu=200m,memory=256Mi --limits=memory=400Mi -n fidelite"], e: "`-c` cible un conteneur précis.", p: "01-dimensionner-son-application" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-4.6", qs: [
  { t: "cmd", q: "Crée le Secret `fidelite-db` dans `fidelite` avec `DB_USER=fidelite` et `DB_PASSWORD=pizza`.",
    r: ["kubectl create secret generic fidelite-db --from-literal=DB_USER=fidelite --from-literal=DB_PASSWORD=pizza -n fidelite"], e: "Type Opaque.", p: "01-creer-des-secrets" },
  { t: "cmd", q: "Crée le Secret TLS `fidelite-tls` dans `fidelite` à partir de `f.crt` et `f.key`.",
    r: ["kubectl create secret tls fidelite-tls --cert=f.crt --key=f.key -n fidelite"], e: "Clés tls.crt et tls.key.", p: "01-creer-des-secrets" },
  { t: "cmd", q: "Crée le Secret `regcred` (namespace `fidelite`) pour le registre `registry.cloudpizza.fr`, utilisateur `lyon`, mot de passe `pizza`.",
    r: ["kubectl create secret docker-registry regcred --docker-server=registry.cloudpizza.fr --docker-username=lyon --docker-password=pizza -n fidelite"], e: "À référencer dans `imagePullSecrets`.", p: "01-creer-des-secrets" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-4.7", qs: [
  { t: "cmd", q: "Crée le ServiceAccount `fidelite` dans le namespace `fidelite`.",
    r: ["kubectl create serviceaccount fidelite -n fidelite"], e: "Abréviation acceptée : `sa`.", p: "01-le-serviceaccount-de-l-application" },
  { t: "cmd", q: "Fais tourner le Deployment `fidelite` (namespace `fidelite`) avec le ServiceAccount `fidelite`.",
    r: ["kubectl set serviceaccount deployment fidelite fidelite -n fidelite", "kubectl set serviceaccount deployment/fidelite fidelite -n fidelite", "kubectl set sa deployment fidelite fidelite -n fidelite"], e: "Modifie le template : nouveau rollout.", p: "01-le-serviceaccount-de-l-application" },
  { t: "cmd", q: "Crée un jeton valable 2 heures pour le ServiceAccount `rapports` (namespace `fidelite`).",
    r: ["kubectl create token rapports --duration=2h -n fidelite"], e: "Jeton à durée limitée, rien n'est stocké.", p: "02-jetons-et-acces-a-l-api" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-4.8", qs: [
  { t: "cmd", q: "Affiche la documentation des champs du securityContext au niveau du conteneur.",
    r: ["kubectl explain pod.spec.containers.securityContext", "kubectl explain pods.spec.containers.securityContext"], e: "`pod.spec.securityContext` pour le niveau Pod.", p: "01-securitycontext" },
  { t: "cmd", q: "Active Pod Security en mode `enforce` avec le profil `restricted` sur le namespace `fidelite`.",
    r: ["kubectl label namespace fidelite pod-security.kubernetes.io/enforce=restricted", "kubectl label ns fidelite pod-security.kubernetes.io/enforce=restricted"], e: "`--overwrite` si le label existe déjà avec une autre valeur.", p: "02-capabilities-et-pod-security" }
]});

/* ---------- Domaine 2 ---------- */
(window.KQB = window.KQB || []).push({ bank: "ckad-2.1", qs: [
  { t: "cmd", q: "Bascule le Service `vitrine` (namespace `fidelite`) vers les Pods `app=vitrine,version=v2`, avec un patch.",
    r: ["kubectl patch service vitrine -p '{\"spec\":{\"selector\":{\"app\":\"vitrine\",\"version\":\"v2\"}}}' -n fidelite", "kubectl patch svc vitrine -n fidelite -p '{\"spec\":{\"selector\":{\"app\":\"vitrine\",\"version\":\"v2\"}}}'"],
    e: "Le JSON doit être exactement celui attendu (les espaces dans le JSON comptent).", p: "01-blue-green" },
  { t: "cmd", q: "Affiche les Pods `app=fidelite` du namespace `fidelite` avec une colonne pour le label `track`.",
    r: ["kubectl get pods -l app=fidelite -L track -n fidelite"], e: "`-L` ajoute une colonne par label.", p: "02-canary" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-2.2", qs: [
  { t: "cmd", q: "Suis l'avancement du déploiement du Deployment `fidelite` (namespace `fidelite`).",
    r: ["kubectl rollout status deployment/fidelite -n fidelite", "kubectl rollout status deployment fidelite -n fidelite"], e: "Rend la main à la fin (ou en cas d'échec).", p: "01-le-rolling-update-en-detail" },
  { t: "cmd", q: "Affiche l'historique des révisions du Deployment `fidelite` (namespace `fidelite`).",
    r: ["kubectl rollout history deployment/fidelite -n fidelite", "kubectl rollout history deployment fidelite -n fidelite"], e: "`--revision=N` pour le détail d'une révision.", p: "02-historique-et-rollback" },
  { t: "cmd", q: "Reviens à la révision 3 du Deployment `fidelite` (namespace `fidelite`).",
    r: ["kubectl rollout undo deployment/fidelite --to-revision=3 -n fidelite", "kubectl rollout undo deployment fidelite --to-revision=3 -n fidelite"], e: "Crée une nouvelle révision.", p: "02-historique-et-rollback" },
  { t: "cmd", q: "Mets en pause les déploiements du Deployment `fidelite` (namespace `fidelite`).",
    r: ["kubectl rollout pause deployment/fidelite -n fidelite", "kubectl rollout pause deployment fidelite -n fidelite"], e: "`rollout resume` pour reprendre.", p: "02-historique-et-rollback" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-2.3", qs: [
  { t: "cmd", q: "Ajoute le dépôt Helm `bitnami` (`https://charts.bitnami.com/bitnami`).",
    r: ["helm repo add bitnami https://charts.bitnami.com/bitnami"], e: "Puis `helm repo update`.", p: "01-charts-et-depots" },
  { t: "cmd", q: "Liste les releases Helm de tous les namespaces.",
    r: ["helm list -A", "helm list --all-namespaces", "helm ls -A"], e: "Sans `-A`, seulement le namespace courant.", p: "01-charts-et-depots" },
  { t: "cmd", q: "Installe le chart `bitnami/redis` sous le nom de release `soldes`, dans le namespace `fidelite`, avec `auth.enabled=false`.",
    r: ["helm install soldes bitnami/redis -n fidelite --set auth.enabled=false", "helm install soldes bitnami/redis --namespace fidelite --set auth.enabled=false"], e: "Release d'abord, chart ensuite.", p: "02-installer-et-configurer" },
  { t: "cmd", q: "Reviens à la révision 2 de la release `fidelite-lyon` (namespace `lyon`).",
    r: ["helm rollback fidelite-lyon 2 -n lyon", "helm rollback fidelite-lyon 2 --namespace lyon"], e: "Nouvelle révision « Rollback to 2 ».", p: "03-mettre-a-jour-et-revenir" },
  { t: "cmd", q: "Supprime la release `essai-vitrine` du namespace `lyon`.",
    r: ["helm uninstall essai-vitrine -n lyon", "helm uninstall essai-vitrine --namespace lyon", "helm delete essai-vitrine -n lyon"], e: "`--keep-history` pour garder l'historique.", p: "03-mettre-a-jour-et-revenir" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-2.4", qs: [
  { t: "cmd", q: "Affiche, sans l'appliquer, le résultat de l'overlay `overlays/prod`.",
    r: ["kubectl kustomize overlays/prod"], e: "`kustomize build overlays/prod` avec l'outil séparé.", p: "01-base-et-overlays" },
  { t: "cmd", q: "Applique l'overlay `overlays/prod`.",
    r: ["kubectl apply -k overlays/prod", "kubectl apply --kustomize overlays/prod", "kubectl apply --kustomize=overlays/prod"], e: "`-k` et non `-f`.", p: "01-base-et-overlays" }
]});

/* ---------- Domaine 5 ---------- */
(window.KQB = window.KQB || []).push({ bank: "ckad-5.1", qs: [
  { t: "cmd", q: "Affiche la description de la NetworkPolicy `fidelite` du namespace `fidelite`.",
    r: ["kubectl describe networkpolicy fidelite -n fidelite", "kubectl describe netpol fidelite -n fidelite"], e: "Résume les flux autorisés en langage clair.", p: "02-tester-et-depanner" },
  { t: "cmd", q: "Lance un Pod jetable `t` (image `busybox:1.36`) dans `cloudpizza`, avec le label `app=commandes`, qui teste `http://fidelite.fidelite` avec `wget -qO- --timeout=2`.",
    r: ["kubectl run t --rm -it --image=busybox:1.36 -n cloudpizza --labels=app=commandes -- wget -qO- --timeout=2 http://fidelite.fidelite", "kubectl run t --rm -it --image=busybox:1.36 --labels=app=commandes -n cloudpizza -- wget -qO- --timeout=2 http://fidelite.fidelite"],
    e: "Le Pod imite le vrai client : même namespace, mêmes labels.", p: "02-tester-et-depanner" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-5.2", qs: [
  { t: "cmd", q: "Expose le Deployment `fidelite` (namespace `fidelite`) par un Service ClusterIP sur le port 80, vers le port 8080 des conteneurs.",
    r: ["kubectl expose deployment fidelite --port=80 --target-port=8080 -n fidelite"], e: "Le nom du Service = celui du Deployment, sauf `--name`.", p: "01-exposer-avec-un-service" },
  { t: "cmd", q: "Expose le Deployment `campagnes` (namespace `fidelite`) par un Service NodePort nommé `campagnes-np`, port 9090, targetPort 9090.",
    r: ["kubectl expose deployment campagnes --name=campagnes-np --type=NodePort --port=9090 --target-port=9090 -n fidelite"], e: "Pour fixer le nodePort, générer le YAML puis ajouter `nodePort`.", p: "01-exposer-avec-un-service" },
  { t: "cmd", q: "Liste les EndpointSlices du Service `fidelite` (namespace `fidelite`).",
    r: ["kubectl get endpointslices -l kubernetes.io/service-name=fidelite -n fidelite", "kubectl get endpointslice -l kubernetes.io/service-name=fidelite -n fidelite"], e: "Une slice vide : selector ou readiness.", p: "02-dns-et-endpoints" },
  { t: "cmd", q: "Ouvre un tunnel du port local 8080 vers le port 8080 du Deployment `fidelite` (namespace `fidelite`).",
    r: ["kubectl port-forward deployment/fidelite 8080:8080 -n fidelite", "kubectl port-forward deploy/fidelite 8080:8080 -n fidelite"], e: "Contourne Service, Ingress et NetworkPolicies.", p: "03-depanner-un-service" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-5.3", qs: [
  { t: "cmd", q: "Crée l'Ingress `fidelite` (namespace `fidelite`, classe `traefik`) : `fidelite.cloudpizza.fr/api` et tout ce qui suit vers le Service `fidelite` port 80.",
    r: ["kubectl create ingress fidelite --class=traefik --rule=fidelite.cloudpizza.fr/api*=fidelite:80 -n fidelite", "kubectl create ingress fidelite --class=traefik --rule=\"fidelite.cloudpizza.fr/api*=fidelite:80\" -n fidelite"], e: "L'étoile finale donne pathType Prefix.", p: "01-regles-ingress" },
  { t: "cmd", q: "Liste les classes d'Ingress du cluster.",
    r: ["kubectl get ingressclass", "kubectl get ingressclasses"], e: "Colonne CONTROLLER : qui applique la classe.", p: "02-tls-et-classes" }
]});

/* ---------- Domaine 3 ---------- */
(window.KQB = window.KQB || []).push({ bank: "ckad-3.1", qs: [
  { t: "cmd", q: "Liste les groupes/versions d'API servis par le cluster.",
    r: ["kubectl api-versions"], e: "`api-resources` donne la version par ressource.", p: "01-versions-d-api" },
  { t: "cmd", q: "Valide côté serveur, sans rien créer, le manifeste `ingress-v1.yaml`.",
    r: ["kubectl apply --dry-run=server -f ingress-v1.yaml", "kubectl apply -f ingress-v1.yaml --dry-run=server", "kubectl create --dry-run=server -f ingress-v1.yaml"], e: "Le mode serveur connaît les versions servies.", p: "02-migrer-un-manifeste" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-3.2", qs: [
  { t: "cmd", q: "Liste les événements `Unhealthy` (échecs de probes) du namespace `fidelite`.",
    r: ["kubectl get events -n fidelite --field-selector reason=Unhealthy", "kubectl get events --field-selector=reason=Unhealthy -n fidelite"], e: "Le message précise quelle probe a échoué.", p: "01-les-trois-probes" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-3.3", qs: [
  { t: "cmd", q: "Suis en direct les Pods du namespace `fidelite`.",
    r: ["kubectl get pods -w -n fidelite", "kubectl get pods --watch -n fidelite", "kubectl get po -n fidelite -w"], e: "Ctrl+C pour arrêter.", p: "01-surveiller-au-clavier" },
  { t: "cmd", q: "Liste les événements du namespace `fidelite`, triés par date.",
    r: ["kubectl get events -n fidelite --sort-by=.lastTimestamp", "kubectl get events --sort-by=.lastTimestamp -n fidelite", "kubectl get events -n fidelite --sort-by=.metadata.creationTimestamp"], e: "`kubectl events` les trie déjà.", p: "01-surveiller-au-clavier" },
  { t: "cmd", q: "Liste les Pods de tous les namespaces dont la phase n'est pas Running.",
    r: ["kubectl get pods -A --field-selector=status.phase!=Running", "kubectl get pods --all-namespaces --field-selector=status.phase!=Running"], e: "Les Pods Completed (Succeeded) apparaissent aussi.", p: "01-surveiller-au-clavier" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-3.4", qs: [
  { t: "cmd", q: "Affiche les 20 dernières lignes de la vie précédente du conteneur `calcul` du Pod `calcul-bonus` (namespace `fidelite`).",
    r: ["kubectl logs calcul-bonus -c calcul --previous --tail=20 -n fidelite", "kubectl logs calcul-bonus -c calcul -p --tail=20 -n fidelite"], e: "`-p` = `--previous`.", p: "01-lire-les-logs" },
  { t: "cmd", q: "Suis en direct les logs du Pod `fidelite-7d9f` (namespace `fidelite`).",
    r: ["kubectl logs -f fidelite-7d9f -n fidelite", "kubectl logs fidelite-7d9f -f -n fidelite", "kubectl logs --follow fidelite-7d9f -n fidelite"], e: "Pour `logs`, `-f` signifie `--follow`.", p: "01-lire-les-logs" }
]});
(window.KQB = window.KQB || []).push({ bank: "ckad-3.5", qs: [
  { t: "cmd", q: "Ajoute au Pod `bonus-distroless` (namespace `fidelite`) un conteneur éphémère interactif `busybox:1.36` qui cible le conteneur `bonus`.",
    r: ["kubectl debug -it bonus-distroless --image=busybox:1.36 --target=bonus -n fidelite"], e: "Avec `--target`, on voit les processus de l'application.", p: "02-exec-debug-copie" },
  { t: "cmd", q: "Affiche les variables d'environnement d'un des Pods du Deployment `fidelite` (namespace `fidelite`), sans shell interactif.",
    r: ["kubectl exec deployment/fidelite -n fidelite -- env", "kubectl exec deploy/fidelite -n fidelite -- env"], e: "La commande après `--` est exécutée directement.", p: "02-exec-debug-copie" }
]});
