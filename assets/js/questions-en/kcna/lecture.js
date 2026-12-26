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
    o: ["`COPY . .` copies all the code before `RUN pip install`, invalidating the cache",
        "The `slim` image keeps no cache between builds",
        "`WORKDIR` invalidates the cache of the layers after it",
        "`CMD` forces every layer to be rebuilt"],
    x: ["Correct: `COPY . .` copies all the code before `RUN pip install`, so the slightest change invalidates that layer's cache and all the following ones. First copy `requirements.txt` alone, run `pip install`, then copy the rest of the code.",
        "Wrong: the build cache doesn't depend on the chosen base image.",
        "Wrong: `WORKDIR` just creates the working directory. Its layer stays cached as long as it doesn't change.",
        "Wrong: `CMD` only defines the startup command (metadata)."],
    e: "Each instruction creates a layer. If a layer changes, all the following ones are rebuilt: put what changes least often first." },
  { t: "sortie", cl: "sh",
    q: "What is missing for this Pod to start?",
    c: `$ kubectl describe pod rapports-28911… | tail -3
  Warning  Failed   kubelet  Failed to pull image "registry.cloudpizza.fr/rapports:2.0":
           failed to authorize: failed to fetch oauth token: unexpected status: 401 Unauthorized
  Warning  Failed   kubelet  Error: ErrImagePull`,
    o: ["An `imagePullSecret` for the registry",
        "Tag `2.0` is missing",
        "The node can't reach the registry's network",
        "The registry only accepts digest references"],
    x: ["Correct: 401 Unauthorized = the registry requires authentication the kubelet didn't provide. Credentials are needed: an `imagePullSecret` in the Pod (or its ServiceAccount).",
        "Wrong: a missing tag would give `manifest unknown` or `not found`.",
        "Wrong: without network, there'd be no answer at all (timeout). Here the registry answered 401.",
        "Wrong: registries accept tags. The 401 is about authentication, not reference format."],
    e: "\"unauthorized\" = missing or wrong credentials; \"manifest unknown\" = image or tag not found." },
  { t: "yaml",
    q: "Which image will the kubelet actually download?",
    c: `containers:
- name: cuisine
  image: registry.cloudpizza.fr/cuisine:1.4@sha256:e02b3f41...`,
    o: ["The digest's",
        "Tag 1.4's; the digest is just a comment",
        "Tag 1.4's, after checking the digest matches",
        "None: a reference with tag and digest is rejected"],
    x: ["Correct: when a digest is present (`sha256:e02b3f41...`), it is authoritative, wherever tag 1.4 points. The tag is only informative for humans.",
        "Wrong: it is the other way around.",
        "Wrong: the tag isn't resolved. Only the digest is used for the pull.",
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
    o: ["The API server rejects it: the selector doesn't match the template labels",
        "The Deployment is created, but no Pod appears",
        "Pods are created, but the Deployment doesn't count them",
        "Kubernetes aligns the selector with the template labels"],
    x: ["Correct: the selector (`app: front`) doesn't match the template labels (`app: site`). For a Deployment, API server validation requires it (\"selector does not match template labels\").",
        "Wrong: validation happens before creation; nothing is created.",
        "Wrong: validation happens before creation; nothing is created.",
        "Wrong: Kubernetes never rewrites an invalid manifest."],
    e: "A Deployment's selector must match its template's labels, otherwise it couldn't find its own Pods." },
  { t: "sortie", cl: "sh",
    q: "Why are there two ReplicaSets for a single Deployment?",
    c: `$ kubectl get rs -l app=commandes
NAME                   DESIRED   CURRENT   READY   AGE
commandes-6f9b8c7d4    0         0         0       12d
commandes-7c5d9f8b6    3         3         3       2h`,
    o: ["The old one is kept at 0 for rollback",
        "The first ReplicaSet is broken and must be deleted by hand",
        "The Deployment is scaling across two zones",
        "A rollout is stuck"],
    x: ["Correct: an update happened 2 h ago. Each template version creates a ReplicaSet; old ones stay (at 0) in the history, which enables `kubectl rollout undo`.",
        "Wrong: it is normal, at 0 replicas. How many are kept depends on `revisionHistoryLimit` (10 by default).",
        "Wrong: a Deployment doesn't create a ReplicaSet per zone.",
        "Wrong: a stuck rollout would leave Pods in both ReplicaSets. Here the old one is at 0."],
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
    o: ["The migration failed three times: the Job gives up and goes Failed",
        "The Job is still running and will retry forever",
        "It succeeded on the 3rd try, Error Pods are normal",
        "The Job was suspended after two parallel failures"],
    x: ["Correct: the migration failed three times. With `backoffLimit: 2` (1 try + 2 retries) and `restartPolicy: Never`, each try creates a new Pod, then the Job goes `Failed`. The Pods' logs explain the error.",
        "Wrong: the status is `Failed` and the number of attempts is limited.",
        "Wrong: COMPLETIONS is 0/1.",
        "Wrong: their ages (4, 3 and 2 minutes) show they ran one after another, and the Job is `Failed`, not suspended."],
    e: "A Job retries up to `backoffLimit`, with an increasing delay between attempts." },
  { t: "yaml",
    q: "When does this CronJob fire?",
    c: `spec:
  schedule: "*/15 9-23 * * *"
  timeZone: "Europe/Paris"`,
    o: ["Every 15 minutes, from 9:00 to 23:45",
        "At 9:15 and 23:15 every day",
        "Every 15 minutes, from 9:00 to 23:00, on weekdays",
        "On the 15th of each month, between 9:00 and 23:00"],
    x: ["Correct: field 1 = minutes (`*/15`: 0, 15, 30, 45), field 2 = hours (9 to 23), then day of month, month and day of week (all, so every day).",
        "Wrong: `*/15` means \"every 15 minutes\", not \"at minute 15\".",
        "Wrong: day of week (5th field) is `*`: every day, weekends included.",
        "Wrong: day of month is the 3rd field, here `*`."],
    e: "Cron format: minute, hour, day of month, month, day of week." },
  { t: "yaml",
    q: "Jade changes `LOG_LEVEL: \"debug\"` in the ConfigMap. What do the `commandes` Pods that are already running see?",
    c: `containers:
- name: commandes
  envFrom:
  - configMapRef: { name: commandes-config }`,
    o: ["Nothing, until they restart",
        "They switch to debug after the kubelet sync",
        "They restart automatically to pick up the new value",
        "Only Pods recreated after the change switch to debug"],
    x: ["Correct: environment variables are read at startup. The Pods must be restarted (`kubectl rollout restart`). Only ConfigMaps mounted as files (without subPath) update, and the app must re-read the file.",
        "Wrong: that would only be true for a volume, and if the app re-reads the file.",
        "Wrong: Kubernetes doesn't restart Pods when a ConfigMap changes.",
        "Wrong: true, but the question is about Pods already running: they see nothing."],
    e: "Environment variable = read once, at startup. Mounted file = updated, with a delay." },
  { t: "sortie", cl: "sh",
    q: "What does `1/2` mean in the READY column?",
    c: `$ kubectl get pod commandes-7c5d9f8b6-xk2lp
NAME                        READY   STATUS    RESTARTS   AGE
commandes-7c5d9f8b6-xk2lp   1/2     Running   0          5m`,
    o: ["1 of 2 containers ready: Pod not Ready",
        "The Pod was started on 1 node out of 2",
        "One out of two Deployment replicas is ready",
        "1 of 2 containers ready: the Pod gets half the traffic"],
    x: ["Correct: READY = ready containers / containers in the Pod. A Pod is Ready only if **all** its containers are; so it gets no traffic.",
        "Wrong: a Pod always runs on a single node.",
        "Wrong: it is the READY column of `kubectl get deploy` that counts replicas.",
        "Wrong: there's no half-traffic. A non-Ready Pod is removed from endpoints."],
    e: "In `get pods`, READY counts containers; in `get deploy`, it counts Pods." },
  { t: "sortie", cl: "sh",
    q: "How do you fix this manifest?",
    c: `$ kubectl apply -f cuisine.yaml
error: resource mapping not found for name: "cuisine" namespace: "" from "cuisine.yaml":
no matches for kind "Deployment" in version "v1"
ensure CRDs are installed first`,
    o: ["`apiVersion: apps/v1`",
        "Installing the Deployments CRD",
        "`apiVersion: apps/v1beta1`",
        "`kind: deployment`, in lowercase"],
    x: ["Correct: `v1` is the \"core\" group (Pod, Service, ConfigMap…). Deployment, StatefulSet and DaemonSet belong to the `apps` API group, as `apps/v1`.",
        "Wrong: Deployment is a native resource, not a CRD. The message suggests a CRD because that is the most common cause of an unknown `kind`.",
        "Wrong: that old version was removed long ago. The current group is `apps/v1`.",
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
    o: ["A control plane taint that isn't tolerated",
        "The 4th node's Pod crashed and awaits restart",
        "The 4th node lacks CPU",
        "The DaemonSet has a nodeSelector excluding a node"],
    x: ["Correct: DESIRED is 3: the controller itself excludes cp1, because of its `node-role.kubernetes.io/control-plane:NoSchedule` taint the DaemonSet doesn't tolerate. A toleration is needed to go there.",
        "Wrong: DESIRED is 3: no 4th Pod is even planned.",
        "Wrong: a lack of resources would leave a Pending Pod, but it would count in DESIRED.",
        "Wrong: possible in theory, but the 4th node is the control plane: its taint is the most likely explanation."],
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
    o: ["The one in the current context (`cluster-lyon`)",
        "Prod's, the first context in the list",
        "The one in the prod cluster's `default` namespace",
        "None: `--context` must always be given"],
    x: ["Correct: without `--context` or `-n`, kubectl uses the current context (marked *) and its default namespace: `franchise-lyon` on `cluster-lyon`.",
        "Wrong: the order of the list doesn't matter; only the asterisk does.",
        "Wrong: neither the cluster nor the namespace are those. The current context sets both.",
        "Wrong: it is optional… and that is precisely the danger."],
    e: "Before a destructive command: `kubectl config current-context`. Many teams show the context in their shell prompt." },
  { t: "sortie", cl: "sh",
    q: "Malik is sure the Pods exist. Why this response?",
    c: `$ kubectl get pods
No resources found in default namespace.`,
    o: ["They are in a namespace other than the context's (`default`)",
        "They were deleted by a recent rollout",
        "Malik may only list his own namespace",
        "The context points to a different cluster"],
    x: ["Correct: kubectl searches the context's namespace, here `default`. The Pods are in `cloudpizza`: use `-n cloudpizza` or `-A`.",
        "Wrong: nothing suggests it; the answer explicitly says \"in default namespace\".",
        "Wrong: without permission, you'd get a `Forbidden` error.",
        "Wrong: possible in general, but the message shows the `default` namespace: that's the obvious lead."],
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
    o: ["None",
        "3: one shared label is enough",
        "3, since the Service ignores labels it can't find",
        "Those with `tier: web`, whatever the others"],
    x: ["Correct: a Pod must carry **all** the selector's labels, and `tier: web` is missing. Conditions add up (logical AND): the Service will have no endpoints.",
        "Wrong: that would be a logical OR, which selectors don't do.",
        "Wrong: every label in the selector must be present with the same value.",
        "Wrong: every selector label must match, not just one."],
    e: "A selector is a list of conditions, all mandatory. Pods can have other labels on top." },
  { t: "sortie", cl: "sh",
    q: "What does this warning mean?",
    c: `$ kubectl version
Client Version: v1.34.1
Server Version: v1.31.4
WARNING: version difference between client (1.34) and server (1.31) exceeds the supported minor version skew of +/-1`,
    o: ["kubectl is 3 minors ahead, outside the supported range",
        "The cluster will be upgraded to 1.34 automatically",
        "The client is too old for this API server",
        "Write commands will be rejected by the API server"],
    x: ["Correct: kubectl may be one minor version ahead or behind the API server. Here it is 3 ahead: it often works, but nothing is guaranteed.",
        "Wrong: kubectl never upgrades the cluster.",
        "Wrong: it is the client that is newer (1.34 versus 1.31).",
        "Wrong: it's just a warning. Nothing is rejected because of the version."],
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
    o: ["Not enough reservable CPU, plus a taint",
        "Both workers are at 100% real CPU usage",
        "The Pod requests more CPU than its limit",
        "The namespace's CPU quota is reached"],
    x: ["Correct: the 2 workers lack free CPU in terms of requests, and the 3rd node is the control plane, protected by a taint. The scheduler compares the Pod's **requests** to what remains reservable on each node.",
        "Wrong: a Pending Pod has never started.",
        "Wrong: a request above the limit would be rejected at creation. The Pod wouldn't exist.",
        "Wrong: a reached quota makes Pod creation fail. It wouldn't be Pending."],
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
    o: ["It stays Pending",
        "It is placed in the nearest zone",
        "It is placed anywhere, the rule being a preference",
        "It is placed, then evicted for lack of a matching zone"],
    x: ["Correct: the rule is required (`required…`) and no node is in zone `eu-west-3c`. A `required` affinity is a strict condition, like a nodeSelector.",
        "Wrong: Kubernetes has no notion of \"closest zone\".",
        "Wrong: that would be the case for `preferredDuringScheduling…`.",
        "Wrong: the Pod is never placed. And `IgnoredDuringExecution` evicts nothing."],
    e: "`required` = mandatory, `preferred` = if possible. `IgnoredDuringExecution` = a Pod already placed isn't moved if labels change." },
  { t: "yaml",
    q: "The GPU nodes carry the taint `dedie=gpu:NoSchedule`. Where can this Pod be placed?",
    c: `tolerations:
- key: dedie
  operator: Equal
  value: gpu
  effect: NoSchedule`,
    o: ["On every node, GPU nodes included",
        "Only on GPU nodes",
        "Only on nodes without taints",
        "On GPU nodes first, elsewhere otherwise"],
    x: ["Correct: a toleration allows, it doesn't attract. The Pod can go on GPU nodes **and** regular nodes. To send it there, you also need a nodeSelector or affinity.",
        "Wrong: the toleration doesn't force it onto these nodes.",
        "Wrong: the toleration is enough to be placed; there is just no guarantee of landing on a GPU node.",
        "Wrong: a toleration gives no priority. The scheduler doesn't prefer GPU nodes."],
    e: "Taint = the node repels. Toleration = the Pod accepts. Affinity/nodeSelector = the Pod prefers or requires." },
  { t: "yaml",
    q: "What happens when this manifest is applied?",
    c: `resources:
  requests:
    cpu: 500m
  limits:
    cpu: 250m`,
    o: ["The API server rejects it: the limit is lower than the request",
        "The Pod gets 500m reserved, but is capped at 250m",
        "The request is lowered to the limit's value",
        "The Pod is placed, then permanently throttled"],
    x: ["Correct: validation requires request ≤ limit for each resource. The manifest is rejected.",
        "Wrong: that would be inconsistent, and validation prevents it.",
        "Wrong: Kubernetes doesn't fix manifests.",
        "Wrong: rejection happens before the Pod is even created."],
    e: "Request = reserved for placement. Limit = ceiling. Always request ≤ limit." },
  { t: "yaml",
    q: "What is the QoS class of this Pod (a single container)?",
    c: `resources:
  requests: { cpu: 500m, memory: 512Mi }
  limits:   { cpu: 500m, memory: 512Mi }`,
    o: ["Guaranteed",
        "Burstable",
        "BestEffort",
        "Critical"],
    x: ["Correct: requests = limits for CPU and memory. It's the best-protected class: these Pods are evicted last when the node runs short of memory.",
        "Wrong: Burstable = requests are set, but not equal to the limits everywhere.",
        "Wrong: BestEffort = no request or limit.",
        "Wrong: this QoS class doesn't exist (there are PriorityClasses, which are something else)."],
    e: "QoS: Guaranteed (requests = limits), Burstable (at least one request), BestEffort (nothing)." },
  { t: "sortie", cl: "sh",
    q: "What does this output show?",
    c: `$ kubectl get hpa commandes
NAME        REFERENCE              TARGETS         MINPODS   MAXPODS   REPLICAS
commandes   Deployment/commandes   cpu: 140%/70%   3         4         4`,
    o: ["The HPA is capped by `maxReplicas`",
        "The HPA is broken because usage exceeds 100%",
        "The HPA will scale down",
        "The Pods use 140% of their CPU limit"],
    x: ["Correct: the HPA is at its maximum (4) and load stays at twice the target. It would want 8 Pods (4 × 140/70), but `maxReplicas` stops it at 4: it should be raised.",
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
    o: ["`targetPort` must be 3000",
        "`port` must be 3000, like the container",
        "The selector doesn't target the livraison Pods",
        "`containerPort: 3000` is missing in the Pod"],
    x: ["Correct: `targetPort` must be the port the container actually listens on. `port` = the Service port (what clients call), `targetPort` = the container port. Traffic arrives on 8080, where nothing listens.",
        "Wrong: `port` can stay at 80; it is the destination that is wrong.",
        "Wrong: with a wrong selector, there would be no endpoints and the connection would fail differently (no \"refused\" coming from a Pod).",
        "Wrong: `containerPort` is informational. Traffic reaches port 3000 even without it, if `targetPort` is right."],
    e: "\"connection refused\" = you did reach a machine, but nothing listens on that port." },
  { t: "sortie", cl: "sh",
    q: "A Pod in the `recette` namespace must call the `commandes` Service in the `cloudpizza` namespace. Which name should it use?",
    c: `$ kubectl run -it test --rm --image=busybox:1.36 -n recette -- nslookup commandes
** server can't find commandes.recette.svc.cluster.local: NXDOMAIN
$ kubectl run -it test --rm --image=busybox:1.36 -n recette -- nslookup commandes.cloudpizza
Name:    commandes.cloudpizza.svc.cluster.local
Address: 10.96.44.12`,
    o: ["`commandes.cloudpizza`",
        "`commandes`, DNS searches every namespace",
        "`commandes.recette.svc.cluster.local`",
        "`cloudpizza.commandes`"],
    x: ["Correct: `<service>.<namespace>` is completed by the `svc.cluster.local` search domain (the full name is `commandes.cloudpizza.svc.cluster.local`).",
        "Wrong: the short name is looked up in the Pod's namespace (`recette`): NXDOMAIN.",
        "Wrong: this name targets a `commandes` Service in `recette`, which doesn't exist.",
        "Wrong: the order is service, then namespace."],
    e: "A Service's full DNS name: `<service>.<namespace>.svc.cluster.local`." },
  { t: "sortie", cl: "sh",
    q: "What does `80:31234/TCP` mean?",
    c: `$ kubectl get svc front-test
NAME         TYPE       CLUSTER-IP     EXTERNAL-IP   PORT(S)        AGE
front-test   NodePort   10.96.80.21    <none>        80:31234/TCP   2m`,
    o: ["Port 80 on the ClusterIP, 31234 on every node",
        "Traffic goes from the Pod's port 80 to the container's 31234",
        "Port 80 on the ClusterIP, 31234 on the Pod's node",
        "Port 31234 opened to the Internet by the cloud provider"],
    x: ["Correct: a NodePort opens the same port (30000-32767 by default) on **every** node, which forward to the Pods.",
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
    o: ["A canary: 90% / 10% of `/api` requests",
        "A blue/green: everything goes to `commandes`, `commandes-v2` waits",
        "A/B testing: 10% of customers stay on v2",
        "A mirror: v2 receives a copy of 10% of traffic"],
    x: ["Correct: 90% of `/api` requests go to the stable version, 10% to v2. The Gateway API natively splits traffic by weight.",
        "Wrong: in blue/green, you switch 100% at once.",
        "Wrong: weights are shares of requests, not identified customers.",
        "Wrong: with weights, requests are split, not copied. Mirroring is a separate filter."],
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
    o: ["It's a headless Service, returning the Pod IPs",
        "The Service has three ClusterIPs, one per zone",
        "They're the IPs of the cluster's three nodes",
        "CoreDNS returns every IP ever assigned to the Service"],
    x: ["Correct: with `ClusterIP: None`, DNS returns the Pod IPs directly. No virtual IP, no kube-proxy load balancing: the client chooses. With a StatefulSet, each Pod also has its own name (`postgres-0.postgres`).",
        "Wrong: CLUSTER-IP is None.",
        "Wrong: it is the expected behavior of a headless Service.",
        "Wrong: a Service doesn't accumulate IPs. These are the ready Pods'."],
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
    o: ["StorageClass `rapid` doesn't exist",
        "No static PV matches the requested size",
        "You must wait for a Pod to use the PVC",
        "The CSI driver is down"],
    x: ["Correct: it's a typo (the class is called `rapide`). The message is explicit: no provisioner can create the volume.",
        "Wrong: the PVC requests a specific class. The problem is that this class can't be found.",
        "Wrong: with `WaitForFirstConsumer`, the message would be \"waiting for first consumer\", and the class would exist.",
        "Wrong: the driver wasn't even reached: the class can't be found."],
    e: "A Pending PVC: read its events. Class not found, waiting for the first Pod, or CSI driver failure." },
  { t: "sortie", cl: "sh",
    q: "The `rapports-web` Deployment (3 replicas) shares a `ReadWriteOnce` PVC. Only one Pod starts. Why?",
    c: `$ kubectl describe pod rapports-web-6d8f…-k2x9p | tail -3
  Warning  FailedAttachVolume  attachdetach-controller  Multi-Attach error for volume "pvc-91c2…"
           Volume is already used by pod(s) rapports-web-6d8f…-a1b2c`,
    o: ["RWO: only one node can attach it",
        "The volume is full",
        "The other Pods aren't allowed to write to it",
        "RWO: only one Pod can mount it, even on the same node"],
    x: ["Correct: `ReadWriteOnce` = the volume can be attached to a single node at a time; Pods on other nodes can't attach it. To share across nodes, use a `ReadWriteMany` volume, or give each Pod its own PVC (StatefulSet).",
        "Wrong: the message is about attachment, not space.",
        "Wrong: it isn't a question of permissions but of attachment.",
        "Wrong: a single Pod is `ReadWriteOncePod`. With RWO, several Pods on the **same** node can mount it."],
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
    o: ["Kept, but no longer bound or reused",
        "The disk was wiped and awaits a new PVC",
        "The volume is being deleted",
        "The volume is available for a new PVC"],
    x: ["Correct: `Released` + `Retain`: the volume and its data are kept, but it's bound to no PVC and isn't reused automatically. An admin must decide (recover the data, then delete or reuse the volume by hand).",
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
    o: ["`view`, only in `cloudpizza`",
        "Read access cluster-wide, since `view` is a ClusterRole",
        "No rights: a RoleBinding can't reference a ClusterRole",
        "`view` in `cloudpizza`, Secrets included"],
    x: ["Correct: Malik gets the `view` ClusterRole's read rights, but only in `cloudpizza`. The **binding** sets the scope: a RoleBinding limits the ClusterRole to its namespace.",
        "Wrong: you would need a ClusterRoleBinding for the whole cluster.",
        "Wrong: it is allowed, and very handy for reusing common roles.",
        "Wrong: `view` only grants read access, and not to Secrets."],
    e: "ClusterRole = a reusable set of permissions. RoleBinding = within a namespace; ClusterRoleBinding = everywhere." },
  { t: "sortie", cl: "sh",
    q: "What does this command tell you?",
    c: `$ kubectl auth can-i create deployments --as=malik -n cloudpizza
no
$ kubectl auth can-i list pods --as=malik -n cloudpizza
yes`,
    o: ["List Pods: yes; create a Deployment: no",
        "Malik doesn't exist in the cluster",
        "The commands were run by Malik himself",
        "Malik has read access to the whole namespace"],
    x: ["Correct: Malik can list Pods in `cloudpizza`, but can't create a Deployment there. `--as` lets an admin test another user's permissions, without their password.",
        "Wrong: Kubernetes doesn't store users; it evaluates the RBAC rules for that name.",
        "Wrong: `--as` is impersonation by the admin, who must have the `impersonate` permission.",
        "Wrong: we know nothing about other actions. Only two were tested."],
    e: "`kubectl auth can-i` = check a permission; `--list` = every permission in the namespace." },
  { t: "sortie", cl: "sh",
    q: "Which component rejected this Pod?",
    c: `$ kubectl apply -f debug.yaml
Error from server (Forbidden): error when creating "debug.yaml": pods "debug" is forbidden:
violates PodSecurity "restricted:latest": privileged (container "debug" must not set
securityContext.privileged=true)`,
    o: ["Pod Security Admission",
        "The node's kubelet",
        "RBAC",
        "The scheduler"],
    x: ["Correct: the Pod Security admission controller, built into the API server. Admission happens after authentication and authorization, before writing to etcd. The namespace enforces the `restricted` profile.",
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
    o: ["Only `app: commandes` Pods in the same namespace, on port 5432",
        "`app: commandes` Pods in every namespace",
        "All Pods in the namespace, on port 5432",
        "Nobody: `default-deny` always wins"],
    x: ["Correct: only `app: commandes` Pods in the **same** namespace, on port 5432. A `podSelector` alone in `from` only targets the policy's namespace.",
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
    o: ["A referenced Secret is missing",
        "The application crashes at startup",
        "The registry rejects the image",
        "The node is short of memory"],
    x: ["Correct: the Pod references a Secret that doesn't exist in the namespace, so the container can't be created. `CreateContainerConfigError` = the container's configuration (Secret, ConfigMap, key) can't be found.",
        "Wrong: the application hasn't even started (that would be CrashLoopBackOff).",
        "Wrong: that would be `ErrImagePull` / `ImagePullBackOff`.",
        "Wrong: the Pod was placed; it is its configuration that is missing."],
    e: "The Secret must exist in the **same** namespace as the Pod." },
  { t: "sortie", cl: "sh",
    q: "What does the `Init:0/1` status mean?",
    c: `$ kubectl get pod commandes-5c8d…
NAME              READY   STATUS     RESTARTS   AGE
commandes-5c8d…   0/1     Init:0/1   0          6m`,
    o: ["An init container hasn't finished",
        "The Pod is still pulling its main container's image",
        "The Pod is waiting for the scheduler to find a node",
        "The main container restarted 0 times out of 1 allowed"],
    x: ["Correct: the Pod has an init container (for example \"wait for postgres\") that hasn't finished yet; the main container waits. Init containers run one by one, to completion. `kubectl logs <pod> -c <init>` tells what it's waiting for.",
        "Wrong: you'd see `ContainerCreating` (or `PodInitializing`).",
        "Wrong: you'd see `Pending`.",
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
    o: ["`kubectl logs … --previous`",
        "Raising the container's memory limit",
        "`kubectl describe node` to check pressure",
        "`kubectl rollout restart`"],
    x: ["Correct: exit code 1 within a second = the app stopped on its own with an error (configuration, dependency…). `--previous` shows the last logs of the container that just died.",
        "Wrong: running out of memory would give `OOMKilled` and exit code 137.",
        "Wrong: the container did start on its node; the node isn't at fault.",
        "Wrong: restarting fixes nothing, and we still don't know why the app crashes."],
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
    o: ["Evictions, and no new Pods",
        "The node will reboot to free its disk",
        "Nothing: the node is Ready",
        "Containers switch to read-only on this node"],
    x: ["Correct: the kubelet will evict Pods to free space, and the node refuses new Pods (`disk-pressure` taint). Under pressure it first cleans up images and stopped containers, then evicts Pods (BestEffort first).",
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
    o: ["The base, in `cloudpizza`, front at `3.2`",
        "Only the front Deployment, with image `3.2`",
        "An error: a Helm template is missing",
        "The base in `cloudpizza`, with every image at `3.2`"],
    x: ["Correct: the base manifests, placed in the `cloudpizza` namespace, with the front image set to `3.2`. Kustomize starts from the base and applies the declared changes, without templates.",
        "Wrong: `resources` includes the whole base.",
        "Wrong: Kustomize doesn't use templates; that is its difference from Helm.",
        "Wrong: `images` only changes the named image, the front's."],
    e: "Kustomize: a base + overlays per environment. Built into kubectl (`kubectl apply -k`)." },
  { t: "sortie", cl: "sh",
    q: "What does this state mean?",
    c: `$ argocd app get cloudpizza-prod
Sync Status:    OutOfSync from main (7f2c1a9)
Health Status:  Healthy`,
    o: ["Drift from Git, but healthy applications",
        "The app is down, but Git is up to date",
        "Git is ahead and the cluster will be wiped",
        "Argo CD lost access to the Git repository"],
    x: ["Correct: the cluster doesn't match Git (new commit not applied, or a manual change), but the applications work. Sync = the gap with Git; Health = the resources' health.",
        "Wrong: Healthy = resources are healthy, and OutOfSync = the cluster doesn't follow Git.",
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
    o: ["All old Pods stop before the new ones start: there's an outage",
        "Pods are replaced one by one, no outage",
        "New Pods get 10% of the traffic",
        "New Pods start before the old ones stop"],
    x: ["Correct: all old Pods stop before the new ones are created, hence an outage. Useful when two versions can't run at once (incompatible schema, RWO volume…).",
        "Wrong: that is `RollingUpdate`, the default strategy.",
        "Wrong: that is a canary, which requires a tool or the Gateway API.",
        "Wrong: it's the opposite with Recreate."],
    e: "Two native strategies: RollingUpdate (default) and Recreate. Canary and blue/green require extra tools." }
]});

/* ---------- 3.2 Debugging ---------- */
(window.KQB_EN = window.KQB_EN || []).push({ bank: "kcna-3.2", qs: [
  { t: "sortie", cl: "sh",
    q: "How do you examine this container from the inside?",
    c: `$ kubectl exec -it paiement-8f4c… -- sh
error: Internal error occurred: error executing command in container: failed to exec in container:
exec: "sh": executable file not found in $PATH`,
    o: ["`kubectl debug -it … --image=busybox --target=paiement`",
        "`kubectl exec -it … -- /busybox/sh`",
        "`kubectl debug node/… -it --image=busybox`",
        "`kubectl attach -it paiement-8f4c… -c paiement`"],
    x: ["Correct: the image is distroless (no shell). The ephemeral container brings its tools and shares the target container's process space (`--target`).",
        "Wrong: a distroless image doesn't ship busybox.",
        "Wrong: that opens a shell on the node, not in the container's space.",
        "Wrong: `attach` connects to the app's process, without bringing a shell."],
    e: "`kubectl debug`: an ephemeral container in a Pod, a copy of a Pod, or a debugging Pod on a node." },
  { t: "sortie", cl: "sh",
    q: "Who can reach the API through this command?",
    c: `$ kubectl port-forward svc/commandes 8080:80
Forwarding from 127.0.0.1:8080 -> 8080
Forwarding from [::1]:8080 -> 8080`,
    o: ["Only Malik's machine",
        "Every Pod in the cluster, via port 8080",
        "Every machine on Malik's local network",
        "Every node in the cluster, on port 8080"],
    x: ["Correct: the tunnel listens on 127.0.0.1, going through the API server. port-forward opens a tunnel from the workstation to a Pod (picked behind the Service). It lasts while the command runs.",
        "Wrong: nothing is exposed publicly.",
        "Wrong: 127.0.0.1 is only reachable from the machine itself (you'd need `--address 0.0.0.0`).",
        "Wrong: the port is only opened on the local machine."],
    e: "Handy for isolating a layer (testing the API without the Ingress or the front end)." },
  { t: "sortie", cl: "sh",
    q: "Malik is looking for an error that may have occurred in any of the 3 Pods. What does this command show, and what should he do?",
    c: `$ kubectl logs deploy/commandes --since=1h | grep ERROR
Found 3 pods, using pod/commandes-5c8d7b9f6-4dmx2
(no lines)`,
    o: ["One Pod only: use `-l app=commandes --prefix`",
        "All 3 Pods: so there's no error",
        "All 3 Pods, but only the last restarted container",
        "One Pod only: add `--all-containers` to see the others"],
    x: ["Correct: with `deploy/…`, kubectl picks one of the 3 Pods. The `-l` selector (`kubectl logs -l app=commandes --prefix --since=1h`) reads every matching Pod, and `--prefix` shows which Pod each line comes from.",
        "Wrong: the message \"using pod/…\" shows that only one Pod was read.",
        "Wrong: only one Pod was read, as the \"using pod/…\" message shows.",
        "Wrong: `--all-containers` reads all containers of the chosen Pod, not other Pods."],
    e: "For real multi-Pod needs, you centralize logs (Fluent Bit to Loki or Elasticsearch, for example)." }
]});

/* ---------- 4.1 Observability ---------- */
(window.KQB_EN = window.KQB_EN || []).push({ bank: "kcna-4.1", qs: [
  { t: "yaml", cl: "txt",
    q: "What does this PromQL query compute?",
    c: `sum(rate(http_requests_total{service="commandes", code=~"5.."}[5m]))`,
    o: ["5xx errors per second, over 5 minutes",
        "The total number of 5xx errors since startup",
        "The percentage of requests failing with 5xx",
        "The number of 5xx errors in the last 5 minutes"],
    x: ["Correct: it's the average number of server errors per second on `commandes`, computed over 5 minutes. `rate` turns a counter into a per-second rate, and `sum` adds all series (every Pod).",
        "Wrong: that would be the counter's raw value.",
        "Wrong: you would need to divide by the total number of requests.",
        "Wrong: that would be `increase(...[5m])`. `rate` gives a per-second rate."],
    e: "A counter is almost always queried with `rate()` or `increase()`." },
  { t: "sortie", cl: "txt",
    q: "Which culprit does this trace of a slow order point to?",
    c: `Trace 4bf92f35…  POST /api/commandes  (830 ms)
├─ front          830 ms
│  └─ commandes   805 ms
│     ├─ redis      2 ms
│     ├─ postgres  760 ms   SELECT * FROM commandes WHERE client_id = $1
│     └─ cuisine    18 ms`,
    o: ["The SQL query to postgres",
        "The front, which waits 830 ms in total",
        "The commandes service, which takes 805 ms",
        "The network"],
    x: ["Correct: it takes 760 ms out of 830. Each span shows a step's time: almost all of it is spent in the postgres call.",
        "Wrong: the front end is just waiting for commandes (830 ms in total, 805 of them in commandes).",
        "Wrong: commandes lasts 805 ms, but 760 ms are spent waiting for postgres. Its own work is short.",
        "Wrong: 2 ms."],
    e: "Distributed tracing shows where time is lost across several services." },
  { t: "sortie", cl: "txt",
    q: "The SLO for `commandes` is 99.9% availability per 30-day month. What does this dashboard say?",
    c: `SLO availability commandes       target 99.9% / 30 days
Measured availability            99.93%
Total error budget               43 min
Error budget consumed            30 min  (70%)`,
    o: ["About 13 minutes of error budget remain",
        "The SLO is missed: the budget is nearly gone",
        "The service was down 99.93% of the time",
        "30 minutes remain, since 43 − 13 = 30"],
    x: ["Correct: 0.1% of 30 days ≈ 43 minutes of budget; about 13 remain. Be careful with risky releases.",
        "Wrong: 99.93% is above the 99.9% target. The budget is dented, not exceeded.",
        "Wrong: that is availability, not unavailability.",
        "Wrong: the dashboard shows the remaining budget (13 minutes), not the consumed budget."],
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
    o: ["Stateless processes (sessions outside the Pods)",
        "Configuration in the environment",
        "Backing services as attached resources",
        "Dev/prod parity"],
    x: ["Correct: sessions are stored in each Pod, while a client's requests land on different Pods. 12-factor, factor VI: shared state goes into an external service (redis, database), so any Pod can serve any request.",
        "Wrong: the configuration is indeed passed through an environment variable.",
        "Wrong: treating session storage as a backing service is precisely the fix. The violated principle is statelessness.",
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
    o: ["It deploys a service that scales to zero",
        "It creates a regular ClusterIP Kubernetes Service",
        "It runs the generator once a day",
        "It always keeps at least one Pod ready"],
    x: ["Correct: it deploys the invoice generator serverless-style: 0 Pods with no requests, Pods created on demand. Knative Serving handles routing and autoscaling, down to zero. The trade-off: a cold start on the first request.",
        "Wrong: it is a Knative resource (`serving.knative.dev`), which creates much more than a Service.",
        "Wrong: that would be a CronJob.",
        "Wrong: `min-scale: 0` precisely allows a full stop when there's no traffic."],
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
    o: ["Fix `DB_HOST` in Git, then restart the Pods",
        "Run `kubectl exec … -- export DB_HOST=postgres` in each Pod",
        "Fix `DB_HOST` in the ConfigMap: the Pods will re-read it",
        "Add a NetworkPolicy blocking the `recette` namespace"],
    x: ["Correct: the prod configuration points to the staging database. Fix the source (in Git), then `kubectl rollout restart` (or the GitOps deployment) recreates the Pods, since environment variables are only read at startup.",
        "Wrong: an `export` in a separate shell doesn't change the environment of the process already running, and would disappear at restart anyway.",
        "Wrong: without a restart, environment variables are never re-read. And a change outside Git would be overwritten.",
        "Wrong: that would cut access without fixing the configuration, and the application would start failing."],
    e: "`exec … -- env` shows the configuration the process actually sees. A corrected environment variable only applies to new Pods." },
  { t: "sortie", cl: "sh",
    q: "What must be done before this tunnel can be used?",
    c: `$ kubectl port-forward pod/commandes-7c9d4-qz8wn 8080:8080
error: unable to forward port because pod is not running. Current status=Pending`,
    o: ["Understanding why the Pod is Pending",
        "Choosing another local port, 8080 is taken",
        "Rerunning the command with `sudo`",
        "Going through the Service instead of the Pod"],
    x: ["Correct: port-forward needs a running Pod. Until it's placed and started, there's nothing to reach: first check `kubectl describe pod` and the scheduling events.",
        "Wrong: a busy local port would give `address already in use`.",
        "Wrong: it isn't about permissions on the local machine.",
        "Wrong: with a Service, port-forward picks a Pod behind it. A running Pod is still required."],
    e: "Application debugging only once the Pod is running. A Pending Pod is a troubleshooting matter (scheduling, resources, PVC…)." },
  { t: "sortie", cl: "sh",
    q: "Malik has finished investigating and exited the debug container's shell. How do you remove this container from the Pod?",
    c: `$ kubectl get pod paiement-8f4c9-k2x7d -o jsonpath='{.spec.ephemeralContainers[*].name}'
debugger-x7k2p`,
    o: ["You can't; it stays until the Pod is replaced",
        "`kubectl debug paiement-8f4c9-k2x7d --remove debugger-x7k2p`",
        "`kubectl edit pod` and delete the container's line",
        "It's removed automatically when the shell exits"],
    x: ["Correct: an ephemeral container can't be removed. It stays declared (stopped, never restarted) and disappears with the Pod (at the next deployment, for example).",
        "Wrong: this option doesn't exist.",
        "Wrong: the list of ephemeral containers can't be modified afterwards.",
        "Wrong: its process stops with the shell, but it stays listed in the Pod."],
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
    o: ["It reports `OutOfSync`, without restoring 3 replicas itself",
        "It immediately sets 3 replicas back",
        "It edits Git to record 6 replicas",
        "It resets 3 replicas at the next periodic sync"],
    x: ["Correct: it flags the app `OutOfSync`, but doesn't restore 3 replicas on its own, since `selfHeal` isn't enabled. Auto-sync triggers on a change in Git; a change made in the cluster is only detected.",
        "Wrong: you would need `selfHeal: true` to correct drift automatically.",
        "Wrong: the GitOps agent reads Git; it never writes to it.",
        "Wrong: without `selfHeal`, auto-sync only reacts to new commits, not to cluster drift."],
    e: "`automated` = apply changes from Git. `selfHeal` = also undo changes made by hand. `prune` = delete what has disappeared from Git." },
  { t: "sortie", cl: "sh",
    q: "The chart declares `replicas: 2` in `values.yaml`, and `values-prod.yaml` contains `replicas: 5`. How many replicas will the release have?",
    c: `$ helm install commandes ./chart-commandes -f values-prod.yaml --set replicas=3`,
    o: ["3",
        "5",
        "2",
        "Helm refuses"],
    x: ["Correct: `--set` overrides `-f`, which overrides the chart's `values.yaml`. Increasing priority: the chart's `values.yaml`, then `-f` files (in order), then `--set`.",
        "Wrong: `--set` is applied after the `-f` files.",
        "Wrong: overriding defaults is the whole point of `values.yaml`.",
        "Wrong: Helm merges values; the last source wins."],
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
    o: ["Unchanged",
        "The new version is deployed, with a warning",
        "Production is stopped until the flaw is fixed",
        "The image is published, but the GitOps agent refuses it"],
    x: ["Correct: `--exit-code 1` fails the step, the chain stops and publishing is skipped. The image wasn't published, nothing can deploy it: production keeps the previous version. Update openssl (3.0.14) and rerun.",
        "Wrong: the pipeline stopped before publishing.",
        "Wrong: a CI failure has no effect on what is already running.",
        "Wrong: the \"Publish\" step didn't run; there's nothing to refuse."],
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
    o: ["Nothing is sent",
        "An alert is sent as soon as the rate exceeds 5%",
        "An alert is sent 10 minutes after the spike",
        "An alert is sent, then resolved back at 1%"],
    x: ["Correct: the condition must stay true for 10 consecutive minutes before the alert fires. During the 4 minutes it's `pending`, then goes back to inactive. `for` avoids alerts on brief spikes.",
        "Wrong: without `for`, that would be the case. Here, 10 continuous minutes are needed.",
        "Wrong: if the condition becomes false again, the counter restarts from zero.",
        "Wrong: the alert never reached `firing`, so nothing was sent or resolved."],
    e: "`expr` = the condition, `for` = how long it must stay true. Alertmanager then sends the notification." },
  { t: "sortie", cl: "txt",
    q: "What is the `trace_id` field in this log line for?",
    c: `{"ts":"2026-12-02T12:41:07Z","level":"error","service":"paiement",
 "msg":"authorization denied","commande":"C-4812","trace_id":"4bf92f3577b34da6"}`,
    o: ["Finding the request's trace",
        "Identifying the Pod",
        "Grouping one user's logs together",
        "Counting errors in Prometheus"],
    x: ["Correct: `trace_id` links the log to the full trace (for example in Jaeger), with every service crossed and its duration. You go from the symptom to the whole path.",
        "Wrong: the Pod is added by the collection agent (Kubernetes metadata), not by the `trace_id`.",
        "Wrong: a user makes many requests. `trace_id` identifies a request, not a user.",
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
    o: ["SIGKILL after 30 s: orders lost",
        "Kubernetes waits for orders to finish, however long",
        "There's no SIGTERM",
        "The rolling update waits for in-flight orders"],
    x: ["Correct: after 30 s, Kubernetes sends SIGKILL, and orders still in flight are lost. SIGTERM, then wait `terminationGracePeriodSeconds`, then SIGKILL: raise that delay (for example to 60 s).",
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
    o: ["An approver's `/approve` is missing",
        "The CNCF CLA signature is missing",
        "A reviewer's `/lgtm` is missing",
        "It's waiting for the release code freeze to end"],
    x: ["Correct: an approver listed in the relevant OWNERS file must approve it. A reviewer gave `/lgtm`, and the bot will merge automatically after approval.",
        "Wrong: the `cncf-cla: yes` label shows the CLA is signed.",
        "Wrong: `/lgtm` was already given (`lgtm` label).",
        "Wrong: code freeze concerns the Kubernetes repository, not the documentation, and nothing points to it here."],
    e: "In the Kubernetes project: `/lgtm` (review) + `/approve` (approver in OWNERS) → automatic merge by the bot." }
]});
