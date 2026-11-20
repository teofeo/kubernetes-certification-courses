/* =========================================================
   nav.js — structure du cours, barre du haut, sommaire,
   précédent/suivant, thème, coloration du code.
   Pour ajouter une page : l'ajouter dans COURSES ci-dessous
   et créer le fichier HTML correspondant.
   ========================================================= */
(function () {
  "use strict";

  /* ---------- thème (appliqué tout de suite pour éviter le flash) ---------- */
  var THEME_KEY = "k8scours.theme";
  function safeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function safeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var savedTheme = safeGet(THEME_KEY);
  if (savedTheme === "light" || savedTheme === "dark") document.documentElement.setAttribute("data-theme", savedTheme);

  /* ---------- structure du parcours ---------- */
  var COURSES = [
    {
      id: "kcna", title: "KCNA", full: "Kubernetes and Cloud Native Associate", index: "kcna/index",
      parts: [
        { title: "Prologue", dir: "kcna/00-prologue/", pages: [
          ["01-comment-lire-ce-cours", "Comment lire ce cours"],
          ["02-bienvenue-chez-cloudpizza", "Bienvenue chez CloudPizza"]
        ]},
        { num: 1, title: "Kubernetes Fundamentals", weight: 44, dir: "kcna/01-kubernetes-fundamentals/", subs: [
          { code: "1.4", title: "Containerization", dir: "01-containerization/", pages: [
            ["01-du-serveur-au-conteneur", "Du serveur au conteneur"],
            ["02-images-et-couches", "Images et couches"],
            ["03-registres", "Les registres"],
            ["04-sous-le-capot-namespaces-cgroups", "Sous le capot : namespaces et cgroups"],
            ["05-runtimes-oci-cri", "Runtimes, OCI et CRI"]
          ]},
          { code: "1.1", title: "Kubernetes Core Concepts", dir: "02-core-concepts/", pages: [
            ["01-pourquoi-un-orchestrateur", "Pourquoi un orchestrateur ?"],
            ["02-control-plane", "Le control plane"],
            ["03-worker-nodes", "Les worker nodes"],
            ["04-le-voyage-d-un-kubectl-apply", "Le voyage d'un kubectl apply"],
            ["05-modele-declaratif-reconciliation", "Modèle déclaratif et réconciliation"],
            ["06-anatomie-d-un-yaml", "Anatomie d'un manifeste YAML"],
            ["07-pod", "Le Pod"],
            ["08-replicaset-deployment", "ReplicaSet et Deployment"],
            ["09-daemonset-statefulset", "DaemonSet et StatefulSet"],
            ["10-job-cronjob", "Job et CronJob"],
            ["11-configmap-secret", "ConfigMap et Secret"]
          ]},
          { code: "1.2", title: "Administration", dir: "03-administration/", pages: [
            ["01-kubectl", "kubectl, la télécommande"],
            ["02-kubeconfig-contextes", "kubeconfig et contextes"],
            ["03-namespaces", "Les namespaces"],
            ["04-labels-selectors-annotations", "Labels, selectors et annotations"],
            ["05-versions-et-cycle-de-vie", "Versions et cycle de vie"]
          ]},
          { code: "1.3", title: "Scheduling", dir: "04-scheduling/", pages: [
            ["01-kube-scheduler", "Le kube-scheduler"],
            ["02-requests-limits", "Requests et limits"],
            ["03-nodeselector-affinity", "nodeSelector et affinity"],
            ["04-taints-tolerations", "Taints et tolerations"],
            ["05-autoscaling-hpa-vpa-ca", "Autoscaling : HPA, VPA, Cluster Autoscaler"]
          ]}
        ]},
        { num: 2, title: "Container Orchestration", weight: 28, dir: "kcna/02-container-orchestration/", subs: [
          { code: "2.1", title: "Networking", dir: "01-networking/", pages: [
            ["01-modele-reseau-et-cni", "Le modèle réseau et le CNI"],
            ["02-services", "Les Services"],
            ["03-dns", "Le DNS du cluster"],
            ["04-ingress-et-gateway-api", "Ingress et Gateway API"],
            ["05-service-mesh", "Le service mesh"]
          ]},
          { code: "2.4", title: "Storage", dir: "02-storage/", pages: [
            ["01-volumes", "Les volumes"],
            ["02-pv-pvc", "PersistentVolume et PersistentVolumeClaim"],
            ["03-storageclass-et-csi", "StorageClass et CSI"]
          ]},
          { code: "2.2", title: "Security", dir: "03-security/", pages: [
            ["01-les-4c", "Les 4C du cloud native"],
            ["02-authentification-autorisation", "Authentification, autorisation, admission"],
            ["03-rbac-serviceaccount", "RBAC et ServiceAccount"],
            ["04-pod-security", "Pod Security"],
            ["05-networkpolicy", "NetworkPolicy"]
          ]},
          { code: "2.3", title: "Troubleshooting", dir: "04-troubleshooting/", pages: [
            ["01-la-methode-d-enquete", "La méthode d'enquête"],
            ["02-lire-les-etats-des-pods", "Lire les états des Pods"],
            ["03-describe-events-logs", "describe, events et logs"],
            ["04-enquetes-cloudpizza", "Les enquêtes de CloudPizza"]
          ]}
        ]},
        { num: 3, title: "Cloud Native Application Delivery", weight: 16, dir: "kcna/03-cloud-native-application-delivery/", subs: [
          { code: "3.1", title: "Application Delivery", dir: "01-application-delivery/", pages: [
            ["01-ci-cd", "CI/CD"],
            ["02-gitops", "GitOps"],
            ["03-helm-et-kustomize", "Helm et Kustomize"],
            ["04-strategies-de-deploiement", "Stratégies de déploiement"]
          ]},
          { code: "3.2", title: "Debugging", dir: "02-debugging/", pages: [
            ["01-exec-logs-port-forward", "exec, logs et port-forward"],
            ["02-kubectl-debug-conteneurs-ephemeres", "kubectl debug et conteneurs éphémères"],
            ["03-enquetes-applicatives", "Enquêtes applicatives"]
          ]}
        ]},
        { num: 4, title: "Cloud Native Architecture", weight: 12, dir: "kcna/04-cloud-native-architecture/", subs: [
          { code: "4.2", title: "Cloud Native Ecosystem and Principles", dir: "01-ecosystem-and-principles/", pages: [
            ["01-microservices", "Les microservices"],
            ["02-12-factor-et-resilience", "12-factor et résilience"],
            ["03-serverless", "Le serverless"],
            ["04-standards-ouverts", "Les standards ouverts"],
            ["05-cncf-landscape-et-maturite", "Le CNCF Landscape et la maturité des projets"]
          ]},
          { code: "4.1", title: "Observability", dir: "02-observability/", pages: [
            ["01-logs-metriques-traces", "Logs, métriques et traces"],
            ["02-prometheus-grafana", "Prometheus et Grafana"],
            ["03-opentelemetry", "OpenTelemetry"],
            ["04-sli-slo-et-couts", "SLI, SLO et coûts"]
          ]},
          { code: "4.3", title: "Cloud Native Community and Collaboration", dir: "03-community-and-collaboration/", pages: [
            ["01-gouvernance-cncf", "La gouvernance de la CNCF"],
            ["02-sigs-keps-releases", "SIGs, KEPs et releases"],
            ["03-les-roles-du-cloud-native", "Les rôles du cloud native"]
          ]}
        ]},
        { title: "Révision", dir: "kcna/99-revision/", pages: [
          ["01-carte-mentale", "La carte mentale"],
          ["02-examen-blanc", "Examen blanc"],
          ["03-mes-erreurs", "Mes erreurs"],
          ["04-atelier-lecture", "Atelier : lire YAML et sorties"]
        ]}
      ]
    },
    {
      id: "kcsa", title: "KCSA", full: "Kubernetes and Cloud Native Security Associate", index: "kcsa/index",
      parts: [
        { title: "Prologue", dir: "kcsa/00-prologue/", pages: [
          ["01-comment-lire-la-kcsa", "Comment lire la KCSA"],
          ["02-la-nuit-ou-cloudpizza-a-ete-piratee", "La nuit où CloudPizza a été piratée"]
        ]},
        { num: 1, title: "Overview of Cloud Native Security", weight: 14, dir: "kcsa/01-overview-of-cloud-native-security/", subs: [
          { code: "1.1", title: "The 4Cs of Cloud Native Security", dir: "01-the-4cs/", pages: [
            ["01-les-4c-couche-par-couche", "Les 4C, couche par couche"],
            ["02-defense-en-profondeur", "Défense en profondeur et moindre privilège"]
          ]},
          { code: "1.2", title: "Cloud Provider and Infrastructure Security", dir: "02-cloud-provider-and-infrastructure/", pages: [
            ["01-responsabilite-partagee", "Le modèle de responsabilité partagée"],
            ["02-durcir-l-infrastructure", "Durcir l'infrastructure sous le cluster"]
          ]},
          { code: "1.3", title: "Controls and Frameworks", dir: "03-controls-and-frameworks/", pages: [
            ["01-types-de-controles", "Les types de contrôles de sécurité"],
            ["02-panorama-des-referentiels", "Panorama des référentiels"]
          ]},
          { code: "1.4", title: "Isolation Techniques", dir: "04-isolation-techniques/", pages: [
            ["01-primitives-linux", "Les primitives Linux d'isolation"],
            ["02-sandbox-et-runtimeclass", "Sandboxes, VM légères et RuntimeClass"]
          ]},
          { code: "1.5", title: "Artifact Repository and Image Security", dir: "05-artifact-repository-and-image-security/", pages: [
            ["01-construire-une-image-sure", "Construire une image sûre"],
            ["02-scanner-et-epingler", "Scanner, épingler, faire confiance"]
          ]},
          { code: "1.6", title: "Workload and Application Code Security", dir: "06-workload-and-application-code-security/", pages: [
            ["01-securiser-le-code", "Sécuriser le code de l'application"],
            ["02-securitycontext", "Le securityContext"]
          ]}
        ]},
        { num: 3, title: "Kubernetes Security Fundamentals", weight: 22, dir: "kcsa/03-kubernetes-security-fundamentals/", subs: [
          { code: "3.3", title: "Authentication", dir: "01-authentication/", pages: [
            ["01-qui-parle-a-l-api", "Qui parle à l'API ?"],
            ["02-serviceaccounts-et-tokens", "ServiceAccounts et tokens"]
          ]},
          { code: "3.4", title: "Authorization", dir: "02-authorization/", pages: [
            ["01-modes-d-autorisation", "Les modes d'autorisation"],
            ["02-rbac-moindre-privilege", "RBAC et moindre privilège"]
          ]},
          { code: "3.5", title: "Secrets", dir: "03-secrets/", pages: [
            ["01-ce-que-protege-un-secret", "Ce que protège (vraiment) un Secret"],
            ["02-chiffrer-et-externaliser", "Chiffrer et externaliser les Secrets"]
          ]},
          { code: "3.1", title: "Pod Security Standards", dir: "04-pod-security-standards/", pages: [
            ["01-les-trois-profils", "Les trois profils"]
          ]},
          { code: "3.2", title: "Pod Security Admissions", dir: "05-pod-security-admissions/", pages: [
            ["01-pod-security-admission", "Pod Security Admission en pratique"]
          ]},
          { code: "3.6", title: "Isolation and Segmentation", dir: "06-isolation-and-segmentation/", pages: [
            ["01-multi-tenance", "Multi-tenance : isoler les équipes"],
            ["02-quotas-et-nodes-dedies", "Quotas, limites et nodes dédiés"]
          ]},
          { code: "3.8", title: "Network Policy", dir: "07-network-policy/", pages: [
            ["01-default-deny-ingress-egress", "Default deny, ingress et egress"],
            ["02-selecteurs-et-pieges", "Sélecteurs et pièges"]
          ]},
          { code: "3.7", title: "Audit Logging", dir: "08-audit-logging/", pages: [
            ["01-politique-d-audit", "La politique d'audit"]
          ]}
        ]},
        { num: 2, title: "Kubernetes Cluster Component Security", weight: 22, dir: "kcsa/02-kubernetes-cluster-component-security/", subs: [
          { code: "2.1", title: "API Server", dir: "01-api-server/", pages: [
            ["01-durcir-l-api-server", "Durcir l'API server"]
          ]},
          { code: "2.8", title: "Etcd", dir: "02-etcd/", pages: [
            ["01-proteger-etcd", "Protéger etcd"]
          ]},
          { code: "2.2", title: "Controller Manager", dir: "03-controller-manager/", pages: [
            ["01-controller-manager", "Sécuriser le controller manager"]
          ]},
          { code: "2.3", title: "Scheduler", dir: "04-scheduler/", pages: [
            ["01-scheduler", "Sécuriser le scheduler"]
          ]},
          { code: "2.4", title: "Kubelet", dir: "05-kubelet/", pages: [
            ["01-l-api-du-kubelet", "L'API du kubelet"],
            ["02-node-authorizer-noderestriction", "Node authorizer et NodeRestriction"]
          ]},
          { code: "2.5", title: "Container Runtime", dir: "06-container-runtime/", pages: [
            ["01-runtime-et-socket", "Le runtime et son socket"]
          ]},
          { code: "2.7", title: "Pod", dir: "07-pod/", pages: [
            ["01-les-reglages-dangereux", "Les réglages dangereux d'un Pod"]
          ]},
          { code: "2.6", title: "KubeProxy", dir: "08-kube-proxy/", pages: [
            ["01-kube-proxy", "Sécuriser kube-proxy"]
          ]},
          { code: "2.9", title: "Container Networking", dir: "09-container-networking/", pages: [
            ["01-reseau-plat-cni-chiffrement", "Réseau plat, CNI et chiffrement"]
          ]},
          { code: "2.11", title: "Storage", dir: "10-storage/", pages: [
            ["01-volumes-et-donnees", "Volumes, données et chiffrement"]
          ]},
          { code: "2.10", title: "Client Security", dir: "11-client-security/", pages: [
            ["01-kubeconfig-et-poste-client", "kubeconfig et poste client"]
          ]}
        ]},
        { num: 5, title: "Platform Security", weight: 16, dir: "kcsa/05-platform-security/", subs: [
          { code: "5.1", title: "Supply Chain Security", dir: "01-supply-chain-security/", pages: [
            ["01-attaques-de-la-supply-chain", "Les attaques de la supply chain"],
            ["02-signer-et-attester", "Signer et attester avec Sigstore"]
          ]},
          { code: "5.2", title: "Image Repository", dir: "02-image-repository/", pages: [
            ["01-un-registre-de-confiance", "Un registre de confiance"]
          ]},
          { code: "5.7", title: "Admission Control", dir: "03-admission-control/", pages: [
            ["01-webhooks-et-moteurs-de-politiques", "Webhooks et moteurs de politiques"],
            ["02-validatingadmissionpolicy-et-images", "ValidatingAdmissionPolicy et vérification d'images"]
          ]},
          { code: "5.5", title: "PKI", dir: "04-pki/", pages: [
            ["01-les-autorites-du-cluster", "Les autorités de certification du cluster"],
            ["02-cycle-de-vie-des-certificats", "Le cycle de vie des certificats"]
          ]},
          { code: "5.6", title: "Connectivity", dir: "05-connectivity/", pages: [
            ["01-les-chemins-reseau-du-cluster", "Les chemins réseau du cluster"]
          ]},
          { code: "5.4", title: "Service Mesh", dir: "06-service-mesh/", pages: [
            ["01-mtls-et-identites", "mTLS et identités de workload"]
          ]},
          { code: "5.3", title: "Observability", dir: "07-observability/", pages: [
            ["01-detecter-a-l-execution", "Détecter à l'exécution"]
          ]}
        ]},
        { num: 4, title: "Kubernetes Threat Model", weight: 16, dir: "kcsa/04-kubernetes-threat-model/", subs: [
          { code: "4.1", title: "Kubernetes Trust Boundaries and Data Flow", dir: "01-trust-boundaries-and-data-flow/", pages: [
            ["01-frontieres-de-confiance", "Frontières de confiance et flux de données"],
            ["02-penser-comme-un-attaquant", "Penser comme un attaquant"]
          ]},
          { code: "4.4", title: "Malicious Code Execution and Compromised Applications in Containers", dir: "02-malicious-code-execution/", pages: [
            ["01-code-malveillant", "Code malveillant et application compromise"]
          ]},
          { code: "4.7", title: "Privilege Escalation", dir: "03-privilege-escalation/", pages: [
            ["01-escalade-de-privileges", "L'escalade de privilèges"]
          ]},
          { code: "4.2", title: "Persistence", dir: "04-persistence/", pages: [
            ["01-persistance", "Rester dans le cluster : la persistance"]
          ]},
          { code: "4.5", title: "Attacker on the Network", dir: "05-attacker-on-the-network/", pages: [
            ["01-attaquant-sur-le-reseau", "L'attaquant sur le réseau"]
          ]},
          { code: "4.6", title: "Access to Sensitive Data", dir: "06-access-to-sensitive-data/", pages: [
            ["01-donnees-sensibles", "L'accès aux données sensibles"]
          ]},
          { code: "4.3", title: "Denial of Service", dir: "07-denial-of-service/", pages: [
            ["01-deni-de-service", "Le déni de service"]
          ]}
        ]},
        { num: 6, title: "Compliance and Security Frameworks", weight: 10, dir: "kcsa/06-compliance-and-security-frameworks/", subs: [
          { code: "6.1", title: "Compliance Frameworks", dir: "01-compliance-frameworks/", pages: [
            ["01-referentiels-de-conformite", "Les référentiels de conformité"]
          ]},
          { code: "6.2", title: "Threat Modelling Frameworks", dir: "02-threat-modelling-frameworks/", pages: [
            ["01-stride-et-mitre-attack", "STRIDE, MITRE ATT&CK et compagnie"]
          ]},
          { code: "6.3", title: "Supply Chain Compliance", dir: "03-supply-chain-compliance/", pages: [
            ["01-sbom-et-slsa", "SBOM, SLSA et preuves"]
          ]},
          { code: "6.4", title: "Automation and Tooling", dir: "04-automation-and-tooling/", pages: [
            ["01-la-boite-a-outils", "Automatiser : la boîte à outils"]
          ]}
        ]},
        { title: "Révision", dir: "kcsa/99-revision/", pages: [
          ["01-carte-mentale", "La carte mentale"],
          ["02-examen-blanc", "Examen blanc"],
          ["03-mes-erreurs", "Mes erreurs"],
          ["04-atelier-lecture", "Atelier : lire YAML et sorties"]
        ]}
      ]
    },
    {
      id: "ckad", title: "CKAD", full: "Certified Kubernetes Application Developer", index: "ckad/index",
      parts: [
        { title: "Prologue", dir: "ckad/00-prologue/", pages: [
          ["01-comment-lire-la-ckad", "Comment lire la CKAD"],
          ["02-l-examen-pratique", "L'examen pratique, mode d'emploi"],
          ["03-le-programme-fidelite", "Le programme fidélité de CloudPizza"]
        ]},
        { num: 1, title: "Application Design and Build", weight: 20, dir: "ckad/01-application-design-and-build/", subs: [
          { code: "1.1", title: "Define, build and modify container images", dir: "01-container-images/", pages: [
            ["01-un-bon-dockerfile", "Écrire un bon Dockerfile"],
            ["02-construire-taguer-pousser", "Construire, taguer, pousser"],
            ["03-modifier-une-image", "Modifier une image existante"]
          ]},
          { code: "1.2", title: "Choose and use the right workload resource", dir: "02-workload-resources/", pages: [
            ["01-choisir-la-bonne-ressource", "Choisir la bonne ressource"],
            ["02-deployment-au-clavier", "Le Deployment au clavier"],
            ["03-daemonset-et-statefulset", "DaemonSet et StatefulSet"],
            ["04-job-et-cronjob", "Job et CronJob en détail"]
          ]},
          { code: "1.3", title: "Understand multi-container Pod design patterns", dir: "03-multi-container-pods/", pages: [
            ["01-init-containers", "Les init containers"],
            ["02-sidecars", "Les sidecars"],
            ["03-ambassador-et-adapter", "Ambassador et adapter"]
          ]},
          { code: "1.4", title: "Utilize persistent and ephemeral volumes", dir: "04-volumes/", pages: [
            ["01-volumes-ephemeres", "Les volumes éphémères"],
            ["02-pvc-cote-developpeur", "Le PVC, côté développeur"],
            ["03-statefulset-et-stockage", "StatefulSet et stockage"]
          ]}
        ]},
        { num: 4, title: "Application Environment, Configuration and Security", weight: 25, dir: "ckad/04-application-environment-configuration-and-security/", subs: [
          { code: "4.1", title: "Discover and use resources that extend Kubernetes (CRD, Operators)", dir: "01-crd-and-operators/", pages: [
            ["01-les-crd", "Les CustomResourceDefinitions"],
            ["02-les-operators", "Les Operators"]
          ]},
          { code: "4.2", title: "Understand authentication, authorization and admission control", dir: "02-authn-authz-admission/", pages: [
            ["01-le-parcours-d-une-requete", "Le parcours d'une requête"],
            ["02-rbac-pour-le-developpeur", "RBAC pour le développeur"]
          ]},
          { code: "4.3", title: "Understand requests, limits, quotas", dir: "03-requests-limits-quotas/", pages: [
            ["01-requests-limits-et-qos", "Requests, limits et QoS"],
            ["02-quotas-et-limitrange", "ResourceQuota et LimitRange"]
          ]},
          { code: "4.4", title: "Understand ConfigMaps", dir: "04-configmaps/", pages: [
            ["01-creer-des-configmaps", "Créer des ConfigMaps"],
            ["02-consommer-des-configmaps", "Consommer des ConfigMaps"]
          ]},
          { code: "4.5", title: "Define resource requirements", dir: "05-resource-requirements/", pages: [
            ["01-dimensionner-son-application", "Dimensionner son application"]
          ]},
          { code: "4.6", title: "Create & consume Secrets", dir: "06-secrets/", pages: [
            ["01-creer-des-secrets", "Créer des Secrets"],
            ["02-consommer-des-secrets", "Consommer des Secrets"]
          ]},
          { code: "4.7", title: "Understand ServiceAccounts", dir: "07-serviceaccounts/", pages: [
            ["01-le-serviceaccount-de-l-application", "Le ServiceAccount de l'application"],
            ["02-jetons-et-acces-a-l-api", "Jetons et accès à l'API"]
          ]},
          { code: "4.8", title: "Understand Application Security (SecurityContexts, Capabilities, etc.)", dir: "08-application-security/", pages: [
            ["01-securitycontext", "Le securityContext au clavier"],
            ["02-capabilities-et-pod-security", "Capabilities et Pod Security"]
          ]}
        ]},
        { num: 2, title: "Application Deployment", weight: 20, dir: "ckad/02-application-deployment/", subs: [
          { code: "2.1", title: "Use Kubernetes primitives to implement common deployment strategies (e.g. blue/green or canary)", dir: "01-deployment-strategies/", pages: [
            ["01-blue-green", "Blue/green avec un Service"],
            ["02-canary", "Canary avec les labels"]
          ]},
          { code: "2.2", title: "Understand Deployments and how to perform rolling updates", dir: "02-rolling-updates/", pages: [
            ["01-le-rolling-update-en-detail", "Le rolling update en détail"],
            ["02-historique-et-rollback", "Historique, pause et rollback"]
          ]},
          { code: "2.3", title: "Use the Helm package manager to deploy existing packages", dir: "03-helm/", pages: [
            ["01-charts-et-depots", "Charts, dépôts et releases"],
            ["02-installer-et-configurer", "Installer et configurer un chart"],
            ["03-mettre-a-jour-et-revenir", "Mettre à jour, revenir, inspecter"]
          ]},
          { code: "2.4", title: "Kustomize", dir: "04-kustomize/", pages: [
            ["01-base-et-overlays", "Base et overlays"],
            ["02-patches-et-generateurs", "Patches et générateurs"]
          ]}
        ]},
        { num: 5, title: "Services and Networking", weight: 20, dir: "ckad/05-services-and-networking/", subs: [
          { code: "5.1", title: "Demonstrate basic understanding of NetworkPolicies", dir: "01-networkpolicies/", pages: [
            ["01-ecrire-une-networkpolicy", "Écrire une NetworkPolicy"],
            ["02-tester-et-depanner", "Tester et dépanner une NetworkPolicy"]
          ]},
          { code: "5.2", title: "Provide and troubleshoot access to applications via services", dir: "02-services/", pages: [
            ["01-exposer-avec-un-service", "Exposer avec un Service"],
            ["02-dns-et-endpoints", "DNS et endpoints"],
            ["03-depanner-un-service", "Dépanner un Service"]
          ]},
          { code: "5.3", title: "Use Ingress rules to expose applications", dir: "03-ingress/", pages: [
            ["01-regles-ingress", "Les règles d'un Ingress"],
            ["02-tls-et-classes", "TLS, classes et dépannage"]
          ]}
        ]},
        { num: 3, title: "Application Observability and Maintenance", weight: 15, dir: "ckad/03-application-observability-and-maintenance/", subs: [
          { code: "3.1", title: "Understand API deprecations", dir: "01-api-deprecations/", pages: [
            ["01-versions-d-api", "Versions d'API et dépréciations"],
            ["02-migrer-un-manifeste", "Migrer un manifeste"]
          ]},
          { code: "3.2", title: "Implement probes and health checks", dir: "02-probes/", pages: [
            ["01-les-trois-probes", "Les trois probes"],
            ["02-regler-ses-probes", "Régler ses probes"]
          ]},
          { code: "3.3", title: "Use built-in CLI tools to monitor Kubernetes applications", dir: "03-cli-monitoring/", pages: [
            ["01-surveiller-au-clavier", "Surveiller au clavier"]
          ]},
          { code: "3.4", title: "Utilize container logs", dir: "04-container-logs/", pages: [
            ["01-lire-les-logs", "Lire les logs des conteneurs"]
          ]},
          { code: "3.5", title: "Debugging in Kubernetes", dir: "05-debugging/", pages: [
            ["01-la-methode", "La méthode de débogage"],
            ["02-exec-debug-copie", "exec, debug et copie de Pod"],
            ["03-enquetes-fidelite", "Les enquêtes du programme fidélité"]
          ]}
        ]},
        { title: "Révision", dir: "ckad/99-revision/", pages: [
          ["01-carte-mentale", "La carte mentale"],
          ["02-aide-memoire-kubectl", "L'aide-mémoire kubectl"],
          ["03-examen-blanc", "Examen blanc (QCM)"],
          ["04-simulation-pratique", "Simulation pratique"],
          ["05-mes-erreurs", "Mes erreurs"],
          ["06-atelier-lecture", "Atelier : lire YAML et sorties"]
        ]}
      ]
    }
  ];

  var UPCOMING = [
    { id: "cka",  title: "CKA",  full: "Certified Kubernetes Administrator" }
  ];

  /* pages transverses (hors certification), affichées en haut du sommaire */
  var EXTRAS = [
    { id: "cloudpizza/depot", title: "Le dépôt Git de CloudPizza", icon: "📂" },
    { id: "cloudpizza/enquetes", title: "Les enquêtes interactives", icon: "🕵️" }
  ];

  /* ---------- aplatissement dans l'ordre de lecture ---------- */
  var flat = [], byId = {}, subs = {};
  COURSES.forEach(function (c) {
    c.flat = [];
    function add(p) { p.course = c; p.n = c.flat.length; c.flat.push(p); flat.push(p); byId[p.id] = p; }
    add({ id: c.index, title: "Sommaire " + c.title, kind: "course-index" });
    c.parts.forEach(function (part) {
      part.course = c;
      if (part.subs) {
        add({ id: part.dir + "index", title: "Domaine " + part.num + " · " + part.title, kind: "domain-index", part: part });
        part.subs.forEach(function (s) {
          s.part = part; s.course = c; s.bank = c.id + "-" + s.code; subs[s.bank] = s;
          s.pages.forEach(function (pg, i) {
            add({ id: part.dir + s.dir + pg[0], title: pg[1], kind: "page", part: part, sub: s, idx: i + 1 });
          });
          add({ id: part.dir + s.dir + "quiz", title: "Quiz · " + s.title, kind: "quiz", part: part, sub: s });
        });
      } else {
        part.pages.forEach(function (pg) {
          add({ id: part.dir + pg[0], title: pg[1], kind: "page", part: part });
        });
      }
    });
  });

  var pageId = (document.currentScript && document.currentScript.getAttribute("data-page")) || "";
  var root = "";
  function computeRoot(id) { var d = id.split("/").length - 1; var r = ""; for (var i = 0; i < d; i++) r += "../"; return r; }

  function href(id) { return root + id + ".html"; }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

  /* ---------- pages vues ---------- */
  var SEEN_KEY = "k8scours.seen";
  function seenSet() { try { return JSON.parse(safeGet(SEEN_KEY) || "{}"); } catch (e) { return {}; } }

  /* ---------- coloration simple du code ---------- */
  function hlLine(line, lang) {
    var out = "", rest = line, comment = "";
    var ci = -1;
    if (/^\s*#/.test(rest)) ci = rest.indexOf("#");
    else { var m = rest.match(/\s#\s/); if (m) ci = m.index + 1; }
    if (ci >= 0) { comment = rest.slice(ci); rest = rest.slice(0, ci); }
    if (lang === "sh") {
      if (/^\$ /.test(rest)) out = '<span class="p">$ </span>' + esc(rest.slice(2));
      else if (rest.trim() === "") out = esc(rest);
      else out = '<span class="o">' + esc(rest) + "</span>";
    } else if (lang === "yaml") {
      var km = rest.match(/^(\s*(?:- )?)([A-Za-z0-9_.\/\-]+)(:)(?=\s|$)(.*)$/);
      if (km) {
        out = esc(km[1]) + '<span class="k">' + esc(km[2]) + "</span>" + esc(km[3]) + strs(km[4]);
      } else out = strs(rest);
    } else out = esc(rest);
    if (comment) out += '<span class="c">' + esc(comment) + "</span>";
    return out;
  }
  function strs(s) { return esc(s).replace(/(&quot;[^&]*?&quot;)/g, '<span class="s">$1</span>'); }
  function hlText(txt, lang) {
    return String(txt).replace(/^\n/, "").replace(/\s+$/, "").split("\n").map(function (l) { return hlLine(l, lang); }).join("\n");
  }
  function highlight(scope) {
    (scope || document).querySelectorAll("pre code.yaml, pre code.sh, pre code.txt").forEach(function (el) {
      if (el.getAttribute("data-hl")) return;
      var lang = el.classList.contains("yaml") ? "yaml" : el.classList.contains("sh") ? "sh" : "txt";
      el.innerHTML = hlText(el.textContent, lang);
      el.setAttribute("data-hl", "1");
    });
  }

  /* ---------- recherche (index généré par tools/build-search-index.js) ---------- */
  function norm(s) { return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  var searchIndex = null, searchLoading = false;
  function loadSearchIndex(cb) {
    if (searchIndex) return cb();
    if (window.KSEARCH) { searchIndex = prepIndex(window.KSEARCH); return cb(); }
    if (searchLoading) return;
    searchLoading = true;
    var s = document.createElement("script");
    s.src = root + "assets/js/search-index.js";
    s.onload = function () { searchIndex = prepIndex(window.KSEARCH || []); cb(); };
    s.onerror = function () { // repli : titres seuls
      searchIndex = prepIndex(flat.filter(function (p) { return p.kind === "page" || p.kind === "quiz"; }).map(function (p) { return { id: p.id, t: p.title, x: "" }; }));
      cb();
    };
    document.head.appendChild(s);
  }
  function prepIndex(list) {
    return list.map(function (e) { return { id: e.id, u: e.u, w: e.w, t: e.t, x: e.x || "", h: e.h || [], nt: norm(e.t), nh: norm((e.h || []).join(" · ")), nx: norm(e.x || "") }; });
  }
  function where(id) {
    var p = byId[id];
    if (p && p.course) {
      var w = p.course.title;
      if (p.sub) w += " · " + p.sub.code + " " + p.sub.title;
      else if (p.part) w += " · " + p.part.title;
      return w;
    }
    var x = EXTRAS.filter(function (e) { return e.id === id; })[0];
    return x ? "CloudPizza" : "";
  }
  function runSearch(q) {
    var terms = norm(q).split(/\s+/).filter(function (t) { return t.length > 1; });
    if (!terms.length) return [];
    var res = [];
    searchIndex.forEach(function (e) {
      var score = 0, firstPos = -1;
      for (var i = 0; i < terms.length; i++) {
        var t = terms[i], inT = e.nt.indexOf(t) >= 0, inH = e.nh.indexOf(t) >= 0, pos = e.nx.indexOf(t);
        if (!inT && !inH && pos < 0) return; // tous les mots doivent être présents
        if (inT) score += 10;
        if (inH) score += 4;
        if (pos >= 0) { var n = 0, k = pos; while (k >= 0 && n < 20) { n++; k = e.nx.indexOf(t, k + t.length); } score += n; if (firstPos < 0) firstPos = pos; }
      }
      res.push({ e: e, score: score, pos: firstPos });
    });
    res.sort(function (a, b) { return b.score - a.score; });
    return res.slice(0, 30).map(function (r) {
      var snip = "";
      if (r.pos >= 0) {
        var a = Math.max(0, r.pos - 60), b = Math.min(r.e.x.length, r.pos + 120);
        snip = (a ? "…" : "") + r.e.x.slice(a, b) + (b < r.e.x.length ? "…" : "");
      }
      return { id: r.e.id, u: r.e.u, w: r.e.w, t: r.e.t, snip: snip, terms: terms };
    });
  }
  function markTerms(text, terms) {
    // surligne sans tenir compte des accents : on travaille sur la version normalisée (même longueur)
    var n = norm(text), marks = [];
    terms.forEach(function (t) { var k = n.indexOf(t); while (k >= 0) { marks.push([k, k + t.length]); k = n.indexOf(t, k + t.length); } });
    if (n.length !== text.length || !marks.length) return esc(text);
    marks.sort(function (a, b) { return a[0] - b[0]; });
    var out = "", last = 0;
    marks.forEach(function (m) { if (m[0] < last) return; out += esc(text.slice(last, m[0])) + "<mark>" + esc(text.slice(m[0], m[1])) + "</mark>"; last = m[1]; });
    return out + esc(text.slice(last));
  }
  function openSearch() {
    var ov = document.getElementById("search-ov");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "search-ov"; ov.className = "overlay";
      ov.innerHTML = '<div class="ov-panel search-panel" role="dialog" aria-label="Rechercher dans le cours">' +
        '<div class="search-row"><span aria-hidden="true">🔍</span><input id="search-in" type="search" placeholder="Rechercher : etcd, NetworkPolicy, SBOM…" autocomplete="off" spellcheck="false">' +
        '<kbd>Échap</kbd></div><div id="search-res" class="search-res"></div>' +
        '<div class="search-foot"><span><kbd>↑</kbd> <kbd>↓</kbd> choisir</span><span><kbd>Entrée</kbd> ouvrir</span><span><kbd>/</kbd> ou <kbd>Ctrl</kbd>+<kbd>K</kbd> rechercher</span></div></div>';
      document.body.appendChild(ov);
      ov.addEventListener("mousedown", function (e) { if (e.target === ov) closeOverlays(); });
      var inp = ov.querySelector("#search-in"), out = ov.querySelector("#search-res"), sel = 0, results = [];
      function render() {
        var q = inp.value.trim();
        if (!searchIndex) { out.innerHTML = '<p class="notice">Chargement…</p>'; return; }
        if (norm(q).replace(/\s/g, "").length < 2) { out.innerHTML = '<p class="notice">Tape au moins 2 lettres. Tous les mots doivent apparaître dans la page.</p>'; results = []; return; }
        results = runSearch(q); sel = 0;
        if (!results.length) { out.innerHTML = '<p class="notice">Aucun résultat pour « ' + esc(q) + " ».</p>"; return; }
        out.innerHTML = results.map(function (r, i) {
          return '<a class="sr' + (i === sel ? " on" : "") + '" href="' + (r.u ? root + r.u : href(r.id)) + '"><span class="sr-where">' + esc(r.w ? "🍕 " + r.w : where(r.id)) + '</span><span class="sr-title">' + markTerms(r.t, r.terms) + "</span>" +
            (r.snip ? '<span class="sr-snip">' + markTerms(r.snip, r.terms) + "</span>" : "") + "</a>";
        }).join("");
      }
      function move(d) {
        var items = out.querySelectorAll(".sr"); if (!items.length) return;
        sel = (sel + d + items.length) % items.length;
        items.forEach(function (a, i) { a.classList.toggle("on", i === sel); });
        items[sel].scrollIntoView({ block: "nearest" });
      }
      inp.addEventListener("input", render);
      inp.addEventListener("keydown", function (e) {
        if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
        else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
        else if (e.key === "Enter") { var a = out.querySelectorAll(".sr")[sel]; if (a) { e.preventDefault(); closeOverlays(); location.href = a.href; } }
      });
      out.addEventListener("click", function (e) { if (e.target.closest && e.target.closest(".sr")) closeOverlays(); });
      ov.render = render;
    }
    ov.classList.add("open");
    document.body.classList.add("ov-lock");
    var input = ov.querySelector("#search-in");
    input.focus(); input.select();
    loadSearchIndex(function () { ov.render(); });
    ov.render();
  }

  /* ---------- aide des raccourcis ---------- */
  function openHelp() {
    var ov = document.getElementById("help-ov");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "help-ov"; ov.className = "overlay";
      var rows = [
        ["/", "ou <kbd>Ctrl</kbd>+<kbd>K</kbd>", "Rechercher dans tout le cours"],
        ["←", "<kbd>→</kbd>", "Page précédente / suivante"],
        ["T", "", "Thème clair / sombre"],
        ["?", "", "Afficher cette aide"],
        ["Échap", "", "Fermer une fenêtre"]
      ];
      var quiz = [
        ["1", "… <kbd>6</kbd> ou <kbd>A</kbd> … <kbd>F</kbd>", "Choisir (ou retirer) une réponse"],
        ["Entrée", "", "Valider, puis question suivante"],
        ["←", "<kbd>→</kbd>", "Examen blanc : question précédente / suivante"],
        ["M", "", "Examen blanc : marquer 🚩 la question"]
      ];
      function tbl(r) { return "<table>" + r.map(function (x) { return "<tr><td><kbd>" + x[0] + "</kbd> " + x[1] + "</td><td>" + x[2] + "</td></tr>"; }).join("") + "</table>"; }
      ov.innerHTML = '<div class="ov-panel help-panel" role="dialog" aria-label="Raccourcis clavier"><h3>⌨️ Raccourcis clavier</h3>' +
        "<h4>Partout</h4>" + tbl(rows) + "<h4>Dans un quiz</h4>" + tbl(quiz) +
        '<div class="q-actions"><span></span><button class="btn" id="help-close">Fermer</button></div></div>';
      document.body.appendChild(ov);
      ov.addEventListener("mousedown", function (e) { if (e.target === ov) closeOverlays(); });
      ov.querySelector("#help-close").onclick = closeOverlays;
    }
    ov.classList.add("open");
    document.body.classList.add("ov-lock");
  }
  function closeOverlays() {
    document.querySelectorAll(".overlay.open").forEach(function (o) {
      o.classList.remove("open");
      if (o.contains(document.activeElement)) document.activeElement.blur();
    });
    document.body.classList.remove("ov-lock");
  }
  function overlayOpen() { return !!document.querySelector(".overlay.open"); }
  function typing(e) {
    var t = e.target; if (!t || !t.tagName) return false;
    return /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable;
  }
  function toggleTheme() {
    var cur = document.documentElement.getAttribute("data-theme");
    var dark = cur ? cur === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    var nt = dark ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", nt);
    safeSet(THEME_KEY, nt);
  }
  function keys(e) {
    if (e.key === "Escape" && overlayOpen()) { closeOverlays(); e.preventDefault(); return; }
    if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) { e.preventDefault(); openSearch(); return; }
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || typing(e) || overlayOpen()) return;
    if (e.key === "/") { e.preventDefault(); openSearch(); }
    else if (e.key === "?") { e.preventDefault(); openHelp(); }
    else if (e.key === "t" || e.key === "T") { toggleTheme(); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      // les quiz gèrent eux-mêmes les flèches quand une question est affichée
      if (document.querySelector("[data-keys-owner]")) return;
      var a = document.querySelector(".pager ." + (e.key === "ArrowLeft" ? "prev" : "next"));
      if (a) location.href = a.href;
    }
  }

  /* ---------- définitions SVG partagées (flèches) ---------- */
  function svgDefs() {
    var d = document.createElement("div");
    d.innerHTML = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
      '<marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--d-line)"/></marker>' +
      '<marker id="arr-r" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--d-red-s)"/></marker>' +
      '<marker id="arr-g" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--d-node-s)"/></marker>' +
      "</defs></svg>";
    document.body.insertBefore(d.firstChild, document.body.firstChild);
  }

  /* ---------- sommaire latéral ---------- */
  function sidebarHTML(cur, seen) {
    var h = '<a class="top-link' + (pageId === "index" ? " current" : "") + '" href="' + href("index") + '">🏠 Accueil du parcours</a>';
    h += '<div class="extras"><span class="extras-title">🍕 L\'univers CloudPizza</span>' + EXTRAS.map(function (x) {
      return '<a class="top-link' + (pageId === x.id ? " current" : "") + '" href="' + href(x.id) + '">' + x.icon + " " + esc(x.title) + "</a>";
    }).join("") + "</div>";
    COURSES.forEach(function (c) {
      var inCourse = cur ? cur.course === c : c === COURSES[0];
      h += '<details class="cert"' + (inCourse ? " open" : "") + '><summary><span class="cert-name">☸ ' + c.title +
        '</span><span class="cert-full">' + esc(c.full) + "</span></summary><div class=\"cert-body\">";
      h += '<a class="top-link' + (pageId === c.index ? " current" : "") + '" href="' + href(c.index) + '">Sommaire ' + c.title + "</a>";
      c.parts.forEach(function (part) {
        var openPart = cur && cur.part === part;
        var label = part.subs
          ? "Domaine " + part.num + " · " + esc(part.title) + ' <span class="weight">' + part.weight + " %</span>"
          : esc(part.title);
        h += '<details class="part"' + (openPart ? " open" : "") + "><summary><span>" + label + "</span></summary>";
        if (part.subs) {
          var di = part.dir + "index";
          h += '<ul><li><a href="' + href(di) + '"' + (pageId === di ? ' class="current"' : "") + ">Présentation du domaine</a></li></ul>";
          part.subs.forEach(function (s) {
            var open = cur && cur.sub === s;
            h += '<details class="sub"' + (open ? " open" : "") + "><summary>" + esc(s.title) + '<span class="code">' + s.code + "</span></summary><ul>";
            s.pages.forEach(function (pg) {
              var id = part.dir + s.dir + pg[0];
              h += '<li><a href="' + href(id) + '"' + (id === pageId ? ' class="current"' : "") + ">" + (seen[id] ? "✓ " : "") + esc(pg[1]) + "</a></li>";
            });
            var qid = part.dir + s.dir + "quiz";
            h += '<li><a class="quiz-link' + (qid === pageId ? " current" : "") + '" href="' + href(qid) + '">Quiz</a></li></ul></details>';
          });
        } else {
          h += "<ul>";
          part.pages.forEach(function (pg) {
            var id = part.dir + pg[0];
            h += '<li><a href="' + href(id) + '"' + (id === pageId ? ' class="current"' : "") + ">" + (seen[id] ? "✓ " : "") + esc(pg[1]) + "</a></li>";
          });
          h += "</ul>";
        }
        h += "</details>";
      });
      h += "</div></details>";
    });
    UPCOMING.forEach(function (u) {
      if (!u.sidebar) return;
      h += '<details class="cert upcoming"><summary><span class="cert-name">🔒 ' + u.title +
        '</span><span class="cert-full">' + esc(u.full) + '</span></summary><div class="cert-body"><p class="soon">Contenu à venir.</p></div></details>';
    });
    return h;
  }

  /* ---------- sommaires injectés dans les pages d'index ---------- */
  function domainToc(part) {
    var h = "";
    part.subs.forEach(function (s) {
      h += '<div class="toc-sub"><h3>' + s.code + " · " + esc(s.title) + "</h3><ol>";
      s.pages.forEach(function (pg) { h += '<li><a href="' + href(part.dir + s.dir + pg[0]) + '">' + esc(pg[1]) + "</a></li>"; });
      h += '</ol><p style="margin:8px 0 0"><a href="' + href(part.dir + s.dir + "quiz") + '">❓ Quiz ' + esc(s.title) + "</a></p></div>";
    });
    return h;
  }
  function courseToc(c) {
    var h = "";
    c.parts.forEach(function (part) {
      if (part.subs) {
        h += '<h2 id="d' + part.num + '">Domaine ' + part.num + " · " + esc(part.title) + ' <span class="badge">' + part.weight + " %</span></h2>";
        h += '<p><a href="' + href(part.dir + "index") + '">Présentation du domaine →</a></p>';
        h += domainToc(part);
      } else {
        h += "<h2>" + esc(part.title) + "</h2><div class=\"toc-sub\"><ol>";
        part.pages.forEach(function (pg) { h += '<li><a href="' + href(part.dir + pg[0]) + '">' + esc(pg[1]) + "</a></li>"; });
        h += "</ol></div>";
      }
    });
    return h;
  }

  /* ---------- construction ---------- */
  function build() {
    root = computeRoot(pageId);
    var cur = byId[pageId];
    var seen = seenSet();
    if (cur && cur.kind === "page") { seen[pageId] = 1; safeSet(SEEN_KEY, JSON.stringify(seen)); }

    svgDefs();
    var main = document.querySelector("main.content");

    // barre du haut
    var crumbs = "";
    var extra = EXTRAS.filter(function (x) { return x.id === pageId; })[0];
    if (extra) crumbs = "CloudPizza › " + esc(extra.title);
    if (cur) {
      crumbs = '<a href="' + href(cur.course.index) + '">' + cur.course.title + "</a>";
      if (cur.part && cur.part.subs) crumbs += ' › <a href="' + href(cur.part.dir + "index") + '">Domaine ' + cur.part.num + "</a>";
      if (cur.sub) crumbs += " › " + esc(cur.sub.title);
    }
    var top = document.createElement("header");
    top.className = "topbar";
    top.innerHTML = '<button class="icon-btn" id="menu-btn" aria-label="Ouvrir le sommaire">☰</button>' +
      '<a class="brand" href="' + href("index") + '"><span>☸</span> Cours Kubernetes</a>' +
      '<div class="crumbs">' + crumbs + "</div>" +
      '<button class="icon-btn search-btn" id="search-btn" aria-label="Rechercher" title="Rechercher (/ ou Ctrl+K)">🔍<span class="sb-label">Rechercher</span><kbd>/</kbd></button>' +
      '<button class="icon-btn" id="help-btn" aria-label="Raccourcis clavier" title="Raccourcis clavier (?)">⌨️</button>' +
      '<button class="icon-btn" id="theme-btn" aria-label="Changer de thème" title="Thème clair / sombre (T)">◐</button>';

    var layout = document.createElement("div");
    layout.className = "layout";
    var side = document.createElement("nav");
    side.className = "sidebar";
    side.setAttribute("aria-label", "Sommaire");
    side.innerHTML = sidebarHTML(cur, seen);
    main.parentNode.insertBefore(layout, main);
    layout.appendChild(side);
    layout.appendChild(main);
    document.body.insertBefore(top, document.body.firstChild);

    // badges en haut de page
    if (cur && (cur.kind === "page" || cur.kind === "quiz") && cur.sub) {
      var b = document.createElement("div");
      b.className = "badges";
      b.innerHTML = '<span class="badge">' + cur.course.title + " · Domaine " + cur.part.num + " · " + cur.part.weight + " %</span>" +
        '<span class="badge muted">' + cur.sub.code + " " + esc(cur.sub.title) + "</span>" +
        (cur.kind === "page" ? '<span class="badge muted">Page ' + cur.idx + "/" + cur.sub.pages.length + "</span>" : "");
      main.insertBefore(b, main.firstChild);
    }

    // sommaires automatiques
    document.querySelectorAll("[data-toc]").forEach(function (el) {
      var t = el.getAttribute("data-toc");
      if (t === "domain" && cur && cur.part) el.innerHTML = domainToc(cur.part);
      if (t === "course") el.innerHTML = courseToc(cur ? cur.course : COURSES[0]);
    });

    // précédent / suivant
    if (cur) {
      var list = cur.course.flat, prev = list[cur.n - 1], next = list[cur.n + 1];
      var pg = document.createElement("nav");
      pg.className = "pager";
      pg.innerHTML = (prev ? '<a class="prev" href="' + href(prev.id) + '"><small>← Précédent</small>' + esc(prev.title) + "</a>" : "") +
        (next ? '<a class="next" href="' + href(next.id) + '"><small>Suivant →</small>' + esc(next.title) + "</a>" : "");
      main.appendChild(pg);
    }

    // boutons
    document.getElementById("menu-btn").addEventListener("click", function (e) { e.stopPropagation(); document.body.classList.toggle("menu-open"); });
    main.addEventListener("click", function () { document.body.classList.remove("menu-open"); });
    document.getElementById("theme-btn").addEventListener("click", toggleTheme);
    document.getElementById("search-btn").addEventListener("click", openSearch);
    document.getElementById("help-btn").addEventListener("click", openHelp);
    document.addEventListener("keydown", keys);

    var currentLink = side.querySelector(".current");
    if (currentLink) side.scrollTop = Math.max(0, currentLink.offsetTop - side.clientHeight / 2);
    highlight();
  }

  window.K8S = { courses: COURSES, upcoming: UPCOMING, flat: flat, byId: byId, subs: subs, href: function (id) { return href(id); }, esc: esc, hl: hlText, highlight: highlight, root: function () { return root; }, get pageId() { return pageId; } };
  root = computeRoot(pageId);
  document.addEventListener("DOMContentLoaded", build);
})();
