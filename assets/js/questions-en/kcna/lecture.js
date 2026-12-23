/* KCNA · Reading workshop — English version of questions/kcna/lecture.js (same order).
   Questions with a manifest (t: "yaml") or a command output (t: "sortie"). c = block shown under the question, cl = language.
   The first k options are correct; x = one explanation per option. Commands and outputs are left as is. */

/* ---------- 1.4 Containerization ---------- */
(window.KQB_EN = window.KQB_EN || []).push({ bank: "kcna-1.4", qs: [
  { t: "yaml", cl: "txt", cf: "commandes/Dockerfile",
    q: "Malik complains: every one-line code change reruns the full dependency installation (4 minutes). Why?",
    c: `FROM python:3.12-slim
WORKDIR /app
COPY . .
RUN pip install -r requirements.txt
CMD ["python", "serveur.py"]`,
    o: ["`COPY . .` copies all the code before `RUN pip install`: the slightest change invalidates the cache for this layer and every following one",
        "The `slim` image keeps no cache between two builds",
        "`WORKDIR` clears the cache on every build",
        "`CMD` forces every layer to be rebuilt"],
    x: ["Correct: you should first copy `requirements.txt` alone, run `pip install`, then copy the rest of the code. The dependency layer then stays cached.",
        "Wrong: the build cache doesn't depend on the chosen base image.",
        "Wrong: `WORKDIR` just creates the working directory, with no effect on the cache.",
        "Wrong: `CMD` only defines the startup command (metadata)."],
    e: "Each instruction creates a layer. If a layer changes, all the following ones are rebuilt: put what changes least often first." },
  { t: "sortie", cl: "sh",
    q: "What is missing for this Pod to start?",
    c: `$ kubectl describe pod rapports-28911… | tail -3
  Warning  Failed   kubelet  Failed to pull image "registry.cloudpizza.fr/rapports:2.0":
           failed to authorize: failed to fetch oauth token: unexpected status: 401 Unauthorized
  Warning  Failed   kubelet  Error: ErrImagePull`,
    o: ["Credentials for the private registry: an `imagePullSecret` in the Pod (or its ServiceAccount)",
        "The `2.0` tag doesn't exist in the registry",
        "The node has run out of disk space",
        "The container runtime is stopped"],
    x: ["Correct: 401 Unauthorized = the registry requires authentication that the kubelet didn't provide.",
        "Wrong: a missing tag would give `manifest unknown` or `not found`.",
        "Wrong: you would get a write error or an eviction, not a 401.",
        "Wrong: it is precisely the runtime (through the kubelet) that contacted the registry and got the response."],
    e: "\"unauthorized\" = missing or wrong credentials; \"manifest unknown\" = image or tag not found." },
  { t: "yaml",
    q: "Which image will the kubelet actually download?",
    c: `containers:
- name: cuisine
  image: registry.cloudpizza.fr/cuisine:1.4@sha256:e02b3f41...`,
    o: ["The one matching the digest `sha256:e02b3f41...`, wherever the 1.4 tag points",
        "The one matching the 1.4 tag; the digest is just a comment",
        "The latest version (`latest`), because there are two references",
        "None: a reference with both a tag and a digest is rejected"],
    x: ["Correct: when a digest is present, it is what counts. The tag is only informative, for humans.",
        "Wrong: it is the other way around.",
        "Wrong: `latest` is only used when neither a tag nor a digest is given.",
        "Wrong: the `name:tag@digest` form is valid."],
    e: "A digest designates a precise, immutable content; a tag can be moved to another image." }
]});

/* ---------- 1.1 Core Concepts ---------- */
(window.KQB_EN = window.KQB_EN || []).push({ bank: "kcna-1.1", qs: [
  { t: "yaml",
    q: "What happens when you apply this manifest?",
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
    o: ["The API server rejects it: the selector (`app: front`) doesn't match the template's labels (`app: site`)",
        "The Deployment is created, but no Pod appears",
        "The Deployment creates Pods in a loop, without ever recognizing them",
        "Kubernetes fixes the selector automatically"],
    x: ["Correct: for a Deployment, validation requires the `selector` to select the template's labels (\"selector does not match template labels\").",
        "Wrong: validation happens before creation; nothing is created.",
        "Wrong: that is exactly what validation prevents.",
        "Wrong: Kubernetes never rewrites an invalid manifest."],
    e: "A Deployment's selector must match its template's labels, otherwise it couldn't find its own Pods." },
  { t: "sortie", cl: "sh",
    q: "Why are there two ReplicaSets for a single Deployment?",
    c: `$ kubectl get rs -l app=commandes
NAME                   DESIRED   CURRENT   READY   AGE
commandes-6f9b8c7d4    0         0         0       12d
commandes-7c5d9f8b6    3         3         3       2h`,
    o: ["An update happened 2 hours ago: the old ReplicaSet is kept at 0 replicas to allow a rollback",
        "The first ReplicaSet is broken and must be deleted by hand",
        "The Deployment was created twice",
        "One ReplicaSet is for the Pods, the other for the Services"],
    x: ["Correct: each version of the template creates a ReplicaSet. Old ones stay (at 0) in the history, which makes `kubectl rollout undo` possible.",
        "Wrong: it is normal, at 0 replicas. How many are kept depends on `revisionHistoryLimit` (10 by default).",
        "Wrong: a Deployment's name is unique within a namespace.",
        "Wrong: ReplicaSets only manage Pods."],
    e: "Rolling update = the new ReplicaSet scales up while the old one scales down. The old one is kept for rollback." },
  { t: "sortie", cl: "sh",
    q: "What happened to this migration Job?",
    c: `$ kubectl get job,pods -l job-name=migration-v2-3
NAME                       STATUS   COMPLETIONS   DURATION   AGE
job.batch/migration-v2-3   Failed   0/1           4m         4m

NAME                       READY   STATUS   RESTARTS   AGE
migration-v2-3-7xk2p       0/1     Error    0          4m
migration-v2-3-q8r4d       0/1     Error    0          3m
migration-v2-3-zt5wm       0/1     Error    0          2m`,
    o: ["The migration failed three times: with `backoffLimit: 2` (1 attempt + 2 retries), the Job gives up and fails",
        "The Job is still running and will retry forever",
        "The migration succeeded; the Pods in Error are normal",
        "The three Pods ran at the same time"],
    x: ["Correct: `restartPolicy: Never` creates a new Pod for each attempt. After `backoffLimit` retries, the Job is `Failed`. The Pods' logs explain the error.",
        "Wrong: the status is `Failed` and the number of attempts is limited.",
        "Wrong: COMPLETIONS is 0/1.",
        "Wrong: their ages (4, 3 and 2 minutes) show they ran one after another."],
    e: "A Job retries up to `backoffLimit`, with an increasing delay between attempts." },
  { t: "yaml",
    q: "When does this CronJob fire?",
    c: `spec:
  schedule: "*/15 9-23 * * *"
  timeZone: "Europe/Paris"`,
    o: ["Every 15 minutes, from 9:00 to 23:45, every day",
        "At 9:15 and 23:15 every day",
        "Every 15 hours",
        "On the 15th of every month, between the 9th and the 23rd"],
    x: ["Correct: field 1 = minutes (`*/15`: 0, 15, 30, 45), field 2 = hours (9 to 23), then day of month, month and day of week (all).",
        "Wrong: `*/15` means \"every 15 minutes\", not \"at minute 15\".",
        "Wrong: `*/15` is in the minutes field.",
        "Wrong: the day of month is the 3rd field, here `*`."],
    e: "Cron format: minute, hour, day of month, month, day of week." },
  { t: "yaml",
    q: "Jade changes `LOG_LEVEL: \"debug\"` in the ConfigMap. What do the `commandes` Pods that are already running see?",
    c: `containers:
- name: commandes
  envFrom:
  - configMapRef: { name: commandes-config }`,
    o: ["Nothing: environment variables are read at startup. You have to restart the Pods (`kubectl rollout restart`)",
        "They switch to debug within seconds",
        "They restart automatically to pick up the new value",
        "The ConfigMap is locked as long as Pods use it"],
    x: ["Correct: a process's environment is fixed when it starts. Only ConfigMaps mounted as files (without subPath) get updated, and the application must reread the file.",
        "Wrong: that would only be true for a volume, and if the application rereads the file.",
        "Wrong: Kubernetes doesn't restart Pods when a ConfigMap changes.",
        "Wrong: a ConfigMap can be changed at any time (unless it is marked `immutable`)."],
    e: "Environment variable = read once, at startup. Mounted file = updated, with a delay." },
  { t: "sortie", cl: "sh",
    q: "What does `1/2` mean in the READY column?",
    c: `$ kubectl get pod commandes-7c5d9f8b6-xk2lp
NAME                        READY   STATUS    RESTARTS   AGE
commandes-7c5d9f8b6-xk2lp   1/2     Running   0          5m`,
    o: ["The Pod has two containers; only one is ready. So the Pod is not Ready and receives no traffic",
        "The Pod was started on 1 node out of 2",
        "One replica out of two of the Deployment is ready",
        "The Pod has used half of its resources"],
    x: ["Correct: READY = ready containers / containers in the Pod. A Pod is only Ready if **all** its containers are.",
        "Wrong: a Pod always runs on a single node.",
        "Wrong: it is the READY column of `kubectl get deploy` that counts replicas.",
        "Wrong: READY doesn't measure resources."],
    e: "In `get pods`, READY counts containers; in `get deploy`, it counts Pods." },
  { t: "sortie", cl: "sh",
    q: "How do you fix this manifest?",
    c: `$ kubectl apply -f cuisine.yaml
error: resource mapping not found for name: "cuisine" namespace: "" from "cuisine.yaml":
no matches for kind "Deployment" in version "v1"
ensure CRDs are installed first`,
    o: ["Set `apiVersion: apps/v1`: Deployments belong to the `apps` API group",
        "Install the Deployment CRD",
        "Add `namespace: cloudpizza`",
        "Write `kind: deployment` in lowercase"],
    x: ["Correct: `v1` is the \"core\" group (Pod, Service, ConfigMap…). Deployment, StatefulSet and DaemonSet are in `apps/v1`.",
        "Wrong: Deployment is a native resource, not a CRD. The message suggests a CRD because that is the most common cause of an unknown `kind`.",
        "Wrong: the namespace has nothing to do with the resource type.",
        "Wrong: `kind` is case-sensitive, and `Deployment` is the correct form."],
    e: "`kubectl api-resources` lists every resource with its API group." },
  { t: "sortie", cl: "sh",
    q: "This log collection DaemonSet only runs on 3 nodes, while the cluster has 4. Most likely explanation?",
    c: `$ kubectl get ds -n kube-system fluent-bit
NAME         DESIRED   CURRENT   READY   NODE SELECTOR   AGE
fluent-bit   3         3         3       <none>          30d
$ kubectl get nodes
NAME   STATUS   ROLES           AGE
cp1    Ready    control-plane   90d
w1     Ready    <none>          90d
w2     Ready    <none>          90d
w3     Ready    <none>          90d`,
    o: ["The control plane node has a `NoSchedule` taint that the DaemonSet doesn't tolerate",
        "A DaemonSet is limited to 3 Pods",
        "The Pod on the 4th node crashed",
        "The scheduler ran out of time"],
    x: ["Correct: DESIRED is 3: the controller itself excludes cp1, because of its `node-role.kubernetes.io/control-plane:NoSchedule` taint. A toleration is needed to go there.",
        "Wrong: a DaemonSet targets one Pod per eligible node, with no limit.",
        "Wrong: DESIRED is 3: no 4th Pod is even planned.",
        "Wrong: it isn't a question of time (age: 30 days)."],
    e: "A DaemonSet places a Pod on every node that accepts its Pods (taints, nodeSelector, affinity)." }
]});

/* ---------- 1.2 Administration ---------- */
(window.KQB_EN = window.KQB_EN || []).push({ bank: "kcna-1.2", qs: [
  { t: "sortie", cl: "sh",
    q: "Jade types `kubectl delete deploy commandes`. Which Deployment is deleted?",
    c: `$ kubectl config get-contexts
CURRENT   NAME     CLUSTER        AUTHINFO   NAMESPACE
          prod     cluster-prod   jade       cloudpizza
*         lyon     cluster-lyon   jade       franchise-lyon
          recette  cluster-prod   jade       recette`,
    o: ["The one in the `franchise-lyon` namespace, on the `cluster-lyon` cluster (current context marked *)",
        "The prod one, because it is the first context in the list",
        "The one on every cluster in the kubeconfig file",
        "None: you always have to specify `--context`"],
    x: ["Correct: without `--context` or `-n`, kubectl uses the current context and its default namespace.",
        "Wrong: the order of the list doesn't matter; only the asterisk does.",
        "Wrong: a command only targets one cluster.",
        "Wrong: it is optional… and that is precisely the danger."],
    e: "Before a destructive command: `kubectl config current-context`. Many teams show the context in their shell prompt." },
  { t: "sortie", cl: "sh",
    q: "Malik is sure the Pods exist. Why this response?",
    c: `$ kubectl get pods
No resources found in default namespace.`,
    o: ["The Pods are in another namespace (here `cloudpizza`): you need `-n cloudpizza` or `-A`",
        "The Pods were deleted",
        "Malik isn't allowed to list Pods",
        "The cluster is down"],
    x: ["Correct: kubectl looks in the context's namespace, here `default`.",
        "Wrong: nothing suggests that; the response clearly says \"in default namespace\".",
        "Wrong: without permission, you would get a `Forbidden` error.",
        "Wrong: a cluster that is down wouldn't respond at all."],
    e: "`kubectl config set-context --current --namespace=cloudpizza` changes the context's default namespace." },
  { t: "yaml",
    q: "How many Pods will this Service find?",
    c: `# Service
selector:
  app: front
  tier: web
---
# labels of the 3 Pods of the front Deployment
labels:
  app: front
  version: "3.1"`,
    o: ["None: a Pod must carry **all** the selector's labels, and `tier: web` is missing",
        "3: one common label is enough",
        "3, because the Service ignores the labels it doesn't find",
        "Only 1, chosen at random"],
    x: ["Correct: a selector's conditions add up (logical AND). The Service will have no endpoints.",
        "Wrong: that would be a logical OR, which selectors don't do.",
        "Wrong: every label in the selector must be present with the same value.",
        "Wrong: a selector selects every matching object, or none."],
    e: "A selector is a list of conditions, all mandatory. Pods can have other labels on top." },
  { t: "sortie", cl: "sh",
    q: "What does this warning mean?",
    c: `$ kubectl version
Client Version: v1.34.1
Server Version: v1.31.4
WARNING: version difference between client (1.34) and server (1.31) exceeds the supported minor version skew of +/-1`,
    o: ["kubectl is only supported within one minor version of the API server: here, it is 3 versions ahead",
        "The cluster will be upgraded automatically to 1.34",
        "The client is too old",
        "The two versions can't communicate at all"],
    x: ["Correct: kubectl may be one minor version above or below the API server. Beyond that, it often works, but nothing is guaranteed.",
        "Wrong: kubectl never upgrades the cluster.",
        "Wrong: it is the client that is newer (1.34 versus 1.31).",
        "Wrong: it is a warning: the command did respond."],
    e: "The cluster on 1.31 is also quite old: Kubernetes maintains roughly the last three minor versions." }
]});

/* ---------- 1.3 Scheduling ---------- */
(window.KQB_EN = window.KQB_EN || []).push({ bank: "kcna-1.3", qs: [
  { t: "sortie", cl: "sh",
    q: "Why does this Pod stay Pending?",
    c: `Events:
  Warning  FailedScheduling  default-scheduler  0/3 nodes are available:
           1 node(s) had untolerated taint {node-role.kubernetes.io/control-plane: },
           2 Insufficient cpu. preemption: 0/3 nodes are available: ...`,
    o: ["The 2 workers don't have enough free CPU left (in terms of requests), and the 3rd node is the control plane, protected by a taint",
        "The Pod crashed at startup",
        "The 2 workers are at 100% actual CPU usage",
        "The image is too big"],
    x: ["Correct: the scheduler compares the Pod's **requests** with what is left to reserve on each node.",
        "Wrong: a Pending Pod has never started.",
        "Wrong: \"Insufficient cpu\" refers to reserved requests, not actual consumption. A node can be full in requests and almost idle.",
        "Wrong: image size plays no role in placement."],
    e: "Pending + Insufficient cpu/memory: reduce the requests, free up room, or add nodes (Cluster Autoscaler)." },
  { t: "yaml",
    q: "The cluster has nodes in `eu-west-3a` and `eu-west-3b`. What becomes of this Pod?",
    c: `affinity:
  nodeAffinity:
    requiredDuringSchedulingIgnoredDuringExecution:
      nodeSelectorTerms:
      - matchExpressions:
        - key: topology.kubernetes.io/zone
          operator: In
          values: ["eu-west-3c"]`,
    o: ["It stays Pending: the rule is mandatory (`required…`) and no node is in zone `eu-west-3c`",
        "It is placed in the closest zone",
        "It is placed anywhere, since the rule is only a preference",
        "It is rejected by the API server"],
    x: ["Correct: a `required` affinity is a strict condition, like a nodeSelector.",
        "Wrong: Kubernetes has no notion of \"closest zone\".",
        "Wrong: that would be the case for `preferredDuringScheduling…`.",
        "Wrong: the manifest is valid; it is the placement that is impossible."],
    e: "`required` = mandatory, `preferred` = if possible. `IgnoredDuringExecution` = a Pod already placed isn't moved if labels change." },
  { t: "yaml",
    q: "The GPU nodes carry the taint `dedie=gpu:NoSchedule`. Where can this Pod be placed?",
    c: `tolerations:
- key: dedie
  operator: Equal
  value: gpu
  effect: NoSchedule`,
    o: ["On the GPU nodes **and** on ordinary nodes: a toleration allows; it doesn't attract",
        "Only on the GPU nodes",
        "Nowhere until a nodeSelector is added",
        "Only on nodes without taints"],
    x: ["Correct: to reserve the GPU nodes for this Pod **and** send it there, you need a toleration plus a nodeSelector or an affinity.",
        "Wrong: the toleration doesn't force it onto these nodes.",
        "Wrong: the toleration is enough to be placed; there is just no guarantee of landing on a GPU node.",
        "Wrong: the toleration is precisely what opens access to nodes with this taint."],
    e: "Taint = the node repels. Toleration = the Pod accepts. Affinity/nodeSelector = the Pod prefers or requires." },
  { t: "yaml",
    q: "What happens when this manifest is applied?",
    c: `resources:
  requests:
    cpu: 500m
  limits:
    cpu: 250m`,
    o: ["It is rejected: the limit can't be lower than the request",
        "The Pod gets 500m reserved, but is limited to 250m",
        "Kubernetes swaps the two values",
        "The Pod is placed, then killed at startup"],
    x: ["Correct: validation requires request ≤ limit for every resource.",
        "Wrong: that would be inconsistent, and validation prevents it.",
        "Wrong: Kubernetes doesn't fix manifests.",
        "Wrong: the rejection happens before the Pod is even created."],
    e: "Request = reserved for placement. Limit = ceiling. Always request ≤ limit." },
  { t: "yaml",
    q: "What is the QoS class of this Pod (a single container)?",
    c: `resources:
  requests: { cpu: 500m, memory: 512Mi }
  limits:   { cpu: 500m, memory: 512Mi }`,
    o: ["Guaranteed: requests = limits for CPU and memory",
        "Burstable", "BestEffort", "Critical"],
    x: ["Correct: it is the best-protected class: these Pods are evicted last when the node runs out of memory.",
        "Wrong: Burstable = requests are set, but not equal to the limits everywhere.",
        "Wrong: BestEffort = no request or limit.",
        "Wrong: this QoS class doesn't exist (there are PriorityClasses, which are something else)."],
    e: "QoS: Guaranteed (requests = limits), Burstable (at least one request), BestEffort (nothing)." },
  { t: "sortie", cl: "sh",
    q: "What does this output show?",
    c: `$ kubectl get hpa commandes
NAME        REFERENCE              TARGETS         MINPODS   MAXPODS   REPLICAS
commandes   Deployment/commandes   cpu: 140%/70%   3         4         4`,
    o: ["The HPA is at its maximum (4) and the load stays at twice the target: `maxReplicas` should be raised",
        "The HPA is broken because utilization exceeds 100%",
        "The HPA will soon scale down to 3 Pods",
        "The Pods use 140% of their CPU limit"],
    x: ["Correct: the HPA would like 8 Pods (4 × 140/70), but `maxReplicas` stops it at 4.",
        "Wrong: utilization is computed relative to requests and can exceed 100%.",
        "Wrong: the load is above the target; it would like to scale up.",
        "Wrong: the percentage is computed relative to **requests**, not limits."],
    e: "HPA calculation: desired replicas = current replicas × (current value / target), within min and max." }
]});

/* ---------- 2.1 Networking ---------- */
(window.KQB_EN = window.KQB_EN || []).push({ bank: "kcna-2.1", qs: [
  { t: "yaml",
    q: "The front end gets \"connection refused\" when calling `http://livraison`. The livraison container listens on port 3000. Where is the error?",
    c: `apiVersion: v1
kind: Service
metadata:
  name: livraison
spec:
  selector: { app: livraison }
  ports:
  - port: 80
    targetPort: 8080`,
    o: ["`targetPort` must be the port the container actually listens on: 3000",
        "`port` must be 3000",
        "The selector is wrong",
        "`type: LoadBalancer` is missing"],
    x: ["Correct: `port` = the Service's port (what clients call), `targetPort` = the container's port. Traffic arrives on 8080, where nothing listens.",
        "Wrong: `port` can stay at 80; it is the destination that is wrong.",
        "Wrong: with a wrong selector, there would be no endpoints and the connection would fail differently (no \"refused\" coming from a Pod).",
        "Wrong: a ClusterIP is enough for a call inside the cluster."],
    e: "\"connection refused\" = you did reach a machine, but nothing listens on that port." },
  { t: "sortie", cl: "sh",
    q: "A Pod in the `recette` namespace must call the `commandes` Service in the `cloudpizza` namespace. Which name should it use?",
    c: `$ kubectl run -it test --rm --image=busybox:1.36 -n recette -- nslookup commandes
** server can't find commandes.recette.svc.cluster.local: NXDOMAIN
$ kubectl run -it test --rm --image=busybox:1.36 -n recette -- nslookup commandes.cloudpizza
Name:    commandes.cloudpizza.svc.cluster.local
Address: 10.96.44.12`,
    o: ["`commandes.cloudpizza` (or the full name `commandes.cloudpizza.svc.cluster.local`)",
        "`commandes` is enough; DNS searches every namespace",
        "The IP `10.96.44.12`, more reliable than the name",
        "`cloudpizza.commandes`"],
    x: ["Correct: `<service>.<namespace>` is completed by the `svc.cluster.local` search domain.",
        "Wrong: the short name is looked up in the Pod's namespace (`recette`): NXDOMAIN.",
        "Wrong: the IP changes if the Service is recreated; always use the name.",
        "Wrong: the order is service, then namespace."],
    e: "A Service's full DNS name: `<service>.<namespace>.svc.cluster.local`." },
  { t: "sortie", cl: "sh",
    q: "What does `80:31234/TCP` mean?",
    c: `$ kubectl get svc front-test
NAME         TYPE       CLUSTER-IP     EXTERNAL-IP   PORT(S)        AGE
front-test   NodePort   10.96.80.21    <none>        80:31234/TCP   2m`,
    o: ["The Service listens on port 80 of its ClusterIP, and on port 31234 of **every** node",
        "Traffic goes from the Pod's port 80 to the container's port 31234",
        "Only the node hosting the Pod listens on 31234",
        "Port 31234 is opened to the Internet by the cloud provider"],
    x: ["Correct: a NodePort opens the same port (30000-32767 by default) on every node, which forward to the Pods.",
        "Wrong: the second number is the nodePort, not the targetPort.",
        "Wrong: every node listens, even those with no Pod of the Service.",
        "Wrong: that is a LoadBalancer Service's role (EXTERNAL-IP would be filled in)."],
    e: "ClusterIP ⊂ NodePort ⊂ LoadBalancer: each type adds a layer on top of the previous one." },
  { t: "yaml",
    q: "What does this route do?",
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
    o: ["A canary deployment: 90% of `/api` requests go to the stable version, 10% to v2",
        "A blue/green: all traffic goes to `commandes`, `commandes-v2` waits",
        "A per-client split: the first 10 clients go to v2",
        "An error: two backends can't have the same port"],
    x: ["Correct: the Gateway API can split traffic by weight, natively.",
        "Wrong: in blue/green, you switch 100% at once.",
        "Wrong: weights are proportions of requests, not identified clients.",
        "Wrong: they are two different Services, each with its own port 80."],
    e: "With a classic Ingress, the same thing often requires controller-specific annotations." },
  { t: "sortie", cl: "sh",
    q: "Why does DNS return 3 addresses for `postgres`?",
    c: `$ kubectl get svc postgres
NAME       TYPE        CLUSTER-IP   EXTERNAL-IP   PORT(S)    AGE
postgres   ClusterIP   None         <none>        5432/TCP   40d
$ nslookup postgres.cloudpizza.svc.cluster.local
Address: 10.244.1.12
Address: 10.244.2.31
Address: 10.244.3.7`,
    o: ["It is a headless Service (`ClusterIP: None`): DNS returns the Pods' IPs directly",
        "The Service has three ClusterIPs",
        "DNS is misconfigured",
        "They are the IPs of the three nodes"],
    x: ["Correct: without a virtual IP, there is no load balancing by kube-proxy: the client chooses itself. With a StatefulSet, each Pod also gets its own name (`postgres-0.postgres`).",
        "Wrong: CLUSTER-IP is None.",
        "Wrong: it is the expected behavior of a headless Service.",
        "Wrong: 10.244.x.x is the Pod range, not the node range."],
    e: "Headless = DNS only, no virtual IP. Useful for replicated databases." }
]});

/* ---------- 2.4 Storage ---------- */
(window.KQB_EN = window.KQB_EN || []).push({ bank: "kcna-2.4", qs: [
  { t: "sortie", cl: "sh",
    q: "Why does this PVC stay Pending?",
    c: `$ kubectl describe pvc donnees-kafka
Status:        Pending
StorageClass:  rapid
Events:
  Warning  ProvisioningFailed  persistentvolume-controller
           storageclass.storage.k8s.io "rapid" not found`,
    o: ["The `rapid` StorageClass doesn't exist (typo: the class is called `rapide`)",
        "The disk is full",
        "You have to wait for a Pod to use the PVC",
        "The CSI driver is down"],
    x: ["Correct: the message is explicit. No provisioner can create the volume.",
        "Wrong: the volume hasn't even been created.",
        "Wrong: with `WaitForFirstConsumer`, the message would be \"waiting for first consumer\", and the class would exist.",
        "Wrong: the driver wasn't even reached: the class can't be found."],
    e: "A Pending PVC: read its events. Class not found, waiting for the first Pod, or CSI driver failure." },
  { t: "sortie", cl: "sh",
    q: "The `rapports-web` Deployment (3 replicas) shares a `ReadWriteOnce` PVC. Only one Pod starts. Why?",
    c: `$ kubectl describe pod rapports-web-6d8f…-k2x9p | tail -3
  Warning  FailedAttachVolume  attachdetach-controller  Multi-Attach error for volume "pvc-91c2…"
           Volume is already used by pod(s) rapports-web-6d8f…-a1b2c`,
    o: ["`ReadWriteOnce` = the volume can only be attached to one node at a time; Pods placed on other nodes can't attach it",
        "The volume is full",
        "The Pods aren't allowed to write",
        "A PVC can never be shared"],
    x: ["Correct: to share across nodes, you need a `ReadWriteMany` volume (file-type network storage), or give each Pod its own PVC (StatefulSet).",
        "Wrong: the message is about attachment, not space.",
        "Wrong: it isn't a question of permissions but of attachment.",
        "Wrong: a `ReadWriteMany` PVC can be shared, and even an RWO one can serve several Pods on the **same** node."],
    e: "RWO = one node, RWX = several nodes, ROX = read-only on several nodes, RWOP = a single Pod." },
  { t: "yaml",
    q: "The `redis` Pod is deleted then recreated. What does `/data` contain?",
    c: `volumeMounts:
- name: cache
  mountPath: /data
volumes:
- name: cache
  emptyDir: {}`,
    o: ["Nothing: an `emptyDir` is born and dies with the Pod", "The previous data, kept on the node",
        "The previous data, because the Deployment backs it up", "The image's content"],
    x: ["Correct: perfect for a cache or temporary files, never for data you need to keep. (It survives a container restart, not the Pod's deletion.)",
        "Wrong: the directory is deleted with the Pod.",
        "Wrong: a Deployment doesn't manage data.",
        "Wrong: the empty volume hides whatever was in the image at that location."],
    e: "Data to keep: PersistentVolumeClaim. Disposable cache: emptyDir." },
  { t: "sortie", cl: "sh",
    q: "The old test database's PVC has been deleted. What does its PV's state mean?",
    c: `$ kubectl get pv
NAME          CAPACITY   ACCESS MODES   RECLAIM POLICY   STATUS     CLAIM                    STORAGECLASS
pvc-7a3e…     20Gi       RWO            Retain           Released   recette/donnees-test-0   rapide`,
    o: ["The volume and its data are kept (`Retain`), but it is no longer bound to any PVC and isn't reused automatically",
        "The disk was wiped and is waiting for a new PVC",
        "The volume is being deleted",
        "The volume is available to any new PVC"],
    x: ["Correct: `Released` + `Retain`: an admin has to decide (recover the data, then delete or reuse the volume by hand).",
        "Wrong: `Retain` cleans nothing.",
        "Wrong: with `Delete`, the PV would have disappeared along with its disk.",
        "Wrong: that would be the `Available` state."],
    e: "reclaimPolicy: `Delete` (the disk goes with the PVC) or `Retain` (kept; a human decides)." }
]});

/* ---------- 2.2 Security ---------- */
(window.KQB_EN = window.KQB_EN || []).push({ bank: "kcna-2.2", qs: [
  { t: "yaml",
    q: "Which permissions does Malik get?",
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
    o: ["The read permissions of the `view` ClusterRole, but **only** in the `cloudpizza` namespace",
        "Read access across the whole cluster, because `view` is a ClusterRole",
        "No permissions: a RoleBinding can't reference a ClusterRole",
        "All permissions in `cloudpizza`"],
    x: ["Correct: the **binding** sets the scope. A RoleBinding limits the ClusterRole's permissions to its namespace.",
        "Wrong: you would need a ClusterRoleBinding for the whole cluster.",
        "Wrong: it is allowed, and very handy for reusing common roles.",
        "Wrong: `view` only grants read access (and not to Secrets)."],
    e: "ClusterRole = a reusable set of permissions. RoleBinding = within a namespace; ClusterRoleBinding = everywhere." },
  { t: "sortie", cl: "sh",
    q: "What does this command tell you?",
    c: `$ kubectl auth can-i create deployments --as=malik -n cloudpizza
no
$ kubectl auth can-i list pods --as=malik -n cloudpizza
yes`,
    o: ["Malik can list the Pods in `cloudpizza`, but can't create a Deployment there",
        "Malik doesn't exist in the cluster",
        "The commands were run by Malik himself",
        "Malik can do everything except create Pods"],
    x: ["Correct: `--as` lets an admin test another user's permissions, without their password.",
        "Wrong: Kubernetes doesn't store users; it evaluates the RBAC rules for that name.",
        "Wrong: `--as` is impersonation by the admin, who must have the `impersonate` permission.",
        "Wrong: we know nothing about other actions; it is the reverse for the two tested."],
    e: "`kubectl auth can-i` = check a permission; `--list` = every permission in the namespace." },
  { t: "sortie", cl: "sh",
    q: "Which component rejected this Pod?",
    c: `$ kubectl apply -f debug.yaml
Error from server (Forbidden): error when creating "debug.yaml": pods "debug" is forbidden:
violates PodSecurity "restricted:latest": privileged (container "debug" must not set
securityContext.privileged=true)`,
    o: ["The Pod Security admission controller, built into the API server",
        "The node's kubelet", "RBAC", "The scheduler"],
    x: ["Correct: admission happens after authentication and authorization, before writing to etcd. The namespace enforces the `restricted` profile.",
        "Wrong: the Pod never reached a node.",
        "Wrong: RBAC would have answered \"cannot create resource pods\"; here the user has the permission, it is the content that is rejected.",
        "Wrong: the scheduler doesn't reject Pods; it leaves them Pending."],
    e: "Order inside the API server: authentication → authorization (RBAC) → admission (Pod Security, webhooks…) → etcd." },
  { t: "yaml",
    q: "The namespace already has a default-deny. With this policy added, who can reach postgres?",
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
    o: ["Only the `app: commandes` Pods in the **same** namespace, on port 5432",
        "The `app: commandes` Pods in every namespace",
        "Every Pod in the namespace, on port 5432",
        "Nobody: `default-deny` always wins"],
    x: ["Correct: a `podSelector` alone in `from` only targets the policy's namespace.",
        "Wrong: you would need to add a `namespaceSelector`.",
        "Wrong: only Pods with the `app: commandes` label are allowed.",
        "Wrong: NetworkPolicies add up: whatever one of them allows gets through."],
    e: "NetworkPolicies only allow: you start from a default-deny and add openings." }
]});

/* ---------- 2.3 Troubleshooting ---------- */
(window.KQB_EN = window.KQB_EN || []).push({ bank: "kcna-2.3", qs: [
  { t: "sortie", cl: "sh",
    q: "What is the cause?",
    c: `$ kubectl get pods -l app=paiement
NAME                        READY   STATUS                       RESTARTS   AGE
paiement-7d4c9b8f5-mq2zx    0/1     CreateContainerConfigError   0          2m
$ kubectl describe pod paiement-7d4c9b8f5-mq2zx | tail -1
  Warning  Failed  kubelet  Error: secret "paiement-secret" not found`,
    o: ["The Pod references a Secret that doesn't exist in the namespace: the container can't be created",
        "The application crashes at startup", "The image can't be found", "The node is short of memory"],
    x: ["Correct: `CreateContainerConfigError` = the container's configuration (Secret, ConfigMap, key) can't be found.",
        "Wrong: the application hasn't even started (that would be CrashLoopBackOff).",
        "Wrong: that would be `ErrImagePull` / `ImagePullBackOff`.",
        "Wrong: the Pod was placed; it is its configuration that is missing."],
    e: "The Secret must exist in the **same** namespace as the Pod." },
  { t: "sortie", cl: "sh",
    q: "What does the `Init:0/1` status mean?",
    c: `$ kubectl get pod commandes-5c8d…
NAME              READY   STATUS     RESTARTS   AGE
commandes-5c8d…   0/1     Init:0/1   0          6m`,
    o: ["The Pod has an init container (for example \"wait for postgres\") that hasn't finished yet; the main container is waiting",
        "The Pod is downloading its image", "The Pod is waiting to be scheduled",
        "The main container has restarted 0 times out of 1"],
    x: ["Correct: init containers run one by one, to completion, before the main containers. `kubectl logs <pod> -c <init>` tells you what it is waiting for.",
        "Wrong: you would see `ContainerCreating` (or `PodInitializing`).",
        "Wrong: you would see `Pending`.",
        "Wrong: `0/1` counts completed init containers out of the total."],
    e: "A stuck init container = often a dependency (database, Service, DNS) that isn't reachable yet." },
  { t: "sortie", cl: "sh",
    q: "What is the best next command?",
    c: `$ kubectl describe pod cuisine-6c… | grep -A4 "Last State"
    Last State:     Terminated
      Reason:       Error
      Exit Code:    1
      Started:      Thu, 19 Nov 2026 14:02:11 +0100
      Finished:     Thu, 19 Nov 2026 14:02:12 +0100`,
    o: ["`kubectl logs cuisine-6c… --previous`: the application exited on its own with an error, and its last logs explain why",
        "Raise the memory limit",
        "`kubectl get nodes`",
        "Delete the Deployment"],
    x: ["Correct: exit code 1 within one second = the application crashed by itself (configuration, dependency…). `--previous` shows the logs of the container that just died.",
        "Wrong: running out of memory would give `OOMKilled` and exit code 137.",
        "Wrong: the container did start on its node.",
        "Wrong: you don't destroy before understanding."],
    e: "Code 137 = killed (SIGKILL, often OOM); code 1 (or another) = the application exited with an error." },
  { t: "sortie", cl: "sh",
    q: "What is going to happen on this node?",
    c: `$ kubectl describe node w2 | grep -A6 Conditions
Conditions:
  Type             Status  Reason
  MemoryPressure   False   KubeletHasSufficientMemory
  DiskPressure     True    KubeletHasDiskPressure
  PIDPressure      False   KubeletHasSufficientPID
  Ready            True    KubeletReady`,
    o: ["The kubelet will evict Pods to free up space, and the node refuses new Pods (`disk-pressure` taint)",
        "The node will reboot", "Nothing: the node is Ready", "The Pods will switch to read-only"],
    x: ["Correct: under pressure, the kubelet first cleans up images and stopped containers, then evicts Pods (BestEffort first).",
        "Wrong: Kubernetes doesn't reboot machines.",
        "Wrong: Ready doesn't mean \"no problem\"; the DiskPressure condition has effects.",
        "Wrong: that isn't a Kubernetes mechanism."],
    e: "Common causes: logs or images filling the disk, emptyDir without a `sizeLimit`." }
]});

/* ---------- 3.1 Application Delivery ---------- */
(window.KQB_EN = window.KQB_EN || []).push({ bank: "kcna-3.1", qs: [
  { t: "yaml", cf: "environnements/prod/kustomization.yaml",
    q: "What does `kubectl kustomize environnements/prod` produce?",
    c: `namespace: cloudpizza
resources:
- ../../base
images:
- name: registry.cloudpizza.fr/front
  newTag: "3.2"`,
    o: ["The base manifests, placed in the `cloudpizza` namespace, with the front image moved to `3.2`",
        "Only the front's Deployment",
        "An error: a Helm template is missing",
        "The base manifests, unchanged"],
    x: ["Correct: Kustomize starts from the base and applies the declared modifications, without templates.",
        "Wrong: `resources` includes the whole base.",
        "Wrong: Kustomize doesn't use templates; that is its difference from Helm.",
        "Wrong: `namespace` and `images` modify the output."],
    e: "Kustomize: a base + overlays per environment. Built into kubectl (`kubectl apply -k`)." },
  { t: "sortie", cl: "sh",
    q: "What does this state mean?",
    c: `$ argocd app get cloudpizza-prod
Sync Status:    OutOfSync from main (7f2c1a9)
Health Status:  Healthy`,
    o: ["The cluster doesn't match Git (a new commit not applied, or a manual change), but the applications are working",
        "The application is down",
        "Git is ahead and the cluster will be wiped",
        "Argo CD has lost access to the repository"],
    x: ["Correct: Sync = the gap with Git; Health = the resources' health. They are two different things.",
        "Wrong: Healthy = the resources are healthy.",
        "Wrong: syncing would apply the difference, without wiping what is in Git.",
        "Wrong: it knows the latest commit (7f2c1a9), so it does read the repository."],
    e: "A gap can come from a commit not yet applied or from a `kubectl edit` (drift)." },
  { t: "sortie", cl: "sh",
    q: "Malik runs `helm rollback cloudpizza 2`. What will the new history be?",
    c: `$ helm history cloudpizza
REVISION   STATUS       CHART              DESCRIPTION
1          superseded   cloudpizza-1.0.0   Install complete
2          superseded   cloudpizza-1.1.0   Upgrade complete
3          deployed     cloudpizza-1.2.0   Upgrade complete`,
    o: ["A revision 4 is created, with the content of revision 2",
        "Revision 3 is deleted and 2 becomes \"deployed\" again",
        "Revisions 2 and 3 are merged",
        "The rollback fails: you can only go back to the previous revision"],
    x: ["Correct: Helm doesn't erase history: a rollback is a new revision.",
        "Wrong: the history is kept.",
        "Wrong: that doesn't exist.",
        "Wrong: you can go back to any kept revision."],
    e: "Helm stores each revision (in Secrets in the namespace): that is what makes `helm rollback` possible." },
  { t: "yaml",
    q: "What is the effect of this strategy during an update?",
    c: `spec:
  replicas: 3
  strategy:
    type: Recreate`,
    o: ["All old Pods are stopped before the new ones are created: there is downtime",
        "Pods are replaced one by one, with no downtime",
        "The new Pods receive 10% of the traffic",
        "The old Pods are recreated identically"],
    x: ["Correct: useful when two versions can't run at the same time (incompatible database schema, RWO volume…).",
        "Wrong: that is `RollingUpdate`, the default strategy.",
        "Wrong: that is a canary, which requires a tool or the Gateway API.",
        "Wrong: they are indeed the new Pods, with the new template."],
    e: "Two native strategies: RollingUpdate (default) and Recreate. Canary and blue/green require extra tools." }
]});

/* ---------- 3.2 Debugging ---------- */
(window.KQB_EN = window.KQB_EN || []).push({ bank: "kcna-3.2", qs: [
  { t: "sortie", cl: "sh",
    q: "How do you examine this container from the inside?",
    c: `$ kubectl exec -it paiement-8f4c… -- sh
error: Internal error occurred: error executing command in container: failed to exec in container:
exec: "sh": executable file not found in $PATH`,
    o: ["With an ephemeral container: `kubectl debug -it paiement-8f4c… --image=busybox:1.36 --target=paiement`",
        "By rebuilding the image with a shell, in a hurry, in production",
        "With `kubectl exec -- bash`",
        "It is impossible without SSH access to the node"],
    x: ["Correct: the image is distroless (no shell). The ephemeral container brings its own tools and shares the target container's process namespace (`--target`).",
        "Wrong: you would lose the security benefit of the distroless image, and the bug might no longer be there.",
        "Wrong: if there is no `sh`, there is almost certainly no `bash`.",
        "Wrong: `kubectl debug` goes through the API."],
    e: "`kubectl debug`: an ephemeral container in a Pod, a copy of a Pod, or a debugging Pod on a node." },
  { t: "sortie", cl: "sh",
    q: "Who can reach the API through this command?",
    c: `$ kubectl port-forward svc/commandes 8080:80
Forwarding from 127.0.0.1:8080 -> 8080
Forwarding from [::1]:8080 -> 8080`,
    o: ["Only Malik's machine: the tunnel listens on 127.0.0.1, going through the API server",
        "Everyone on the Internet", "Every Pod in the cluster", "Every node in the cluster"],
    x: ["Correct: port-forward opens a tunnel from the local machine to a Pod (chosen behind the Service), through the API server. It lasts as long as the command runs.",
        "Wrong: nothing is exposed publicly.",
        "Wrong: Pods can already reach the Service directly.",
        "Wrong: the port is only opened on the local machine."],
    e: "Handy for isolating a layer (testing the API without the Ingress or the front end)." },
  { t: "sortie", cl: "sh",
    q: "Malik is looking for an error that may have occurred in any of the 3 Pods. What does this command show, and what should he do?",
    c: `$ kubectl logs deploy/commandes --since=1h | grep ERROR
Found 3 pods, using pod/commandes-5c8d7b9f6-4dmx2
(no lines)`,
    o: ["The logs of only one of the 3 Pods: use `kubectl logs -l app=commandes --prefix --since=1h` instead",
        "The logs of all 3 Pods: so there is no error",
        "The logs of the Deployment itself, which produces none",
        "Nothing: `--since` doesn't work with a Deployment"],
    x: ["Correct: with `deploy/…`, kubectl picks a single Pod. The `-l` selector reads every matching Pod, and `--prefix` shows which Pod each line comes from.",
        "Wrong: the message \"using pod/…\" shows that only one Pod was read.",
        "Wrong: a Deployment has no logs; only containers produce them.",
        "Wrong: `--since` works; it applies to the chosen Pod."],
    e: "For real multi-Pod needs, you centralize logs (Fluent Bit to Loki or Elasticsearch, for example)." }
]});

/* ---------- 4.1 Observability ---------- */
(window.KQB_EN = window.KQB_EN || []).push({ bank: "kcna-4.1", qs: [
  { t: "yaml", cl: "txt",
    q: "What does this PromQL query compute?",
    c: `sum(rate(http_requests_total{service="commandes", code=~"5.."}[5m]))`,
    o: ["The average number of server errors (5xx codes) per second on `commandes`, computed over the last 5 minutes",
        "The total number of errors since startup", "The error percentage", "The average response time over 5 minutes"],
    x: ["Correct: `rate` turns a counter (which only goes up) into a per-second rate, and `sum` adds up all the series (all the Pods).",
        "Wrong: that would be the counter's raw value.",
        "Wrong: you would need to divide by the total number of requests.",
        "Wrong: you would need a duration metric (histogram)."],
    e: "A counter is almost always queried with `rate()` or `increase()`." },
  { t: "sortie", cl: "txt",
    q: "Which culprit does this trace of a slow order point to?",
    c: `Trace 4bf92f35…  POST /api/commandes  (830 ms)
├─ front          830 ms
│  └─ commandes   805 ms
│     ├─ redis      2 ms
│     ├─ postgres  760 ms   SELECT * FROM commandes WHERE client_id = $1
│     └─ cuisine    18 ms`,
    o: ["The SQL query to postgres: it takes 760 ms out of 830", "The front end", "The network between front and commandes", "Redis"],
    x: ["Correct: each span shows how long a step took. Almost all the time is spent in the call to postgres.",
        "Wrong: the front end is just waiting for commandes (830 ms in total, 805 of them in commandes).",
        "Wrong: 830 − 805 = only 25 ms between the two.",
        "Wrong: 2 ms."],
    e: "Distributed tracing shows where time is lost across several services." },
  { t: "sortie", cl: "txt",
    q: "The SLO for `commandes` is 99.9% availability per 30-day month. What does this dashboard say?",
    c: `SLO availability commandes       target 99.9% / 30 days
Measured availability            99.93%
Total error budget               43 min
Error budget consumed            30 min  (70%)`,
    o: ["About 13 minutes of acceptable downtime remain this month: be careful with risky production releases",
        "The SLO is missed", "The service was unavailable 99.93% of the time", "You should aim for 100%"],
    x: ["Correct: 0.1% of 30 days ≈ 43 minutes of budget. 13 remain.",
        "Wrong: 99.93% is above the 99.9% target.",
        "Wrong: that is availability, not unavailability.",
        "Wrong: 100% is impossible and would freeze all change; the error budget is precisely for taking measured risks."],
    e: "SLI = the measurement; SLO = the objective; error budget = 100% − SLO." }
]});

/* ---------- 4.2 Cloud Native Ecosystem and Principles ---------- */
(window.KQB_EN = window.KQB_EN || []).push({ bank: "kcna-4.2", qs: [
  { t: "yaml",
    q: "Since moving to 3 replicas, customers get logged out at random. Which principle does this Deployment break?",
    c: `containers:
- name: front
  image: registry.cloudpizza.fr/front:3.1
  env:
  - name: SESSIONS_DIR
    value: /tmp/sessions        # customers' carts are stored here
replicas: 3`,
    o: ["Stateless processes: sessions are stored in each Pod, while a customer's requests land on different Pods",
        "Config in the environment", "Logs as event streams", "Dev/prod parity"],
    x: ["Correct: 12-factor, factor VI: shared state goes into an external service (redis, database), so any Pod can serve any request.",
        "Wrong: the configuration is indeed passed through an environment variable.",
        "Wrong: nothing here is about logs.",
        "Wrong: nothing here is about differences between environments."],
    e: "A Pod must be able to disappear at any moment without losing data: that is what allows free scaling and updates." },
  { t: "yaml",
    q: "What does this Knative resource do?",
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
    o: ["It deploys the invoice generator in serverless mode: 0 Pods when there are no requests, and Pods created on demand",
        "It creates a classic Kubernetes ClusterIP Service",
        "It runs the generator once a day",
        "It disables the generator"],
    x: ["Correct: Knative Serving handles routing and autoscaling, down to zero. The trade-off: a cold start on the first request.",
        "Wrong: it is a Knative resource (`serving.knative.dev`), which creates much more than a Service.",
        "Wrong: that would be a CronJob.",
        "Wrong: `min-scale: 0` allows a full stop when there is no traffic, nothing more."],
    e: "Serverless on Kubernetes: Knative, OpenFaaS, KEDA (event-driven autoscaling)." }
]});

/* ---------- Added 2026-12-02: D3 and D4 ---------- */

/* 3.2 Debugging */
(window.KQB_EN = window.KQB_EN || []).push({ bank: "kcna-3.2", qs: [
  { t: "sortie", cl: "sh",
    q: "In production, orders show up in the staging database. What should be done?",
    c: `$ kubectl exec -n cloudpizza deploy/commandes -- env | grep DB_
DB_HOST=postgres.recette.svc.cluster.local
DB_PORT=5432`,
    o: ["Fix `DB_HOST` in the prod configuration (in Git), then restart the Pods, because environment variables are only read at startup",
        "Run `kubectl exec … -- export DB_HOST=postgres` in each Pod",
        "Restart CoreDNS, which resolves the name incorrectly",
        "Add a NetworkPolicy that blocks the `recette` namespace"],
    x: ["Correct: the prod configuration points to the staging database. You fix the source, then `kubectl rollout restart` (or the GitOps deployment) recreates the Pods with the right value.",
        "Wrong: an `export` in a separate shell doesn't change the environment of the process already running, and would disappear at restart anyway.",
        "Wrong: DNS works fine: it resolves the name it is given, and that name is wrong.",
        "Wrong: that would cut access without fixing the configuration, and the application would start failing."],
    e: "`exec … -- env` shows the configuration the process actually sees. A corrected environment variable only applies to new Pods." },
  { t: "sortie", cl: "sh",
    q: "What must be done before this tunnel can be used?",
    c: `$ kubectl port-forward pod/commandes-7c9d4-qz8wn 8080:8080
error: unable to forward port because pod is not running. Current status=Pending`,
    o: ["Understand why the Pod is Pending (`kubectl describe pod`, scheduling events): port-forward requires a running Pod",
        "Choose another local port; 8080 is already taken",
        "Rerun the command with `sudo`",
        "Create a NodePort Service instead"],
    x: ["Correct: the tunnel ends inside the Pod. As long as it isn't placed and started, there is nothing to reach. It is a troubleshooting problem first.",
        "Wrong: a busy local port would give `address already in use`.",
        "Wrong: it isn't about permissions on the local machine.",
        "Wrong: a Service would send no traffic to a Pod that isn't running."],
    e: "Application debugging only once the Pod is running. A Pending Pod is a troubleshooting matter (scheduling, resources, PVC…)." },
  { t: "sortie", cl: "sh",
    q: "Malik has finished investigating and exited the debug container's shell. How do you remove this container from the Pod?",
    c: `$ kubectl get pod paiement-8f4c9-k2x7d -o jsonpath='{.spec.ephemeralContainers[*].name}'
debugger-x7k2p`,
    o: ["You can't: it stays declared in the Pod (stopped, never restarted) until the Pod is replaced",
        "`kubectl debug paiement-8f4c9-k2x7d --remove debugger-x7k2p`",
        "`kubectl edit pod` and delete the container's line",
        "`kubectl delete container debugger-x7k2p`"],
    x: ["Correct: an ephemeral container can't be removed. Its process stopped with the shell, and it will disappear with the Pod (at the next deployment, for example).",
        "Wrong: this option doesn't exist.",
        "Wrong: the list of ephemeral containers can't be modified afterwards.",
        "Wrong: `container` is not a Kubernetes object type."],
    e: "Ephemeral container: added to a live Pod, never restarted, impossible to remove. It lives and dies with the Pod." }
]});

/* 3.1 Application Delivery */
(window.KQB_EN = window.KQB_EN || []).push({ bank: "kcna-3.1", qs: [
  { t: "yaml", cf: "argocd/cloudpizza-prod.yaml",
    q: "Git declares 3 replicas for `front`. Jade runs `kubectl scale deploy front --replicas=6`. What does Argo CD do with this configuration?",
    c: `spec:
  source:
    repoURL: https://git.cloudpizza.fr/plateforme/deploiements.git
    path: environnements/prod
  syncPolicy:
    automated:
      prune: true`,
    o: ["It flags the application `OutOfSync`, but doesn't put back 3 replicas by itself, because `selfHeal` isn't enabled",
        "It immediately puts back 3 replicas",
        "It modifies Git to record 6 replicas",
        "It deletes the Deployment, because of `prune: true`"],
    x: ["Correct: automated sync triggers on a change in Git. Without `selfHeal: true`, a change made in the cluster is only detected.",
        "Wrong: you would need `selfHeal: true` to correct drift automatically.",
        "Wrong: the GitOps agent reads Git; it never writes to it.",
        "Wrong: `prune` deletes objects removed from Git. The Deployment is still in Git."],
    e: "`automated` = apply changes from Git. `selfHeal` = also undo changes made by hand. `prune` = delete what has disappeared from Git." },
  { t: "sortie", cl: "sh",
    q: "The chart declares `replicas: 2` in `values.yaml`, and `values-prod.yaml` contains `replicas: 5`. How many replicas will the release have?",
    c: `$ helm install commandes ./chart-commandes -f values-prod.yaml --set replicas=3`,
    o: ["3: `--set` beats `-f`, which beats the chart's `values.yaml`",
        "5: the prod file beats everything",
        "2: the chart's values can't be overridden",
        "Helm refuses: two different values for the same field"],
    x: ["Correct: increasing priority order: the chart's `values.yaml`, then the `-f` files (in order), then `--set`.",
        "Wrong: `--set` is applied after the `-f` files.",
        "Wrong: overriding defaults is the whole point of `values.yaml`.",
        "Wrong: Helm merges the values; the last source wins."],
    e: "Helm: chart `values.yaml` < `-f file.yaml` < `--set`. The most specific source wins." },
  { t: "sortie", cl: "txt",
    q: "This CI pipeline just failed at the scan step. What is the state of production?",
    c: `✓ Tests                 12 s
✓ Build the image       48 s
✗ Scan the image
  registry.cloudpizza.fr/commandes:a1b2c3 (debian 12.5)
  Total: 1 (CRITICAL: 1)
  │ openssl │ CVE-2026-1234 │ CRITICAL │ 3.0.11 │ 3.0.14 │
  Error: Process completed with exit code 1.
○ Publish               (skipped)`,
    o: ["Unchanged: the image wasn't published, so nothing can deploy it. Production keeps the previous version",
        "The new version is deployed, with a warning",
        "Production is stopped until the vulnerability is fixed",
        "The image is published, but marked \"vulnerable\" in the registry"],
    x: ["Correct: `--exit-code 1` makes the step fail, the pipeline stops and publishing is skipped. You need to update openssl (3.0.14) and rerun.",
        "Wrong: the pipeline stopped before publishing.",
        "Wrong: a CI failure has no effect on what is already running.",
        "Wrong: the \"Publish\" step wasn't run."],
    e: "A pipeline stops at the first failing step. A blocking scan keeps a vulnerable image from reaching the registry." }
]});

/* 4.1 Observability */
(window.KQB_EN = window.KQB_EN || []).push({ bank: "kcna-4.1", qs: [
  { t: "yaml",
    q: "The error rate of `commandes` rises to 8% for 4 minutes, then drops back to 1%. What does this rule do?",
    c: `- alert: CommandesTropDErreurs
  expr: |
    sum(rate(http_requests_total{service="commandes",code=~"5.."}[5m]))
      / sum(rate(http_requests_total{service="commandes"}[5m])) > 0.05
  for: 10m`,
    o: ["Nothing is sent: the condition must stay true for 10 consecutive minutes before the alert fires",
        "An alert is sent as soon as the rate exceeds 5%",
        "An alert is sent 10 minutes after the spike, even if it is over",
        "Prometheus restarts `commandes`"],
    x: ["Correct: during the 4 minutes, the alert is waiting (`pending`), then it becomes inactive again. `for` avoids alerts on brief spikes.",
        "Wrong: without `for`, that would be the case. Here, 10 continuous minutes are needed.",
        "Wrong: if the condition becomes false again, the counter restarts from zero.",
        "Wrong: Prometheus measures and alerts; it doesn't act on applications."],
    e: "`expr` = the condition, `for` = how long it must stay true. Alertmanager then sends the notification." },
  { t: "sortie", cl: "txt",
    q: "What is the `trace_id` field in this log line for?",
    c: `{"ts":"2026-12-02T12:41:07Z","level":"error","service":"paiement",
 "msg":"authorization denied","commande":"C-4812","trace_id":"4bf92f3577b34da6"}`,
    o: ["Finding the full trace of this request (for example in Jaeger), with every service it went through and their durations",
        "Identifying the Pod that wrote the log",
        "Encrypting the log line",
        "Counting the number of errors in Prometheus"],
    x: ["Correct: the `trace_id` links the log to the trace. You go from the symptom (the log) to the request's full path.",
        "Wrong: the Pod is added by the collection agent (Kubernetes metadata), not by the `trace_id`.",
        "Wrong: it is an identifier, not an encryption key.",
        "Wrong: a unique identifier must never become a Prometheus label (cardinality explosion)."],
    e: "Structured logs + `trace_id` = correlation between logs and traces. That is what makes the three signals complementary." }
]});

/* 4.2 Ecosystem & principles */
(window.KQB_EN = window.KQB_EN || []).push({ bank: "kcna-4.2", qs: [
  { t: "yaml",
    q: "After receiving SIGTERM, the `commandes` application can take up to 45 seconds to finish the orders in progress. What happens at every deployment?",
    c: `spec:
  terminationGracePeriodSeconds: 30
  containers:
  - name: api
    image: registry.cloudpizza.fr/commandes:a1b2c3`,
    o: ["After 30 s, Kubernetes sends SIGKILL: orders still in progress are lost. The grace period must be increased (for example to 60 s)",
        "Kubernetes waits for the orders to finish, however long it takes",
        "The Pod is stopped immediately, without SIGTERM",
        "The deployment is blocked until the orders are finished"],
    x: ["Correct: SIGTERM, then a wait of `terminationGracePeriodSeconds`, then SIGKILL. The period must cover the application's clean shutdown.",
        "Wrong: the wait is capped by `terminationGracePeriodSeconds`.",
        "Wrong: SIGTERM is always sent first.",
        "Wrong: the rolling update continues. The old Pods are simply killed at the end of the period."],
    e: "Graceful shutdown (12-factor, \"disposability\"): the application handles SIGTERM, and the grace period must give it time to finish." }
]});

/* 4.3 Community & collaboration */
(window.KQB_EN = window.KQB_EN || []).push({ bank: "kcna-4.3", qs: [
  { t: "sortie", cl: "txt",
    q: "Inès proposed a fix to the French documentation. Why hasn't her pull request been merged yet?",
    c: `PR #48412 · kubernetes/website
Labels : language/fr · lgtm · cncf-cla: yes
k8s-ci-robot : This PR is NOT APPROVED
  Needs approval from an approver in each of these files:
  - content/fr/OWNERS`,
    o: ["The `/approve` from an approver declared in the relevant OWNERS file is missing",
        "The CNCF CLA signature is missing",
        "Any change first requires a KEP",
        "Only TOC members can merge a PR"],
    x: ["Correct: a reviewer gave `/lgtm`, but merging waits for approval from an approver listed in OWNERS. The bot then merges automatically.",
        "Wrong: the `cncf-cla: yes` label shows the CLA is signed.",
        "Wrong: KEPs are for significant Kubernetes enhancements, not a documentation fix.",
        "Wrong: the CNCF TOC doesn't merge PRs. The approvers declared in OWNERS files do."],
    e: "In the Kubernetes project: `/lgtm` (review) + `/approve` (approver in OWNERS) → automatic merge by the bot." }
]});
