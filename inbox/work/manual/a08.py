from authlib import Batch
B = Batch(8)
B.q(9, '3.2.3', 2, "You try to move a VM and its disks and network interface from subscription Sub1 to Sub2 in the same tenant. Validation fails with a message that Sub2 is not registered to use the Microsoft.Compute namespace. What should you do?",
 ["Register the Microsoft.Compute resource provider in Sub2, then retry the move", "Assign yourself Owner on Sub1, then retry the move", "Move Sub2 into the same management group as Sub1", "Stop the VM, then retry the move"], 0,
 "The target subscription must have the resource provider registered for every resource type being moved, so registering Microsoft.Compute in Sub2 fixes the error (#0). Permissions on Sub1 (#1) do not register providers in Sub2. Management groups (#2) have nothing to do with provider registration. Stopping the VM (#3) does not change the provider registration.",
 "Cross-subscription move: same tenant, target has the resource providers registered.")
B.q(9, '3.2.4', 2, "An in-memory analytics application on a VM needs a high memory-to-vCPU ratio. Which VM series fits best?",
 ["E-series (memory optimized)", "F-series (compute optimized)", "B-series (burstable)", "D-series (general purpose)"], 0,
 "Memory-optimized E-series VMs (#0) have a high memory-to-vCPU ratio for in-memory workloads. F-series (#1) has a high vCPU-to-memory ratio, the opposite. B-series (#2) is burstable for mostly idle workloads. D-series (#3) is balanced, not memory-optimized.",
 "E/M = memory; F = compute; B = burstable; D = general purpose.")
B.q(10, '3.2.4', 3, "VM1 is one of three VMs in availability set AS1. The size you need for VM1 is not listed, because it is not available on the hardware cluster that hosts AS1. What should you do?",
 ["Deallocate all VMs in AS1, then resize VM1", "Deallocate only VM1, then resize it", "Move VM1 to another resource group, then resize it", "Restart VM1, then resize it"], 0,
 "VMs in an availability set share a hardware cluster, so to get a size from another cluster you must deallocate every VM in the set before resizing (#0). Deallocating only VM1 (#1) is enough for a standalone VM, not for one in an availability set. Changing resource group (#2) does not change the hardware cluster. A restart (#3) keeps the VM on the same cluster.",
 "Size missing in an availability set → deallocate all VMs in the set.")
B.q(9, '3.2.5', 2, "A data disk on VM1 is 128 GiB and must become 512 GiB. Which steps are needed?",
 ["Increase the disk size in Azure, then extend the partition or volume inside the operating system", "Increase the disk size in Azure only; the OS uses the new space automatically", "Create a new 512 GiB disk and copy the data, because disks cannot grow", "Shrink the OS disk to make room for the data disk"], 0,
 "Expanding a managed disk in Azure adds unallocated space, which you then extend into the partition inside the OS (#0). The OS does not grow the volume on its own (#1). Managed disks can be expanded (#2), so a copy is not required. Managed disks cannot be shrunk (#3), and the OS disk is unrelated.",
 "Expand the disk in Azure + extend the volume in the guest; disks never shrink.")
B.q(9, '3.2.5', 3, "A database VM needs a data disk whose IOPS and throughput you can set independently of its size and change without downtime. The solution must cost less than Ultra Disk where possible. Which disk type should you use?",
 ["Premium SSD v2", "Premium SSD", "Standard SSD", "Standard HDD"], 0,
 "Premium SSD v2 (#0) lets you set capacity, IOPS and throughput separately, and it is generally cheaper than Ultra Disk for the same performance. Premium SSD (#1) ties performance to the size tier you pick. Standard SSD (#2) also ties performance to size and offers less of it. Standard HDD (#3) is for backups and infrequent access.",
 "Tune IOPS/throughput separately from size → Premium SSD v2 or Ultra (data disks only).")
B.q(9, '3.2.5', 3, "A SQL Server VM has a separate data disk that holds only the transaction log, which is almost entirely written, not read. Which host caching setting does Microsoft recommend for that disk?",
 ["None", "ReadOnly", "ReadWrite", "Write-through with ReadWrite"], 0,
 "Host caching gives little benefit for a write-heavy sequential log, so Microsoft recommends None (#0) for log disks. ReadOnly (#1) helps disks that are mostly read, such as data files. ReadWrite (#2) suits the OS disk and is risky for database files that need write consistency. Write-through with ReadWrite (#3) is not a disk caching option.",
 "Disk caching: data (reads) → ReadOnly; log (writes) → None; OS disk → ReadWrite.")
B.q(9, '3.2.5', 1, "Before patching VM1, you need a quick point-in-time copy of its OS disk that you can use to create a new disk if the patch fails. What should you create?",
 ["A snapshot of the OS disk", "A new availability set", "An image in an Azure Compute Gallery", "A lifecycle management rule"], 0,
 "A snapshot (#0) is a fast, full point-in-time copy of a managed disk that a new disk can be created from. An availability set (#1) protects against hardware failures, not bad patches. A gallery image (#2) is for creating many VMs from a generalized image, which is more than needed. Lifecycle rules (#3) apply to blobs in storage accounts.",
 "Point-in-time disk copy → snapshot.")
SERIES = "Series: VM availability. An application runs on two identical VMs in one Azure region. It must keep running if one datacenter (availability zone) in the region fails, and the VMs must have a 99.99% uptime SLA."
B.yn(10, '3.2.6', 2, 'd2-avail', SERIES, "You deploy the two VMs in one availability set with two fault domains.", False,
 "No (#1): an availability set spreads VMs across racks inside a datacenter, so a zone failure can take both down, and its SLA is 99.95%. Yes (#0) confuses fault domains, which are racks, with availability zones, which are separate datacenters.",
 "Availability set = racks in one datacenter (99.95%); zones = datacenters (99.99%).")
B.yn(10, '3.2.6', 2, 'd2-avail', SERIES, "You deploy the two VMs in two different availability zones behind a zone-redundant Standard load balancer.", True,
 "Yes (#0): VMs in two or more zones survive the loss of one zone and carry the 99.99% SLA, and the Standard load balancer spans zones. No (#1) would apply only if both VMs were in the same zone.",
 "Two+ VMs across zones → 99.99% and zone resilience.")
B.yn(10, '3.2.6', 1, 'd2-avail', SERIES, "You run the application on a single VM with Premium SSD disks.", False,
 "No (#1): one VM has no protection against a zone failure, and even with Premium SSD its SLA is 99.9%, not 99.99%. Yes (#0) mixes up disk performance with availability.",
 "Single VM with Premium SSD = 99.9%; it does not survive a zone outage.")
B.q(10, '3.2.6', 1, "When you create an availability set, what is the maximum number of update domains you can configure?",
 ["20", "3", "5", "10"], 0,
 "An availability set can have up to 20 update domains (#0), and 5 is the default. Three (#1) is the usual maximum for fault domains, not update domains. Five (#2) is the default, not the maximum. Ten (#3) is not the limit.",
 "Availability set: up to 3 fault domains, up to 20 update domains (default 5).")
B.q(10, '3.2.7', 2, "A Virtual Machine Scale Set must apply a new image to its instances in batches, so that some instances keep serving traffic during the update, without you upgrading each one manually. Which upgrade policy should you set?",
 ["Rolling", "Automatic", "Manual", "Scale-in policy NewestVM"], 0,
 "The Rolling upgrade policy (#0) updates instances in batches, with a pause between them, so the application stays available. Automatic (#1) can upgrade all instances at the same time. Manual (#2) waits for you to upgrade each instance. A scale-in policy (#3) chooses which instances are removed when scaling in, not how they are upgraded.",
 "Scale set upgrade policies: Automatic, Rolling (batches), Manual.")
B.q(10, '3.2.7', 2, "One instance of a Virtual Machine Scale Set is running a long job. If autoscale scales in, that instance must not be removed until the job finishes. What should you configure?",
 ["Instance protection from scale-in on that instance", "A NewestVM scale-in policy", "A higher minimum instance count", "A ReadOnly lock on the scale set"], 0,
 "Protecting an instance from scale-in (#0) stops autoscale from choosing it while other instances can still be removed. NewestVM (#1) changes which instance is removed first but could still pick this one. A higher minimum (#2) keeps more instances but does not protect a specific one. A ReadOnly lock (#3) blocks all scale operations and other changes.",
 "Keep a specific scale set instance → instance protection.")
B.q(11, '3.3.1', 1, "An Azure Container Registry name must be globally unique. Which name is valid?",
 ["contosoregistry01", "contoso-registry", "cr", "Contoso_Reg"], 0,
 "Registry names use 5 to 50 alphanumeric characters, so contosoregistry01 (#0) is valid. Hyphens (#1) are not allowed. Two characters (#2) is too short. Underscores (#3) are not allowed.",
 "ACR names: 5–50 alphanumeric characters; login server is the name followed by .azurecr.io.")
B.q(11, '3.3.1', 2, "A build pipeline must push images to registry contosoacr, and an AKS cluster must pull them. Both use Microsoft Entra identities, and you must follow the principle of least privilege. Which two role assignments should you make on the registry?",
 ["AcrPush for the pipeline's identity", "AcrPull for the cluster's kubelet identity", "Owner for the pipeline's identity", "Contributor for the cluster's kubelet identity"], [0, 1],
 "AcrPush (#0) lets the pipeline push and pull images, and AcrPull (#1) lets the cluster only pull. Owner (#2) also manages the registry and its access, far more than needed. Contributor (#3) manages the registry resource, which a cluster that only pulls does not need.",
 "Registry access: AcrPull (pull), AcrPush (push + pull).")
B.q(11, '3.3.1', 2, "Developers sign in to an Azure Container Registry with its admin user account. Security asks you to stop using it. Why is this recommended?",
 ["The admin user is one shared account with full push and pull rights, so actions cannot be traced to a person", "The admin user can only pull images, so developers cannot push", "The admin user works only from the Azure portal", "The admin user expires every 24 hours"], 0,
 "The admin user is a single account with full push and pull access whose password is shared, so individual Microsoft Entra identities with AcrPull or AcrPush are recommended instead (#0). It can push as well as pull (#1). It works with the command line and other clients, not only the portal (#2). Its passwords do not expire every 24 hours (#3).",
 "Disable the registry admin user; use Entra identities with Acr* roles.")
B.q(11, '3.3.1', 2, "You must build container images in Azure every time code is committed to a Git repository, without maintaining a build machine with Docker. What should you use?",
 ["ACR Tasks with a source code commit trigger", "Azure Container Instances with a restart policy of Always", "Geo-replication on the registry", "A webhook on the registry"], 0,
 "ACR Tasks (#0) builds images in Azure and can be triggered by commits to a Git repository. Container Instances (#1) runs containers; it is not a build service with commit triggers. Geo-replication (#2) copies images to other regions. A registry webhook (#3) fires after images are pushed; it does not build them.",
 "Build images in Azure on commit/base image update → ACR Tasks.")
B.q(11, '3.3.2', 2, "A container in Azure Container Instances must reach a database that has only a private IP address in virtual network VNet1. What should you do?",
 ["Deploy the container group into a subnet of VNet1", "Give the container group a public IP address", "Create a service endpoint for Container Instances", "Store the database password in a secure environment variable"], 0,
 "Deploying the container group into a subnet of VNet1 (#0), delegated to Container Instances, gives it a private IP that can reach private resources. A public IP (#1) does not give access to private addresses. There is no service endpoint (#2) that connects a container to private IPs. A secure environment variable (#3) hides a secret but does not provide network access.",
 "ACI → private resources: deploy the container group into a VNet subnet.")
B.q(11, '3.3.2', 2, "A container in Azure Container Instances needs a database password at startup. The value must not be shown in the container's properties in the portal or the API. What should you use?",
 ["A secure environment variable", "A standard environment variable", "A command-line argument in the container definition", "A tag on the container group"], 0,
 "Secure environment variables (#0) are passed to the container but are not shown in its properties. A standard environment variable (#1) is visible in the container group's properties. A command-line argument (#2) is stored in plain text in the definition. Tags (#3) are plain metadata that anyone with read access can see.",
 "ACI secrets → secure environment variables (or a secret volume).")
B.q(11, '3.3.3', 2, "Two container apps, an API and a background worker, must call each other over an internal network and send logs to the same Log Analytics workspace. What should you do?",
 ["Deploy both apps in the same Container Apps environment", "Deploy each app in its own Container Apps environment", "Deploy the worker in Azure Container Instances and the API in Container Apps", "Put both images in one container group"], 0,
 "Apps in the same Container Apps environment (#0) share its virtual network and its logging configuration, so they can call each other internally. Separate environments (#1) are separate network and logging boundaries. Mixing Container Instances and Container Apps (#2) loses the shared environment. Container groups (#3) belong to Container Instances, not Container Apps.",
 "Container Apps environment = shared network + logging boundary for apps.")
B.q(11, '3.3.3', 1, "A container app must be reachable from the internet over HTTPS. What should you configure on the app?",
 ["Ingress, with external traffic enabled", "Ingress, limited to the Container Apps environment", "A container group with a public IP", "A scale rule based on CPU"], 0,
 "External ingress (#0) gives the app a public HTTPS endpoint. Ingress limited to the environment (#1) is reachable only from inside it. Container groups (#2) belong to Azure Container Instances. A CPU scale rule (#3) changes the replica count, not reachability.",
 "Container Apps ingress: external (public) or internal (environment only).")
B.q(11, '3.3.3', 2, "A containerized data export must run every night at 02:00, finish, and stop until the next night. You want to use Azure Container Apps. What should you create?",
 ["A Container Apps job with a schedule trigger", "A container app with a minimum of one replica", "A container app with an HTTP scale rule", "A Container Apps environment with a workload profile only"], 0,
 "Container Apps jobs (#0) run containers to completion, and a schedule trigger starts them on a cron schedule. A container app with a minimum replica (#1) runs continuously. An HTTP scale rule (#2) reacts to requests, not to a time of day. A workload profile (#3) chooses compute for the environment and does not schedule anything.",
 "Run-to-completion containers on a schedule → Container Apps job.")
B.q(11, '3.3.4', 2, "A container app scales to zero when idle, and the first request after a quiet period is slow. The first request must be fast at all times. What should you change?",
 ["Set the minimum number of replicas to 1", "Set the maximum number of replicas to 1", "Add more CPU to each replica", "Switch to a single revision mode"], 0,
 "With a minimum of one replica (#0), the app never scales to zero, so there is no cold start. A maximum of one (#1) limits scale-out but still allows zero. More CPU (#2) does not remove the start-up delay from zero. Revision mode (#3) controls how many revisions are active, not idle scaling.",
 "Avoid cold starts in Container Apps → min replicas ≥ 1.")
B.q(11, '3.3.4', 2, "A container app must add a replica for every 50 concurrent HTTP requests, and never run more than 10 replicas. What should you configure?",
 ["An HTTP scale rule with a concurrency of 50 and a maximum of 10 replicas", "A CPU scale rule at 50 percent and a maximum of 10 replicas", "A Container Instances group with 10 containers", "A minimum of 10 replicas"], 0,
 "An HTTP scale rule (#0) scales on concurrent requests per replica, and the maximum replica count caps it at 10. A CPU rule (#1) reacts to CPU use, not request counts. Container Instances (#2) has no autoscaling. A minimum of 10 replicas (#3) runs 10 all the time, whatever the load.",
 "Container Apps scale rules: HTTP concurrency, CPU/memory, queues and other KEDA events.")
B.q(11, '3.3.4', 2, "A container running in Azure Container Instances runs out of memory. You must give it more memory. What should you do?",
 ["Redeploy the container group with a higher memory request for the container", "Add an autoscale rule to the container group", "Increase the memory from the container group's Scale blade without redeploying", "Change the restart policy to Always"], 0,
 "Container Instances sets CPU and memory per container in the group definition, so you redeploy the group with the larger request (#0). Container Instances has no autoscale (#1). There is no Scale blade (#2) that resizes a running group in place. A restart policy (#3) only decides when the container restarts, and it would keep running out of memory.",
 "ACI sizing: set CPU/memory in the definition and redeploy; no autoscale.")
B.save()
