/* KCSA · Atelier de lecture : questions avec un manifeste (t: "yaml") ou une sortie de commande (t: "sortie").
   c = bloc affiché sous la question, cl = langage. Les k premières options sont les bonnes ; x = une explication par option. */

/* ---------- 1.2 Cloud Provider and Infrastructure ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-1.2", qs: [
  { t: "sortie", cl: "sh",
    q: "Inès lance cette commande depuis un Pod quelconque de `cloudpizza`. Quel est le problème ?",
    c: `$ curl -s http://169.254.169.254/latest/meta-data/iam/security-credentials/
role-nodes-cloudpizza
$ curl -s http://169.254.169.254/latest/meta-data/iam/security-credentials/role-nodes-cloudpizza
{ "AccessKeyId": "ASIA…", "SecretAccessKey": "…", "Token": "…", "Expiration": "2026-11-20T15:12:00Z" }`,
    o: ["N'importe quel Pod peut lire les identifiants cloud du **node** via le service de métadonnées : il faut bloquer cette adresse (NetworkPolicy, IMDSv2 avec limite de saut) et donner aux Pods leurs propres identités",
        "Ce n'est pas grave : ces identifiants expirent dans quelques heures",
        "Le Pod a été configuré avec des identifiants AWS dans un Secret",
        "C'est le comportement normal du DNS du cluster"],
    x: ["Juste : c'est l'étape ⑥ du prologue. Avec ces clés, l'attaquant agit avec les droits du node sur le compte cloud.",
        "Faux : quelques heures suffisent largement, et le Pod peut en redemander à volonté.",
        "Faux : les identifiants viennent du service de métadonnées de la VM, pas d'un Secret.",
        "Faux : 169.254.169.254 est le service de métadonnées du fournisseur, pas le DNS."],
    e: "Le node est une frontière de confiance : ce qui lui appartient (identité cloud, fichiers) ne doit pas être accessible aux Pods.", p: "02-durcir-l-infrastructure" }
]});

/* ---------- 1.4 Isolation Techniques ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-1.4", qs: [
  { t: "yaml",
    q: "Qu'apporte ce réglage au Pod `vision` (analyse d'images envoyées par les clients) ?",
    c: `apiVersion: node.k8s.io/v1
kind: RuntimeClass
metadata:
  name: gvisor
handler: runsc
---
spec:
  runtimeClassName: gvisor
  containers:
  - name: vision
    image: registry.cloudpizza.fr/vision:0.3`,
    o: ["Le conteneur tourne dans le bac à sable gVisor : ses appels système sont interceptés par un noyau en espace utilisateur, et non par le noyau du node",
        "Le conteneur tourne dans une VM complète, avec son propre système d'exploitation",
        "Le conteneur est chiffré en mémoire",
        "Le conteneur a accès au GPU"],
    x: ["Juste : on réduit la surface d'attaque du noyau partagé. Utile pour du code non fiable ou des données hostiles (images de clients). Contrepartie : performances et compatibilité.",
        "Faux : ça, c'est l'approche des VM légères comme Kata Containers.",
        "Faux : c'est le rôle de l'informatique confidentielle, pas de gVisor.",
        "Faux : RuntimeClass choisit le runtime, pas le matériel."],
    e: "RuntimeClass = choisir, par Pod, le runtime utilisé (runc, gVisor, Kata…). Il doit être installé sur les nodes.", p: "02-sandbox-et-runtimeclass" },
  { t: "sortie", cl: "sh",
    q: "Ce `ps` est lancé dans un conteneur. Qu'en déduis-tu ?",
    c: `$ kubectl exec -it outil-diag -- ps -e | head -6
  PID TTY          TIME CMD
    1 ?        00:01:12 systemd
  612 ?        02:14:55 kubelet
  640 ?        00:47:03 containerd
 2210 ?        00:00:03 postgres
 2301 ?        00:00:51 java`,
    o: ["Le Pod partage l'espace de processus du node (`hostPID: true`) : il voit, et peut viser, tous les processus de la machine",
        "C'est normal : un conteneur voit toujours les processus du node",
        "Le conteneur exécute lui-même systemd et le kubelet",
        "Le conteneur est privilégié, sinon `ps` ne fonctionnerait pas"],
    x: ["Juste : sans namespace PID séparé, le PID 1 est systemd du node. Avec quelques droits en plus, on peut lire l'environnement d'autres processus ou les tuer.",
        "Faux : un conteneur normal ne voit que ses propres processus (son PID 1 est l'application).",
        "Faux : il voit ces processus, il ne les exécute pas.",
        "Faux : `ps` marche dans tout conteneur ; c'est ce qu'il voit qui pose problème."],
    e: "`hostPID`, `hostNetwork` et `hostIPC` retirent une isolation Linux. Les profils baseline et restricted les interdisent.", p: "01-primitives-linux" }
]});

/* ---------- 1.5 Artifact Repository and Image Security ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-1.5", qs: [
  { t: "sortie", cl: "txt",
    q: "Quelle est la bonne réaction à ce rapport de scan ?",
    c: `registry.cloudpizza.fr/paiement:2.1 (debian 12.5)
Total: 3 (HIGH: 1, CRITICAL: 2)
┌──────────────┬────────────────┬──────────┬───────────────────┬───────────────┐
│   Library    │ Vulnerability  │ Severity │ Installed Version │ Fixed Version │
├──────────────┼────────────────┼──────────┼───────────────────┼───────────────┤
│ libssl3      │ CVE-2026-0xxxx │ CRITICAL │ 3.0.11-1          │ 3.0.15-1      │
│ libexpat1    │ CVE-2026-1xxxx │ CRITICAL │ 2.5.0-1           │ 2.5.0-1+deb12u1│
│ curl         │ CVE-2026-2xxxx │ HIGH     │ 7.88.1-10         │ (aucune)      │
└──────────────┴────────────────┴──────────┴───────────────────┴───────────────┘`,
    o: ["Reconstruire l'image sur une base à jour (les deux CRITICAL ont un correctif), et se demander si `curl` est vraiment utile dans l'image de production",
        "Ignorer : le service fonctionne",
        "Bloquer définitivement l'image, car une vulnérabilité n'a pas de correctif",
        "Changer de scanner pour en avoir un qui trouve moins de vulnérabilités"],
    x: ["Juste : la colonne « Fixed Version » dit ce qui se corrige tout de suite. Pour le reste, la meilleure solution est souvent d'enlever le paquet (image minimale, distroless).",
        "Faux : deux vulnérabilités critiques corrigeables : c'est la priorité.",
        "Faux : on évalue le risque réel (le paquet est-il utilisé ? exposé ?) ; on n'attend pas l'impossible.",
        "Faux : on cache le problème au lieu de le traiter."],
    e: "Moins il y a de paquets dans l'image, moins il y a de vulnérabilités à gérer.", p: "02-scanner-et-epingler" },
  { t: "yaml", cl: "txt", cf: "Dockerfile", k: 2,
    q: "Quels sont les deux principaux problèmes de sécurité de ce Dockerfile ?",
    c: `FROM node:22
WORKDIR /app
COPY . .
RUN npm install
ENV BANQUE_API_KEY=sk_live_51Hc…
EXPOSE 8080
CMD ["node", "serveur.js"]`,
    o: ["Une clé secrète écrite dans l'image (`ENV BANQUE_API_KEY`) : toute personne qui peut télécharger l'image la lit",
        "Aucune instruction `USER` : le conteneur tourne en root",
        "`EXPOSE 8080` ouvre le port sur Internet",
        "`WORKDIR` donne les droits d'écriture à tout le monde"],
    x: ["Juste : les couches d'une image se lisent facilement (`docker history`, `docker inspect`). Le secret doit être injecté au lancement (Secret, coffre).",
        "Juste : l'image `node` démarre en root par défaut ; ajouter `USER node` (ou un UID non root).",
        "Faux : `EXPOSE` n'est qu'une documentation, sans effet réseau.",
        "Faux : `WORKDIR` crée le dossier, sans changer les droits de façon dangereuse."],
    e: "Bonus : une image `node:22` complète embarque un compilateur et des centaines de paquets ; une construction multi-étapes avec une base minimale réduit la surface d'attaque.", p: "01-construire-une-image-sure" },
  { t: "sortie", cl: "sh",
    q: "Que montre cette comparaison faite à une semaine d'écart ?",
    c: `# lundi
$ crane digest docker.io/library/redis:7
sha256:a1f5d2…
# lundi suivant
$ crane digest docker.io/library/redis:7
sha256:7e09c4…`,
    o: ["Le tag `redis:7` désigne maintenant une autre image : un tag est mobile, seul le digest garantit le contenu",
        "Le registre a été piraté",
        "Le digest est recalculé à chaque téléchargement",
        "C'est impossible, un tag est immuable"],
    x: ["Juste : les tags « flottants » suivent les nouvelles versions (correctifs…). Pratique, mais on ne sait plus exactement ce qui tourne. En prod : épingler par digest.",
        "Faux : c'est le comportement normal d'un tag mis à jour par l'éditeur (même si, en théorie, c'est aussi ce que ferait un attaquant).",
        "Faux : le digest est l'empreinte du contenu, il ne change que si le contenu change.",
        "Faux : par défaut un tag peut être déplacé ; certains registres permettent de le rendre immuable."],
    e: "Le dépôt CloudPizza référence ses images par digest et copie les images publiques dans son propre registre.", p: "02-scanner-et-epingler" }
]});

/* ---------- 1.6 Workload and Application Code Security ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-1.6", qs: [
  { t: "sortie", cl: "sh",
    q: "Pourquoi le conteneur ne démarre-t-il pas ?",
    c: `$ kubectl get pod rapports-28911…
NAME              READY   STATUS                       RESTARTS   AGE
rapports-28911…   0/1     CreateContainerConfigError   0          1m
$ kubectl describe pod rapports-28911… | tail -1
  Warning  Failed  kubelet  Error: container has runAsNonRoot and image will run as root`,
    o: ["Le Pod exige `runAsNonRoot: true`, mais l'image démarre en root (UID 0) et aucun `runAsUser` n'est donné : le kubelet refuse de la lancer",
        "Le node n'autorise pas les conteneurs root",
        "Pod Security Admission a refusé le Pod",
        "L'image n'existe pas"],
    x: ["Juste : le kubelet vérifie l'utilisateur au démarrage. Solution : `USER 10001` dans l'image, ou `runAsUser: 10001` dans le securityContext.",
        "Faux : c'est un réglage du Pod lui-même, vérifié par le kubelet.",
        "Faux : un refus de PSA empêcherait la création du Pod ; ici, le Pod existe.",
        "Faux : l'image a été trouvée, puisque le kubelet sait qu'elle tourne en root."],
    e: "`runAsNonRoot` ne change pas l'utilisateur : il vérifie seulement qu'il n'est pas root.", p: "02-securitycontext" },
  { t: "yaml", k: 2,
    q: "Quelles capabilities de cette liste donnent un pouvoir dangereux sur le node ?",
    c: `securityContext:
  capabilities:
    drop: ["ALL"]
    add: ["SYS_ADMIN", "NET_ADMIN", "NET_BIND_SERVICE"]`,
    o: ["`SYS_ADMIN` : un « presque root » (montages, nombreuses opérations d'administration), souvent utilisé pour s'évader d'un conteneur",
        "`NET_ADMIN` : modifier les interfaces, routes et règles de pare-feu du namespace réseau",
        "`NET_BIND_SERVICE` : écouter sur un port inférieur à 1024",
        "`drop: [\"ALL\"]` annule tous les ajouts"],
    x: ["Juste : c'est la capability la plus large ; à refuser presque toujours.",
        "Juste : elle permet d'écouter ou de détourner du trafic, et même davantage avec `hostNetwork`.",
        "Faux : c'est la seule capability que le profil restricted autorise à ajouter ; elle est sans danger.",
        "Faux : `drop` est appliqué d'abord, puis `add` rajoute les capabilities listées."],
    e: "Bonne pratique : `drop: [\"ALL\"]`, puis ajouter seulement ce qui est vraiment nécessaire.", p: "02-securitycontext" },
  { t: "sortie", cl: "sh",
    q: "Depuis l'ajout de `readOnlyRootFilesystem: true`, `cuisine` plante. Quelle est la bonne correction ?",
    c: `$ kubectl logs cuisine-7d9… --previous | tail -2
  File "/app/tickets.py", line 41, in imprimer
OSError: [Errno 30] Read-only file system: '/tmp/ticket-8812.pdf'`,
    o: ["Monter un volume `emptyDir` sur `/tmp` : l'application garde un espace temporaire, le reste du système de fichiers reste en lecture seule",
        "Retirer `readOnlyRootFilesystem`",
        "Passer le conteneur en root",
        "Ajouter la capability `SYS_ADMIN`"],
    x: ["Juste : c'est la solution classique. On peut limiter sa taille avec `sizeLimit`.",
        "Faux : on perd une protection utile (un attaquant ne peut plus déposer d'outils).",
        "Faux : même root ne peut pas écrire sur un système de fichiers monté en lecture seule.",
        "Faux : capability dangereuse, et sans rapport."],
    e: "Lecture seule + volumes ciblés pour ce qui doit être écrit (`/tmp`, cache).", p: "02-securitycontext" }
]});

/* ---------- 2.1 API Server ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-2.1", qs: [
  { t: "yaml", cf: "/etc/kubernetes/manifests/kube-apiserver.yaml (extrait)",
    q: "Quel réglage est le plus grave dans ce manifeste de l'API server ?",
    c: `spec:
  containers:
  - command:
    - kube-apiserver
    - --authorization-mode=AlwaysAllow
    - --enable-admission-plugins=NodeRestriction
    - --audit-log-path=/var/log/kubernetes/audit.log
    - --tls-min-version=VersionTLS12`,
    o: ["`--authorization-mode=AlwaysAllow` : toute requête authentifiée est autorisée, RBAC n'est pas utilisé",
        "`--enable-admission-plugins=NodeRestriction`",
        "`--audit-log-path`",
        "`--tls-min-version=VersionTLS12`"],
    x: ["Juste : chaque utilisateur et chaque ServiceAccount devient administrateur. La valeur attendue est `Node,RBAC`.",
        "Faux : NodeRestriction est recommandé (il limite ce qu'un kubelet peut modifier).",
        "Faux : activer l'audit est une bonne pratique.",
        "Faux : refuser les versions de TLS trop anciennes est recommandé."],
    e: "Avec kubeadm, l'API server est un static Pod : ses options sont dans `/etc/kubernetes/manifests/kube-apiserver.yaml`.", p: "01-durcir-l-api-server" },
  { t: "sortie", cl: "sh",
    q: "Inès teste l'API server sans aucun identifiant. Que conclure ?",
    c: `$ curl -sk https://10.0.0.10:6443/api/v1/namespaces/cloudpizza/secrets
{ "kind": "Status", "status": "Failure",
  "message": "secrets is forbidden: User \\"system:anonymous\\" cannot list resource \\"secrets\\" in API group \\"\\" in the namespace \\"cloudpizza\\"",
  "reason": "Forbidden", "code": 403 }`,
    o: ["Les requêtes anonymes sont acceptées (utilisateur `system:anonymous`), mais RBAC refuse ce qu'elles demandent ici",
        "L'API server refuse toutes les connexions anonymes",
        "Inès a lu les Secrets",
        "L'API server n'est pas joignable"],
    x: ["Juste : un 403 signifie « je sais qui tu es (anonyme), mais tu n'as pas le droit ». Un seul binding trop large vers `system:anonymous` ou `system:unauthenticated` suffirait à ouvrir l'accès.",
        "Faux : sans authentification anonyme, la réponse serait un 401 Unauthorized.",
        "Faux : la requête est refusée.",
        "Faux : il a répondu."],
    e: "`--anonymous-auth=false`, ou la limiter aux points de santé (`/healthz`, `/readyz`, `/livez`) grâce à la configuration d'authentification.", p: "01-durcir-l-api-server" }
]});

/* ---------- 2.8 Etcd ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-2.8", qs: [
  { t: "sortie", cl: "sh",
    q: "Jade lit directement dans etcd la même ressource avant et après une modification de configuration. Que s'est-il passé ?",
    c: `# avant
$ etcdctl get /registry/secrets/cloudpizza/postgres-secret | strings | grep -A1 password
password
Pizz4-Marg3rita!
# après
$ etcdctl get /registry/secrets/cloudpizza/postgres-secret | head -c 40
/registry/secrets/cloudpizza/postgres-secret
k8s:enc:kms:v2:kms-cloudpizza:…`,
    o: ["Le chiffrement au repos (EncryptionConfiguration avec KMS) a été activé, et le Secret a été réécrit depuis : il est maintenant stocké chiffré",
        "Le Secret a été supprimé",
        "Le mot de passe a été encodé en base64",
        "etcd chiffre automatiquement les données au bout d'un certain temps"],
    x: ["Juste : le préfixe `k8s:enc:kms:v2:<nom>:` indique le provider utilisé. Sans réécriture, les anciens Secrets resteraient en clair.",
        "Faux : la clé existe toujours, avec un contenu chiffré.",
        "Faux : base64 resterait lisible, et ce serait toujours en clair.",
        "Faux : etcd ne chiffre rien de lui-même : c'est l'API server qui chiffre avant d'écrire."],
    e: "Quiconque lit etcd (ou une de ses sauvegardes) sans chiffrement au repos lit tous les Secrets.", p: "01-proteger-etcd" },
  { t: "yaml", cf: "/etc/kubernetes/manifests/etcd.yaml (extrait)",
    q: "Quel est le risque de cette configuration d'etcd ?",
    c: `- etcd
- --listen-client-urls=http://0.0.0.0:2379
- --advertise-client-urls=http://10.0.0.10:2379
- --data-dir=/var/lib/etcd`,
    o: ["etcd accepte des clients en HTTP, sans TLS ni certificat client, sur toutes les interfaces : toute machine qui peut joindre le port 2379 lit et modifie tout l'état du cluster",
        "Aucun risque : etcd n'est utilisé que par l'API server",
        "Le seul risque est la lenteur",
        "Le risque est seulement la perte de données en cas de panne"],
    x: ["Juste : il faut `https://`, `--client-cert-auth=true` avec `--trusted-ca-file`, écouter seulement là où c'est nécessaire, et filtrer le port au pare-feu.",
        "Faux : c'est justement l'objectif : que seul l'API server puisse y accéder… ce que rien n'impose ici.",
        "Faux : c'est un problème de sécurité, pas de performance.",
        "Faux : il s'agit d'accès non autorisé, pas de disponibilité."],
    e: "Accès à etcd = accès à tout, sans RBAC ni audit. Ce n'est accordé qu'à l'API server, par certificat client.", p: "01-proteger-etcd" }
]});

/* ---------- 2.4 Kubelet ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-2.4", qs: [
  { t: "sortie", cl: "sh",
    q: "Depuis un Pod, Inès obtient cette réponse du kubelet d'un worker. Que faut-il corriger ?",
    c: `$ curl -sk https://10.0.1.21:10250/pods | head -c 120
{"kind":"PodList","apiVersion":"v1","metadata":{},"items":[{"metadata":{"name":"paiement-8f4c…","namespace":"cloudpizza",…`,
    o: ["L'API du kubelet répond sans authentification : il faut `authentication.anonymous.enabled: false` et `authorization.mode: Webhook`",
        "Rien : la liste des Pods est publique",
        "Il faut fermer le port 6443",
        "Il faut redémarrer le kubelet"],
    x: ["Juste : avec cet accès, on peut souvent aussi exécuter des commandes dans les conteneurs (`/run`, `/exec`). Le mode Webhook demande à l'API server si l'appelant a le droit.",
        "Faux : la liste contient noms, images, variables d'environnement… et l'accès ouvre la porte à l'exécution de commandes.",
        "Faux : 6443 est le port de l'API server ; celui du kubelet est 10250.",
        "Faux : la configuration resterait la même."],
    e: "Le port 10250 du kubelet ne doit être joignable que par l'API server (et les outils de supervision autorisés).", p: "01-l-api-du-kubelet" },
  { t: "yaml", cf: "/var/lib/kubelet/config.yaml",
    q: "Cette configuration du kubelet est-elle sûre ?",
    c: `apiVersion: kubelet.config.k8s.io/v1beta1
kind: KubeletConfiguration
authentication:
  anonymous:
    enabled: false
  webhook:
    enabled: true
  x509:
    clientCAFile: /etc/kubernetes/pki/ca.crt
authorization:
  mode: Webhook
readOnlyPort: 0
rotateCertificates: true`,
    o: ["Oui : pas d'accès anonyme, autorisation déléguée à l'API server, port en lecture seule désactivé, certificats renouvelés automatiquement",
        "Non : `readOnlyPort: 0` ouvre un port sans authentification",
        "Non : il faut `authorization.mode: AlwaysAllow` pour que l'API server puisse joindre le kubelet",
        "Non : `rotateCertificates` rend les certificats invalides"],
    x: ["Juste : c'est la configuration recommandée (et celle de kubeadm).",
        "Faux : 0 **désactive** le port en lecture seule (historiquement 10255, sans authentification).",
        "Faux : l'API server s'authentifie par certificat client et a les droits nécessaires.",
        "Faux : ça évite justement qu'ils expirent."],
    e: "Kubelet durci : anonymous false, Webhook, readOnlyPort 0, plus le plugin d'admission NodeRestriction côté API server.", p: "01-l-api-du-kubelet" }
]});

/* ---------- 2.5 Container Runtime ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-2.5", qs: [
  { t: "yaml",
    q: "L'outil de supervision proposé par un prestataire demande ce volume. Quel est le risque ?",
    c: `volumes:
- name: runtime
  hostPath:
    path: /run/containerd/containerd.sock
containers:
- name: agent
  volumeMounts:
  - name: runtime
    mountPath: /run/containerd/containerd.sock`,
    o: ["Le socket du runtime donne le contrôle de tous les conteneurs du node : on peut lancer un conteneur privilégié et devenir root sur la machine",
        "Aucun : le socket est en lecture seule",
        "Le seul risque est de saturer le disque",
        "Il permet seulement de lire les logs"],
    x: ["Juste : c'est l'équivalent d'un accès root au node. À n'accepter que pour des outils de confiance, isolés et surveillés.",
        "Faux : un socket ne se protège pas par un montage en lecture seule : on peut toujours y envoyer des requêtes.",
        "Faux : le risque est une prise de contrôle.",
        "Faux : l'API du runtime permet bien plus (créer, arrêter, exécuter)."],
    e: "Le profil baseline interdit déjà les volumes `hostPath`.", p: "01-runtime-et-socket" }
]});

/* ---------- 2.7 Pod ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-2.7", qs: [
  { t: "yaml", k: 3,
    q: "Quels réglages de ce Pod (créé par l'attaquant du prologue) permettent de s'évader vers le node ?",
    c: `apiVersion: v1
kind: Pod
metadata:
  name: kube-metrics-agent
spec:
  hostPID: true
  containers:
  - name: agent
    image: docker.io/kubemetrics/agent:latest
    securityContext:
      privileged: true
    volumeMounts:
    - name: racine
      mountPath: /host
    readinessProbe:
      exec: { command: ["true"] }
  volumes:
  - name: racine
    hostPath: { path: / }`,
    o: ["`privileged: true`", "`hostPath: /` monté dans `/host`", "`hostPID: true`", "La `readinessProbe`"],
    x: ["Juste : toutes les capabilities, accès aux périphériques du node, aucune restriction de seccomp ou d'AppArmor.",
        "Juste : tout le système de fichiers du node est lisible et modifiable (`chroot /host`).",
        "Juste : voir et viser les processus du node (`nsenter -t 1 …` combiné à privileged).",
        "Faux : elle exécute juste `true` dans le conteneur."],
    e: "Les trois sont interdits par le profil baseline. Pod Security « restricted » aurait refusé ce Pod.", p: "01-les-reglages-dangereux" }
]});

/* ---------- 2.9 Container Networking ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-2.9", qs: [
  { t: "sortie", cl: "sh",
    q: "Jade capture le trafic entre deux nodes. Que montre cette capture ?",
    c: `$ tcpdump -A -i eth0 'port 8080' | grep -a -A2 POST
POST /api/v2/paiements HTTP/1.1
Host: paiement
{"carte":"4970 1012 3456 7890","exp":"11/28","montant":24.90}`,
    o: ["Le trafic entre Pods circule en clair entre les nodes : il faut le chiffrer (mTLS par un service mesh, ou chiffrement WireGuard/IPsec par le CNI)",
        "C'est normal et sans risque : le réseau des nodes est privé",
        "Le CNI chiffre déjà, tcpdump déchiffre automatiquement",
        "NetworkPolicy chiffre le trafic quand elle est activée"],
    x: ["Juste : quiconque se trouve sur le réseau (hyperviseur, autre client du réseau, machine compromise) lit les données de carte.",
        "Faux : « privé » ne veut pas dire « sûr ». Et des données de carte bancaire en clair violent PCI DSS.",
        "Faux : tcpdump ne déchiffre rien.",
        "Faux : une NetworkPolicy filtre ; elle ne chiffre pas."],
    e: "Kubernetes ne chiffre pas le trafic entre Pods par défaut.", p: "01-reseau-plat-cni-chiffrement" }
]});

/* ---------- 2.10 Client Security ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-2.10", qs: [
  { t: "yaml", cf: "~/.kube/config (poste d'un prestataire)", k: 2,
    q: "Quels sont les deux problèmes de ce kubeconfig ?",
    c: `clusters:
- name: cluster-prod
  cluster:
    server: https://api.cloudpizza.fr:6443
    insecure-skip-tls-verify: true
users:
- name: presta
  user:
    token: eyJhbGciOiJSUzI1NiIsImtpZCI6Ik…   # jeton d'un ServiceAccount, sans expiration`,
    o: ["`insecure-skip-tls-verify: true` : le client ne vérifie pas le certificat du serveur, une attaque de l'homme du milieu devient possible",
        "Un jeton longue durée écrit en clair : volé une fois, il reste valable jusqu'à sa révocation manuelle",
        "Le port 6443 est un port non standard dangereux",
        "Le nom `presta` n'est pas autorisé dans un kubeconfig"],
    x: ["Juste : il faut `certificate-authority-data` avec la CA du cluster.",
        "Juste : préférer une authentification OIDC (jetons courts, liés à une personne) ou des jetons à durée limitée.",
        "Faux : 6443 est le port habituel de l'API server.",
        "Faux : le nom d'un utilisateur dans un kubeconfig est libre (c'est un nom local)."],
    e: "Un kubeconfig est un secret : qui le possède a les droits qu'il contient.", p: "01-kubeconfig-et-poste-client" },
  { t: "sortie", cl: "sh",
    q: "Bruno demande un accès « en lecture » ; Jade lui a envoyé une copie d'`admin.conf`. Que révèle le certificat ?",
    c: `$ grep client-certificate-data admin.conf | awk '{print $2}' | base64 -d | openssl x509 -noout -subject -enddate
subject=O = system:masters, CN = kubernetes-admin
notAfter=Nov 19 07:58:40 2027 GMT`,
    o: ["Ce certificat appartient au groupe `system:masters` : il donne tous les droits, contourne RBAC, et ne peut pas être révoqué avant son expiration",
        "C'est un certificat en lecture seule",
        "Il expire dans une heure",
        "Il ne fonctionne que depuis le control plane"],
    x: ["Juste : il faut créer pour Bruno une identité à lui (OIDC ou certificat dédié) liée au ClusterRole `view` par un binding.",
        "Faux : c'est le contraire, il donne les pleins pouvoirs.",
        "Faux : il est valable un an.",
        "Faux : il fonctionne depuis n'importe quel poste qui joint l'API server."],
    e: "`system:masters` = super-utilisateur codé en dur, que RBAC ne peut pas limiter. À ne jamais distribuer.", p: "01-kubeconfig-et-poste-client" }
]});

/* ---------- 3.3 Authentication ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-3.3", qs: [
  { t: "sortie", cl: "txt",
    q: "Inès décode deux jetons de ServiceAccount trouvés dans le cluster. Lequel est un ancien jeton « longue durée » à éliminer ?",
    c: `Jeton A
{ "iss": "kubernetes/serviceaccount",
  "kubernetes.io/serviceaccount/namespace": "cloudpizza",
  "kubernetes.io/serviceaccount/secret.name": "livraison-token-7k2x9",
  "sub": "system:serviceaccount:cloudpizza:livraison" }

Jeton B
{ "aud": ["https://kubernetes.default.svc.cluster.local"],
  "exp": 1795600212, "iat": 1795596612,
  "iss": "https://kubernetes.default.svc.cluster.local",
  "kubernetes.io": { "namespace": "cloudpizza",
     "pod": { "name": "livraison-5d8f…", "uid": "1c4e…" },
     "serviceaccount": { "name": "livraison" } },
  "sub": "system:serviceaccount:cloudpizza:livraison" }`,
    o: ["Le jeton A : stocké dans un Secret, sans date d'expiration (`exp`), ni audience, ni lien avec un Pod",
        "Le jeton B, car il contient le nom du Pod",
        "Les deux sont équivalents",
        "Aucun : un jeton de ServiceAccount ne peut pas être volé"],
    x: ["Juste : volé, il reste valable tant que le Secret existe. Kubernetes ne crée plus ces jetons automatiquement depuis la 1.24.",
        "Faux : B est un jeton projeté : il expire (ici en 1 h), il vise une audience et devient invalide si le Pod est supprimé.",
        "Faux : B est beaucoup plus sûr.",
        "Faux : c'est l'étape ② de l'attaque du prologue."],
    e: "Préférer les jetons projetés (TokenRequest). `kubectl create token` crée un jeton à durée limitée.", p: "02-serviceaccounts-et-tokens" },
  { t: "sortie", cl: "sh",
    q: "Inès lance cette commande dans un conteneur compromis. Que lui apprend-elle ?",
    c: `$ kubectl --token="$(cat /var/run/secrets/kubernetes.io/serviceaccount/token)" auth whoami
ATTRIBUTE   VALUE
Username    system:serviceaccount:cloudpizza:livraison
UID         5b1e…
Groups      [system:serviceaccounts system:serviceaccounts:cloudpizza system:authenticated]`,
    o: ["Le jeton monté dans le Pod est valide et identifie le ServiceAccount `livraison` ; un attaquant dans ce conteneur peut parler à l'API avec cette identité",
        "Le conteneur est root",
        "Le jeton a été refusé",
        "Le ServiceAccount a les droits d'administrateur"],
    x: ["Juste : l'étape suivante est `kubectl auth can-i --list` pour connaître ses droits. D'où `automountServiceAccountToken: false` quand l'application n'appelle pas l'API.",
        "Faux : rien ici ne concerne l'utilisateur Linux.",
        "Faux : l'API a répondu avec l'identité.",
        "Faux : `whoami` dit qui on est, pas ce qu'on peut faire."],
    e: "Chaque ServiceAccount appartient aux groupes `system:serviceaccounts`, `system:serviceaccounts:<ns>` et `system:authenticated`.", p: "02-serviceaccounts-et-tokens" }
]});

/* ---------- 3.4 Authorization ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-3.4", qs: [
  { t: "yaml",
    q: "Ce Role a été écrit « pour débloquer » un outil. Quel est le problème ?",
    c: `apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: outil-promo
  namespace: cloudpizza
rules:
- apiGroups: ["*"]
  resources: ["*"]
  verbs: ["*"]`,
    o: ["Il donne tous les droits sur toutes les ressources du namespace, y compris lire les Secrets, créer des Pods et modifier le RBAC du namespace",
        "Aucun : un Role est limité à un namespace, donc sans danger",
        "Il donne les droits sur tout le cluster",
        "Il est invalide, les jokers `*` sont interdits"],
    x: ["Juste : c'est l'administration complète du namespace. Il faut lister les ressources et les verbes vraiment nécessaires.",
        "Faux : dans un namespace, il y a les Secrets de la prod et la possibilité de lancer des Pods privilégiés (selon Pod Security).",
        "Faux : un Role ne s'applique qu'à son namespace.",
        "Faux : les jokers sont autorisés… et dangereux."],
    e: "Moindre privilège : ressources, verbes et, si possible, `resourceNames` explicites.", p: "02-rbac-moindre-privilege" },
  { t: "yaml",
    q: "Pourquoi ce Role, qui ne parle pas de Secrets, est-il dangereux ?",
    c: `rules:
- apiGroups: ["rbac.authorization.k8s.io"]
  resources: ["rolebindings"]
  verbs: ["create"]
- apiGroups: ["rbac.authorization.k8s.io"]
  resources: ["clusterroles"]
  verbs: ["bind"]
  resourceNames: ["admin"]`,
    o: ["Il permet de créer un RoleBinding vers le ClusterRole `admin` (verbe `bind`) : son titulaire peut se donner les droits d'administration du namespace",
        "Il ne permet que de lire des RoleBindings",
        "Le verbe `bind` n'existe pas",
        "RBAC empêche toujours de se donner plus de droits qu'on n'en a, sans exception"],
    x: ["Juste : `bind` (et `escalate`) sont des verbes d'escalade de privilèges, à surveiller dans tout audit RBAC.",
        "Faux : `create` sur rolebindings permet d'en créer.",
        "Faux : `bind` et `escalate` sont des verbes spéciaux de RBAC.",
        "Faux : c'est la règle par défaut, et `bind` est justement l'exception qui la lève."],
    e: "Verbes sensibles : `bind`, `escalate`, `impersonate`, et `create` sur pods, `pods/exec`, `serviceaccounts/token`.", p: "02-rbac-moindre-privilege" }
]});

/* ---------- 3.5 Secrets ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-3.5", qs: [
  { t: "sortie", cl: "sh",
    q: "Malik peut lire ce Secret avec `kubectl get`. Que voit-il vraiment ?",
    c: `$ kubectl get secret postgres-secret -o jsonpath='{.data.password}'
UGl6ejQtTWFyZzNyaXRhIQ==
$ echo UGl6ejQtTWFyZzNyaXRhIQ== | base64 -d
Pizz4-Marg3rita!`,
    o: ["Le mot de passe en clair : base64 est un encodage, pas un chiffrement. Le droit `get` sur les Secrets suffit pour lire leur contenu",
        "Une empreinte du mot de passe, impossible à inverser",
        "Le mot de passe chiffré par etcd",
        "Rien d'utilisable sans la clé du cluster"],
    x: ["Juste : c'est pour cela que l'accès aux Secrets se limite strictement par RBAC (et que `list` est aussi dangereux que `get`).",
        "Faux : base64 se décode en une commande.",
        "Faux : le chiffrement au repos protège etcd, pas la réponse de l'API à un utilisateur autorisé.",
        "Faux : aucune clé n'est nécessaire pour décoder du base64."],
    e: "`list` sur les Secrets renvoie aussi leur contenu : c'est un droit de lecture complet.", p: "01-ce-que-protege-un-secret" },
  { t: "yaml",
    q: "Jade a activé cette configuration de chiffrement. Les nouveaux Secrets sont-ils chiffrés ?",
    c: `apiVersion: apiserver.config.k8s.io/v1
kind: EncryptionConfiguration
resources:
- resources: ["secrets"]
  providers:
  - identity: {}
  - aescbc:
      keys:
      - name: cle1
        secret: c2VjcmV0LWRlLTMyLW9jdGV0cy1wb3VyLWFlcy0yNTY=`,
    o: ["Non : le premier provider (`identity`) est utilisé pour écrire, et `identity` ne chiffre pas. `aescbc` ne sert qu'à relire",
        "Oui, avec AES-CBC", "Oui, avec les deux providers à la suite", "Non, car AES-CBC n'est pas supporté"],
    x: ["Juste : il faut mettre le provider de chiffrement **en premier**, et `identity` à la fin (pour relire les anciennes données non chiffrées).",
        "Faux : l'ordre compte : seul le premier écrit.",
        "Faux : un seul provider chiffre chaque écriture.",
        "Faux : il est supporté (même si KMS v2 ou `secretbox` sont recommandés). Et la clé est ici dans un fichier sur le node."],
    e: "Ordre des providers : le premier chiffre les écritures ; tous peuvent servir à relire.", p: "02-chiffrer-et-externaliser" }
]});

/* ---------- 3.1 Pod Security Standards ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-3.1", qs: [
  { t: "yaml",
    q: "Quel profil de Pod Security ce Pod respecte-t-il ?",
    c: `spec:
  containers:
  - name: rapports
    image: registry.cloudpizza.fr/rapports@sha256:0c3d81...
    securityContext:
      allowPrivilegeEscalation: false
      capabilities: { drop: ["ALL"] }
    # pas de runAsNonRoot, pas de seccompProfile, pas de hostPath, pas de privileged`,
    o: ["`baseline`, mais pas `restricted` (il manque `runAsNonRoot: true` et `seccompProfile`)",
        "`restricted`", "Aucun : il est privilégié", "`privileged` uniquement"],
    x: ["Juste : baseline interdit les réglages dangereux connus (privileged, hostPath, hostPID…). restricted impose en plus les bonnes pratiques : non root, seccomp, drop ALL, pas d'escalade.",
        "Faux : restricted exige `runAsNonRoot: true` et un profil seccomp `RuntimeDefault` ou `Localhost`.",
        "Faux : rien n'est privilégié ici.",
        "Faux : `privileged` est le profil sans restriction, que tout Pod respecte ; mais il respecte aussi baseline."],
    e: "privileged ⊃ baseline ⊃ restricted : chaque profil est plus strict que le précédent.", p: "01-les-trois-profils" }
]});

/* ---------- 3.2 Pod Security Admission ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-3.2", qs: [
  { t: "yaml",
    q: "Dans ce namespace, Malik crée un Pod conforme à baseline mais pas à restricted. Que se passe-t-il ?",
    c: `apiVersion: v1
kind: Namespace
metadata:
  name: recette
  labels:
    pod-security.kubernetes.io/enforce: baseline
    pod-security.kubernetes.io/warn: restricted
    pod-security.kubernetes.io/audit: restricted`,
    o: ["Le Pod est créé ; kubectl affiche un avertissement, et un événement est ajouté au journal d'audit",
        "Le Pod est refusé", "Le Pod est créé sans aucun message", "Le Pod est modifié pour devenir conforme à restricted"],
    x: ["Juste : c'est la façon recommandée de préparer le passage à restricted : on voit ce qui casserait, sans rien casser.",
        "Faux : seul `enforce` refuse, et il est en baseline.",
        "Faux : `warn` affiche un avertissement au client.",
        "Faux : Pod Security Admission ne modifie jamais un Pod (il ne fait que valider)."],
    e: "Trois modes indépendants : enforce (refuser), warn (avertir le client), audit (noter dans l'audit).", p: "01-pod-security-admission" },
  { t: "sortie", cl: "sh",
    q: "Que signifie cette sortie ?",
    c: `$ kubectl apply -f cuisine-deploy.yaml
Warning: would violate PodSecurity "restricted:latest": allowPrivilegeEscalation != false
(container "cuisine" must set securityContext.allowPrivilegeEscalation=false), seccompProfile
(pod or container "cuisine" must set securityContext.seccompProfile.type to "RuntimeDefault" or "Localhost")
deployment.apps/cuisine configured`,
    o: ["Le Deployment est accepté ; son template ne respecte pas restricted, et ses Pods seront refusés si le namespace applique `enforce: restricted`",
        "Le Deployment a été refusé",
        "Les Pods ont été corrigés automatiquement",
        "Le message vient du scheduler"],
    x: ["Juste : les modes warn et audit vérifient aussi les ressources de workload. C'est le signal d'alerte de l'enquête « La version qui n'arrive jamais ».",
        "Faux : « configured » : il a bien été appliqué.",
        "Faux : Pod Security Admission ne modifie rien.",
        "Faux : c'est un avertissement de l'admission, dans l'API server."],
    e: "`enforce` ne s'applique qu'aux Pods : un Deployment non conforme est accepté, mais ses Pods sont refusés.", p: "01-pod-security-admission" }
]});

/* ---------- 3.6 Isolation and Segmentation ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-3.6", qs: [
  { t: "sortie", cl: "sh",
    q: "Pourquoi ce Pod est-il refusé ?",
    c: `$ kubectl apply -f pod-test.yaml
Error from server (Forbidden): error when creating "pod-test.yaml": pods "test" is forbidden:
failed quota: plafond-cloudpizza: must specify limits.cpu for: test; limits.memory for: test;
requests.cpu for: test; requests.memory for: test`,
    o: ["Le namespace a un ResourceQuota sur le CPU et la mémoire : chaque Pod doit déclarer requests et limits (ou recevoir des valeurs par défaut d'un LimitRange)",
        "Le quota de Pods du namespace est atteint", "L'utilisateur n'a pas le droit de créer des Pods", "Le node manque de ressources"],
    x: ["Juste : sans valeurs, le quota ne peut pas compter. Un LimitRange avec `default` et `defaultRequest` évite ce refus.",
        "Faux : le message dirait « exceeded quota ».",
        "Faux : RBAC dirait « cannot create resource pods ».",
        "Faux : le placement n'a même pas commencé : c'est l'admission qui refuse."],
    e: "ResourceQuota = plafond par namespace ; LimitRange = valeurs par défaut et bornes par conteneur.", p: "02-quotas-et-nodes-dedies" },
  { t: "sortie", cl: "sh",
    q: "Que dit ce refus ?",
    c: `$ kubectl apply -n cloudpizza -f gros-calcul.yaml     # limits : cpu 1, memory 1Gi
Error from server (Forbidden): pods "gros-calcul" is forbidden: exceeded quota: plafond-cloudpizza,
requested: limits.memory=1Gi, used: limits.memory=47744Mi, limited: limits.memory=48Gi`,
    o: ["La somme des limits mémoire du namespace dépasserait le plafond de 48 Gi : le Pod est refusé",
        "Le node n'a pas 1 Gi de libre", "Le Pod consomme trop de mémoire en ce moment", "La limit d'un Pod ne peut pas dépasser 1 Gi"],
    x: ["Juste : le quota compte ce qui est **déclaré**, au moment de la création. C'est ce qui aurait plafonné le mineur du prologue.",
        "Faux : ce serait un Pod Pending avec « Insufficient memory ».",
        "Faux : le Pod n'existe pas encore ; c'est la déclaration qui est comptée.",
        "Faux : ce serait une règle de LimitRange (`max`), avec un autre message."],
    e: "`kubectl describe quota` montre l'utilisé et le plafond pour chaque ressource.", p: "02-quotas-et-nodes-dedies" }
]});

/* ---------- 3.8 Network Policy ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-3.8", qs: [
  { t: "yaml",
    q: "Qui cette règle d'entrée autorise-t-elle ?",
    c: `ingress:
- from:
  - namespaceSelector:
      matchLabels: { kubernetes.io/metadata.name: infra }
  - podSelector:
      matchLabels: { app: front }`,
    o: ["Tous les Pods du namespace `infra`, **ou** les Pods `app: front` du namespace de la politique",
        "Seulement les Pods `app: front` du namespace `infra`",
        "Personne : les deux sélecteurs s'annulent",
        "Tous les Pods du cluster"],
    x: ["Juste : deux éléments de liste (deux tirets) = deux sources autorisées, combinées en OU.",
        "Faux : ce serait le cas si `podSelector` était dans le **même** élément que `namespaceSelector` (sans tiret devant), ce qui donne un ET.",
        "Faux : les sources s'additionnent.",
        "Faux : chaque source est limitée par son sélecteur."],
    e: "Un tiret de plus ou de moins change tout : c'est le piège n° 1 des NetworkPolicies.", p: "02-selecteurs-et-pieges" },
  { t: "yaml",
    q: "Que fait cette politique ?",
    c: `apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: rien-n-entre
  namespace: cloudpizza
spec:
  podSelector: {}
  policyTypes: ["Ingress"]`,
    o: ["Elle bloque tout le trafic **entrant** vers tous les Pods du namespace ; le trafic sortant reste libre",
        "Elle bloque tout, en entrée comme en sortie",
        "Elle n'a aucun effet, car il n'y a pas de règle",
        "Elle autorise tout le trafic entrant"],
    x: ["Juste : `podSelector: {}` = tous les Pods ; `Ingress` sans aucune règle `ingress` = rien n'est autorisé à entrer.",
        "Faux : pour la sortie, il faudrait aussi `Egress` dans `policyTypes`.",
        "Faux : l'absence de règle est justement ce qui bloque.",
        "Faux : il faudrait une règle `ingress: [{}]` pour tout autoriser."],
    e: "Un default-deny complet : `podSelector: {}` et `policyTypes: [\"Ingress\", \"Egress\"]`.", p: "01-default-deny-ingress-egress" },
  { t: "sortie", cl: "sh",
    q: "La politique `default-deny` est bien en place, et pourtant ce test passe. Cause la plus probable ?",
    c: `$ kubectl get netpol -n recette
NAME           POD-SELECTOR   AGE
default-deny   <none>         2d
$ kubectl -n recette exec deploy/front -- nc -zv postgres 5432
postgres (10.244.1.12:5432) open
$ kubectl get pods -n kube-system -l app=flannel
NAME                READY   STATUS    RESTARTS   AGE
kube-flannel-ds-…   1/1     Running   0          60d`,
    o: ["Le CNI (Flannel) n'applique pas les NetworkPolicies : elles sont acceptées par l'API, mais personne ne les met en œuvre",
        "La politique ne s'applique qu'après redémarrage des Pods",
        "postgres est dans un autre namespace",
        "`nc` contourne les NetworkPolicies"],
    x: ["Juste : il faut un CNI qui gère les NetworkPolicies (Calico, Cilium…). C'est un piège silencieux : aucune erreur nulle part.",
        "Faux : les règles s'appliquent aux connexions en cours et aux nouvelles, sans redémarrage.",
        "Faux : le nom court `postgres` se résout dans `recette` : il est dans le même namespace.",
        "Faux : le filtrage se fait au niveau réseau, quel que soit l'outil."],
    e: "Une NetworkPolicy n'est qu'une demande : c'est le plugin réseau qui l'applique (ou pas).", p: "01-default-deny-ingress-egress" }
]});

/* ---------- 3.7 Audit Logging ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-3.7", qs: [
  { t: "sortie", cl: "txt",
    q: "Que raconte cet événement d'audit ?",
    c: `{ "kind": "Event", "level": "RequestResponse", "stage": "ResponseStarted",
  "verb": "create",
  "user": { "username": "malik@cloudpizza.fr", "groups": ["devs", "system:authenticated"] },
  "sourceIPs": ["10.0.4.17"],
  "objectRef": { "resource": "pods", "subresource": "exec", "namespace": "cloudpizza", "name": "paiement-8f4c…" },
  "requestURI": "/api/v1/namespaces/cloudpizza/pods/paiement-8f4c…/exec?command=sh&container=paiement&stdin=true&tty=true",
  "responseStatus": { "code": 101 },
  "requestReceivedTimestamp": "2026-11-18T23:41:07Z" }`,
    o: ["Malik a ouvert un shell interactif dans un Pod de paiement de la prod, depuis l'IP 10.0.4.17, à 23 h 41 (UTC), et la connexion a été acceptée",
        "Malik a créé un nouveau Pod de paiement",
        "La requête a été refusée",
        "Le journal contient ce que Malik a tapé dans le shell"],
    x: ["Juste : sous-ressource `exec`, `command=sh`, `tty=true`, et 101 = connexion ouverte (changement de protocole).",
        "Faux : la sous-ressource `exec` désigne une commande dans un Pod existant.",
        "Faux : un refus aurait un code 403.",
        "Faux : l'audit enregistre la requête vers l'API, pas ce qui se passe ensuite dans le shell (c'est le rôle d'outils comme Falco)."],
    e: "Qui, quoi, où, quand, depuis où, avec quel résultat : c'est le contenu d'un événement d'audit.", p: "01-politique-d-audit" },
  { t: "yaml",
    q: "Inès découvre que le journal d'audit est vide. Pourquoi, avec cette politique ?",
    c: `apiVersion: audit.k8s.io/v1
kind: Policy
rules:
- level: None
- level: Metadata
  resources:
  - group: ""
    resources: ["secrets"]
- level: RequestResponse
  resources:
  - group: ""
    resources: ["pods/exec"]`,
    o: ["La première règle (`level: None`, sans aucun filtre) correspond à toutes les requêtes ; comme la première règle qui correspond gagne, rien n'est jamais enregistré",
        "Le niveau Metadata n'écrit rien",
        "Il manque `omitStages`",
        "Les règles sont appliquées de la dernière à la première"],
    x: ["Juste : la règle « attrape-tout » doit être placée **en dernier**.",
        "Faux : Metadata enregistre qui a fait quoi, sans le contenu.",
        "Faux : `omitStages` est facultatif ; il réduit le volume.",
        "Faux : elles sont évaluées dans l'ordre, et la première qui correspond gagne."],
    e: "Une politique d'audit se lit de haut en bas ; l'ordre est aussi important que dans un pare-feu.", p: "01-politique-d-audit" }
]});

/* ---------- 4.4 Malicious Code Execution ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-4.4", qs: [
  { t: "sortie", cl: "sh",
    q: "Vendredi 21 h 40 (le prologue). Quels indices de cette sortie montrent qu'il s'agit d'un Pod malveillant ?",
    k: 2,
    c: `$ kubectl top pods -n cloudpizza --sort-by=cpu | head -3
NAME                  CPU(cores)   MEMORY(bytes)
kube-metrics-agent    16012m       2210Mi
commandes-5c8d…       240m         301Mi
$ kubectl get pod kube-metrics-agent -n cloudpizza -o jsonpath='{.spec.containers[0].image}'
docker.io/kubemetrics/agent:latest`,
    o: ["Une consommation CPU énorme (16 cœurs) et inhabituelle", "Une image qui ne vient pas du registre de l'entreprise, avec le tag `latest`",
        "Le nom contient « kube »", "La mémoire est inférieure à 4 Gi"],
    x: ["Juste : typique d'un mineur de cryptomonnaie.",
        "Juste : CloudPizza n'utilise que `registry.cloudpizza.fr`, épinglé par digest.",
        "Faux : un nom qui imite un composant du système est une ruse ; le nom seul ne prouve rien.",
        "Faux : la mémoire n'est pas l'indice ici."],
    e: "Ce qui aurait empêché ce Pod : RBAC (pas de création de Pods), politique d'images, quotas, Pod Security.", p: "01-code-malveillant" }
]});

/* ---------- 4.7 Privilege Escalation ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-4.7", qs: [
  { t: "sortie", cl: "sh",
    q: "Ces deux résultats, ensemble, permettent quoi à un attaquant qui contrôle ce ServiceAccount ?",
    c: `$ kubectl auth can-i create pods -n outils --as=system:serviceaccount:outils:ci
yes
$ kubectl get ns outils --show-labels
NAME     STATUS   AGE   LABELS
outils   Active   90d   kubernetes.io/metadata.name=outils,pod-security.kubernetes.io/enforce=privileged`,
    o: ["Créer un Pod privilégié qui monte le système de fichiers d'un node, et devenir root sur cette machine",
        "Seulement lire les logs des Pods", "Rien, car le namespace `outils` est isolé", "Modifier le RBAC du cluster directement"],
    x: ["Juste : droit de créer des Pods + namespace sans restriction Pod Security = escalade vers le node, puis vers le reste (jetons des autres Pods du node).",
        "Faux : `create pods` va bien au-delà.",
        "Faux : un namespace n'isole pas les nodes ; le Pod peut tourner sur n'importe lequel.",
        "Faux : pas directement, mais depuis le node on peut récupérer des identifiants plus puissants."],
    e: "`create pods` est un droit très puissant si Pod Security ne limite pas ce que contiennent ces Pods.", p: "01-escalade-de-privileges" }
]});

/* ---------- 4.2 Persistence ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-4.2", qs: [
  { t: "sortie", cl: "sh",
    q: "Jade supprime ce Pod, et il réapparaît aussitôt. Pourquoi ?",
    c: `$ kubectl get pods -n kube-system | grep metrics
kube-metrics-w2   1/1   Running   0   3d
$ kubectl delete pod kube-metrics-w2 -n kube-system
pod "kube-metrics-w2" deleted
$ kubectl get pods -n kube-system | grep metrics
kube-metrics-w2   1/1   Running   0   2s
$ ssh w2 ls /etc/kubernetes/manifests
kube-metrics.yaml`,
    o: ["C'est un static Pod : le kubelet de `w2` le lance depuis un fichier de `/etc/kubernetes/manifests`. Il faut supprimer le fichier sur le node",
        "Un Deployment le recrée", "Un DaemonSet le recrée", "L'API server garde une copie dans etcd"],
    x: ["Juste : ce qu'on voit dans l'API n'est qu'un « mirror Pod » (suffixe = nom du node). C'est l'étape ⑤ (persistance) du prologue.",
        "Faux : le nom n'a pas le suffixe aléatoire d'un Pod de Deployment.",
        "Faux : il n'existe que sur un node, et le fichier sur le disque explique tout.",
        "Faux : etcd ne recrée rien ; c'est le kubelet qui relance le Pod."],
    e: "Les static Pods échappent à l'admission et au RBAC : surveiller ce dossier (Falco, contrôle d'intégrité des fichiers).", p: "01-persistance" }
]});

/* ---------- 4.5 Attacker on the Network ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-4.5", qs: [
  { t: "sortie", cl: "sh",
    q: "Depuis le conteneur compromis de `livraison`, l'attaquant lance ces tests. Qu'en conclut-il ?",
    c: `$ nc -zv postgres-0.postgres 5432
postgres-0.postgres (10.244.1.12:5432) open
$ nc -zv redis 6379
redis (10.244.2.40:6379) open
$ nc -zv kube-dns.kube-system 53
kube-dns.kube-system (10.96.0.10:53) open`,
    o: ["Le réseau est plat : aucune NetworkPolicy ne l'empêche de joindre directement la base et le cache, alors que `livraison` n'en a pas besoin",
        "Le réseau est correctement segmenté",
        "Il ne peut rien faire sans mot de passe",
        "Seul le DNS est ouvert"],
    x: ["Juste : c'est l'étape ⑥ du prologue. Avec le mot de passe volé à l'étape ③, la base est à lui.",
        "Faux : tout est joignable.",
        "Faux : il a justement volé le mot de passe de la base dans les Secrets. Et redis n'a souvent pas de mot de passe.",
        "Faux : les trois tests réussissent."],
    e: "Par défaut, tout Pod joint tout Pod. On segmente avec un default-deny puis des autorisations ciblées.", p: "01-attaquant-sur-le-reseau" }
]});

/* ---------- 4.6 Access to Sensitive Data ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-4.6", qs: [
  { t: "sortie", cl: "sh",
    q: "Un attaquant a un shell dans le conteneur `paiement`. Que montre cette commande ?",
    c: `$ cat /proc/1/environ | tr '\\0' '\\n' | grep -i -E "key|pass"
BANQUE_API_KEY=sk_live_51Hc…`,
    o: ["Les variables d'environnement du processus principal, et donc les secrets injectés par `envFrom: secretRef`, se lisent en une commande",
        "Rien : `/proc` est vide dans un conteneur",
        "Les variables d'environnement sont chiffrées par Kubernetes",
        "Il faut être root sur le node pour voir cela"],
    x: ["Juste : un secret en variable d'environnement se retrouve aussi dans les dumps de crash et les outils de diagnostic. Un fichier monté (lu au besoin) est un peu plus discret, et un coffre avec des identifiants courts limite la casse.",
        "Faux : `/proc` existe et montre les processus du conteneur.",
        "Faux : la valeur est en clair dans le processus.",
        "Faux : dans le même conteneur, avec le même utilisateur, c'est lisible."],
    e: "Un secret présent dans un conteneur est lisible par quiconque contrôle ce conteneur. La vraie défense : limiter qui peut y entrer, et ce que le secret permet.", p: "01-donnees-sensibles" }
]});

/* ---------- 4.3 Denial of Service ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-4.3", qs: [
  { t: "sortie", cl: "sh",
    q: "Qu'est-ce qui a permis à ce Pod d'affamer les autres services du node ?",
    c: `$ kubectl describe node w2 | grep -A6 "Non-terminated Pods"
  Namespace    Name                  CPU Requests  CPU Limits  Memory Requests  Memory Limits
  cloudpizza   kube-metrics-agent    0 (0%)        0 (0%)      0 (0%)           0 (0%)
  cloudpizza   commandes-5c8d…       250m (3%)     1 (12%)     256Mi (1%)       512Mi (3%)
  cloudpizza   livraison-4a…         100m (1%)     0 (0%)      256Mi (1%)       256Mi (1%)`,
    o: ["Il n'a ni requests ni limits : il est BestEffort et peut consommer tout le CPU libre du node",
        "Il a trop de requests", "Il est dans le namespace `cloudpizza`", "Le node a trop de Pods"],
    x: ["Juste : sans limit CPU, rien ne plafonne sa consommation. Un ResourceQuota et un LimitRange auraient imposé des valeurs.",
        "Faux : toutes ses requests valent 0.",
        "Faux : le namespace ne change rien ici (sinon par les quotas qu'on y applique).",
        "Faux : il n'y en a que trois."],
    e: "Le CPU au-delà des requests est partagé ; une limit CPU plafonne un conteneur (throttling).", p: "01-deni-de-service" }
]});

/* ---------- 5.1 Supply Chain Security ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-5.1", qs: [
  { t: "sortie", cl: "sh",
    q: "Que prouve cette vérification ?",
    c: `$ cosign verify registry.cloudpizza.fr/commandes@sha256:7d10aa92… \\
    --certificate-identity=https://git.cloudpizza.fr/plateforme/ci/.gitlab-ci.yml@refs/heads/main \\
    --certificate-oidc-issuer=https://git.cloudpizza.fr
Verification for registry.cloudpizza.fr/commandes@sha256:7d10aa92… --
The following checks were performed on each of these signatures:
  - The cosign claims were validated
  - Existence of the claims in the transparency log was verified offline
  - The code-signing certificate was verified using trusted certificate authority certificates`,
    o: ["Cette image exacte (ce digest) a été signée par la CI de CloudPizza, sur la branche main, et la signature est inscrite dans un journal de transparence",
        "L'image ne contient aucune vulnérabilité",
        "L'image a été construite à partir du code relu par Sofia",
        "L'image est chiffrée"],
    x: ["Juste : signature sans clé (keyless) : l'identité OIDC de la CI est dans le certificat, et Rekor garde la trace publique de la signature.",
        "Faux : la signature prouve l'origine, pas l'absence de failles (c'est le rôle du scan).",
        "Faux : elle prouve qui a signé, pas ce qui a été relu. Pour cela, il faut des attestations de provenance (SLSA) et des règles sur la branche.",
        "Faux : la signature ne chiffre rien."],
    e: "Vérifier l'identité attendue (`--certificate-identity`) est indispensable : sinon, n'importe quelle signature valide passerait.", p: "02-signer-et-attester" },
  { t: "yaml", cl: "txt", cf: "livraison/requirements.txt",
    q: "Que repères-tu dans ce fichier de dépendances ?",
    c: `flask==3.0.3
reqeusts==2.31.0
gunicorn==22.0.0
geopy>=2.0`,
    o: ["`reqeusts` : une faute de frappe qui ressemble à `requests`, signe possible de typosquatting (paquet malveillant)",
        "`flask` est épinglé, c'est dangereux",
        "`gunicorn` est un serveur web interdit en production",
        "Rien d'anormal"],
    x: ["Juste : un attaquant publie un paquet avec un nom presque identique, en espérant une faute de frappe. Vérifier, et utiliser un dépôt de paquets de confiance (miroir).",
        "Faux : épingler les versions est une bonne pratique. C'est plutôt `geopy>=2.0` (non épinglé) qui mérite attention.",
        "Faux : gunicorn est un serveur d'applications Python courant.",
        "Faux : voir la première option."],
    e: "Dépendances : versions épinglées, empreintes (hash), dépôt de confiance, SBOM et scan.", p: "01-attaques-de-la-supply-chain" }
]});

/* ---------- 5.7 Admission Control ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-5.7", qs: [
  { t: "yaml",
    q: "Comment un attaquant peut-il contourner cette politique d'images ?",
    c: `validations:
- expression: "object.spec.containers.all(c, c.image.startsWith('registry.cloudpizza.fr/'))"
  message: "Images autorisées : registry.cloudpizza.fr uniquement."`,
    o: ["En plaçant son image dans un `initContainers` (ou un conteneur éphémère) : seuls les `containers` sont vérifiés",
        "C'est impossible, l'expression couvre tout le Pod",
        "En utilisant le tag `latest`",
        "En créant le Pod avec kubectl plutôt qu'avec un Deployment"],
    x: ["Juste : une politique complète vérifie `containers`, `initContainers` et `ephemeralContainers`.",
        "Faux : `object.spec.containers` ne contient que les conteneurs principaux.",
        "Faux : le préfixe du registre est vérifié, pas le tag.",
        "Faux : l'admission s'applique à toutes les créations de Pods."],
    e: "Une politique d'admission se teste aussi en cherchant comment la contourner.", p: "02-validatingadmissionpolicy-et-images" },
  { t: "yaml",
    q: "Le service du webhook de vérification de signatures tombe en panne. Que se passe-t-il avec cette configuration ?",
    c: `apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingWebhookConfiguration
metadata:
  name: verif-signatures
webhooks:
- name: verif.cloudpizza.fr
  failurePolicy: Ignore
  timeoutSeconds: 5
  rules:
  - operations: ["CREATE", "UPDATE"]
    apiGroups: [""]
    apiVersions: ["v1"]
    resources: ["pods"]`,
    o: ["Les Pods sont acceptés sans vérification (« fail open ») : une image non signée passerait pendant la panne",
        "Tous les Pods sont refusés",
        "L'API server attend que le webhook revienne",
        "Le webhook est appelé uniquement pour les Pods de kube-system"],
    x: ["Juste : avec `failurePolicy: Fail`, on refuserait les Pods (plus sûr, mais un webhook en panne bloque les déploiements). Il faut un webhook hautement disponible.",
        "Faux : ce serait le comportement de `Fail`.",
        "Faux : il attend au plus `timeoutSeconds`, puis applique `failurePolicy`.",
        "Faux : la règle vise tous les Pods ; on exclut souvent kube-system avec un `namespaceSelector`."],
    e: "Compromis sécurité contre disponibilité : Fail (fermé) ou Ignore (ouvert).", p: "01-webhooks-et-moteurs-de-politiques" }
]});

/* ---------- 5.5 PKI ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-5.5", qs: [
  { t: "yaml",
    q: "Que demande ce CertificateSigningRequest ?",
    c: `apiVersion: certificates.k8s.io/v1
kind: CertificateSigningRequest
metadata:
  name: sofia
spec:
  request: LS0tLS1CRUdJTi…        # CSR PEM : CN=sofia, O=sre
  signerName: kubernetes.io/kube-apiserver-client
  expirationSeconds: 86400
  usages: ["client auth"]`,
    o: ["Un certificat client pour l'API server, au nom de `sofia` dans le groupe `sre`, valable 24 h, s'il est approuvé",
        "Un certificat serveur pour un Ingress",
        "Un certificat qui donne automatiquement les droits d'administration",
        "Un certificat pour etcd"],
    x: ["Juste : un admin l'approuve (`kubectl certificate approve sofia`). Les droits viendront ensuite des bindings RBAC visant `sofia` ou `sre`.",
        "Faux : le signer `kube-apiserver-client` et l'usage `client auth` indiquent un certificat client.",
        "Faux : les droits dépendent de RBAC (sauf groupe `system:masters`).",
        "Faux : etcd a sa propre CA, que ce signer n'utilise pas."],
    e: "Un certificat client ne se révoque pas : on préfère des durées courtes (`expirationSeconds`).", p: "02-cycle-de-vie-des-certificats" }
]});

/* ---------- 5.6 Connectivity ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-5.6", qs: [
  { t: "sortie", cl: "sh",
    q: "Inès scanne l'adresse publique du cluster depuis Internet. Que faut-il corriger en priorité ?",
    c: `$ nmap -Pn -p 22,2379,6443,10250 203.0.113.10
PORT      STATE    SERVICE
22/tcp    filtered ssh
2379/tcp  open     etcd-client
6443/tcp  open     sun-sr-https
10250/tcp open     unknown`,
    o: ["etcd (2379) et le kubelet (10250) sont joignables depuis Internet : ils doivent être fermés au pare-feu, et l'API server (6443) limité aux réseaux autorisés",
        "Le SSH filtré : il faut l'ouvrir",
        "Rien : chaque service a sa propre authentification",
        "Seulement changer les numéros de port"],
    x: ["Juste : réduire l'exposition réseau du control plane et des nodes est la première couche de défense.",
        "Faux : un SSH filtré depuis Internet est une bonne chose.",
        "Faux : la défense en profondeur ne repose pas sur une seule couche ; une erreur de configuration (accès anonyme…) suffirait.",
        "Faux : un scan trouve n'importe quel port ; ce n'est pas une protection."],
    e: "Seul ce qui doit être public l'est (souvent uniquement l'Ingress ou la Gateway).", p: "01-les-chemins-reseau-du-cluster" }
]});

/* ---------- 5.4 Service Mesh ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-5.4", qs: [
  { t: "yaml",
    q: "Avec cette configuration Istio, que se passe-t-il si un Pod sans sidecar envoie une requête en clair à `paiement` ?",
    c: `apiVersion: security.istio.io/v1
kind: PeerAuthentication
metadata:
  name: defaut
  namespace: cloudpizza
spec:
  mtls:
    mode: PERMISSIVE`,
    o: ["Elle est acceptée : PERMISSIVE accepte à la fois le mTLS et le trafic en clair",
        "Elle est refusée",
        "Elle est chiffrée automatiquement en route",
        "Elle est redirigée vers un autre service"],
    x: ["Juste : PERMISSIVE sert pendant la migration ; ensuite on passe en `STRICT`, qui refuse tout ce qui n'est pas en mTLS.",
        "Faux : ce serait le cas en mode `STRICT`.",
        "Faux : le client sans sidecar n'a aucun moyen de chiffrer.",
        "Faux : PeerAuthentication ne fait pas de routage."],
    e: "mTLS : chiffrement + identité des deux côtés. STRICT est l'objectif.", p: "01-mtls-et-identites" },
  { t: "yaml",
    q: "Qui peut appeler `paiement` avec cette politique (mTLS STRICT activé) ?",
    c: `apiVersion: security.istio.io/v1
kind: AuthorizationPolicy
metadata:
  name: paiement
  namespace: cloudpizza
spec:
  selector:
    matchLabels: { app: paiement }
  action: ALLOW
  rules:
  - from:
    - source:
        principals: ["cluster.local/ns/cloudpizza/sa/commandes"]
    to:
    - operation:
        methods: ["POST"]
        paths: ["/api/v2/paiements"]`,
    o: ["Seulement les Pods qui s'exécutent avec le ServiceAccount `commandes`, en POST sur `/api/v2/paiements`",
        "Tous les Pods avec le label `app: commandes`",
        "Tous les Pods du namespace",
        "N'importe qui, l'action étant ALLOW"],
    x: ["Juste : l'identité vient du certificat mTLS (SPIFFE), émis selon le ServiceAccount : plus fiable qu'une adresse IP ou un label.",
        "Faux : ce sont les ServiceAccounts qui comptent, pas les labels.",
        "Faux : une seule identité est autorisée.",
        "Faux : dès qu'une politique ALLOW vise un workload, tout ce qu'elle n'autorise pas est refusé."],
    e: "Contrairement à une NetworkPolicy (IP et ports), le mesh filtre sur l'identité et le contenu HTTP.", p: "01-mtls-et-identites" }
]});

/* ---------- 5.3 Observability ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-5.3", qs: [
  { t: "yaml", cf: "regles-cloudpizza.yaml (Falco)",
    q: "Que détecte cette règle Falco ?",
    c: `- rule: Shell dans un conteneur de prod
  desc: un shell est lancé dans un conteneur du namespace cloudpizza
  condition: >
    spawned_process and container
    and proc.name in (shell_binaries)
    and k8s.ns.name = "cloudpizza"
  output: "Shell lancé (user=%user.name cmd=%proc.cmdline pod=%k8s.pod.name parent=%proc.pname)"
  priority: WARNING`,
    o: ["Le lancement d'un shell (sh, bash…) dans un conteneur du namespace `cloudpizza`, qu'il vienne d'un `kubectl exec` ou d'une attaque",
        "Toute connexion réseau sortante",
        "La création d'un Pod dans `cloudpizza`",
        "Les requêtes vers l'API server"],
    x: ["Juste : Falco observe les appels système (ici `execve`). Le champ `parent` aide ensuite à distinguer un humain d'une exécution de code à distance.",
        "Faux : il faudrait une condition sur les connexions (`evt.type = connect`).",
        "Faux : c'est un événement de l'API, visible dans le journal d'audit.",
        "Faux : idem ; Falco peut aussi lire l'audit avec un plugin, mais ce n'est pas cette règle."],
    e: "Audit = ce qui passe par l'API ; Falco = ce qui se passe dans les nodes et les conteneurs.", p: "01-detecter-a-l-execution" }
]});

/* ---------- 6.3 Supply Chain Compliance ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-6.3", qs: [
  { t: "sortie", cl: "txt",
    q: "Une alerte annonce une faille critique dans `log4j-core` (versions 2.0 à 2.14.1). Que dit ce SBOM de l'image `rapports` ?",
    c: `{ "bomFormat": "CycloneDX", "specVersion": "1.6",
  "metadata": { "component": { "name": "registry.cloudpizza.fr/rapports", "version": "2.0" } },
  "components": [
    { "type": "library", "name": "jackson-databind", "version": "2.17.1", "purl": "pkg:maven/com.fasterxml.jackson.core/jackson-databind@2.17.1" },
    { "type": "library", "name": "log4j-core",       "version": "2.14.1", "purl": "pkg:maven/org.apache.logging.log4j/log4j-core@2.14.1" },
    { "type": "library", "name": "slf4j-api",        "version": "2.0.13", "purl": "pkg:maven/org.slf4j/slf4j-api@2.0.13" } ] }`,
    o: ["L'image `rapports:2.0` contient `log4j-core` 2.14.1 : elle est concernée et doit être reconstruite en priorité",
        "L'image n'est pas concernée, car elle utilise slf4j",
        "Un SBOM ne permet pas de répondre : il faut relancer un scan complet",
        "Seuls les conteneurs en cours d'exécution sont concernés"],
    x: ["Juste : c'est l'intérêt du SBOM : répondre en quelques minutes à « sommes-nous concernés ? », sur toutes les images.",
        "Faux : slf4j est une interface ; la bibliothèque vulnérable est bien présente.",
        "Faux : le SBOM liste justement les composants et leurs versions.",
        "Faux : l'image elle-même est concernée, où qu'elle soit (registre, sauvegardes, futurs déploiements)."],
    e: "SBOM : formats SPDX ou CycloneDX ; le `purl` identifie précisément chaque paquet.", p: "01-sbom-et-slsa" }
]});

/* ---------- 6.4 Automation and Tooling ---------- */
(window.KQB = window.KQB || []).push({ bank: "kcsa-6.4", qs: [
  { t: "sortie", cl: "txt",
    q: "Quel outil produit ce genre de rapport, et que mesure-t-il ?",
    c: `[INFO] 1 Control Plane Security Configuration
[INFO] 1.2 API Server
[FAIL] 1.2.1 Ensure that the --anonymous-auth argument is set to false (Manual)
[PASS] 1.2.2 Ensure that the --token-auth-file parameter is not set (Automated)
[FAIL] 1.2.16 Ensure that the --audit-log-path argument is set (Automated)
== Summary master ==
41 checks PASS
11 checks FAIL
12 checks WARN`,
    o: ["kube-bench : il compare la configuration des composants du cluster au CIS Kubernetes Benchmark",
        "Trivy : il scanne les images",
        "Falco : il détecte les comportements anormaux",
        "cosign : il vérifie les signatures"],
    x: ["Juste : chaque ligne est un contrôle numéroté du référentiel CIS, avec son statut. À lancer régulièrement (par exemple dans un Job).",
        "Faux : un rapport Trivy liste des CVE par paquet (même si Trivy sait aussi faire des contrôles de configuration).",
        "Faux : Falco produit des alertes en temps réel, pas un rapport de conformité.",
        "Faux : cosign ne fait que signer et vérifier."],
    e: "CIS Benchmark = référentiel de configuration ; kube-bench = l'outil qui le vérifie.", p: "01-la-boite-a-outils" }
]});
