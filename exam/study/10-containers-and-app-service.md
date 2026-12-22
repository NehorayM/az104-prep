---
title: Containers & App Service
emoji: 🐳
summary: Azure Container Registry, Container Instances and Container Apps, then App Service plans, scaling, TLS, custom domains, backups, networking and deployment slots.
sections: Containers, App Service
---

## Azure Container Registry

A registry stores container images. Its name is globally unique, 5 to 50 alphanumeric characters, and its login server is the name followed by azurecr.io.

| SKU | Adds |
|---|---|
| Basic | Entry level, lowest storage and throughput |
| Standard | More storage and throughput |
| Premium | Geo-replication, private endpoints, highest throughput |

Access uses Microsoft Entra identities with roles: **AcrPull** to pull, **AcrPush** to push and pull. The **admin user** is one shared account with full rights; leave it disabled. **ACR Tasks** builds images in Azure, triggered by a commit, a base image update or a schedule.

> **Must know:** geo-replication and private endpoints need the Premium SKU.

> **Exam trap:** Owner or Contributor on the registry is not least privilege for pulling images; AcrPull is.

## Azure Container Instances

ACI runs containers without servers or a cluster. The unit is a **container group**: containers on the same host that share a lifecycle, an IP address, a network and storage volumes, much like a Kubernetes pod.

| Setting | Options |
|---|---|
| Restart policy | Always (default), OnFailure (retry only on failure), Never |
| Sizing | CPU and memory requested per container, set in the definition |
| Scaling | No autoscale; deploy more container groups or redeploy with more resources |
| Storage | Mount an Azure file share as a volume (Linux containers) |
| Networking | Public IP with DNS label, or deploy into a VNet subnet for private access |
| Secrets | Secure environment variables or a secret volume |

> **Must know:** a sidecar that shares the host, IP and lifecycle belongs in the same container group.

> **Exam trap:** ACI has no built-in autoscale; to give a container more memory you redeploy it with a larger request.

## Azure Container Apps

Container Apps runs microservices and jobs on a managed platform built on Kubernetes, without exposing the cluster. Apps live in a **Container Apps environment**, a shared boundary for networking and logging.

| Feature | What it does |
|---|---|
| Ingress | External (public HTTPS endpoint) or internal (environment only) |
| Revisions | Immutable snapshots of an app; multiple revision mode splits traffic by weight |
| Scale rules | HTTP concurrency, TCP, CPU/memory, or event sources such as queues (KEDA) |
| Replicas | Minimum (0 allows scale to zero; 1 avoids cold starts) and maximum |
| Jobs | Run-to-completion containers, triggered manually, on a schedule or by events |

| Need | Service |
|---|---|
| One container for a few minutes every night, simplest | Container Instances (or a Container Apps job) |
| Microservices that scale with requests and down to zero | Container Apps |
| Full Kubernetes API and control | Azure Kubernetes Service |
| A website with slots and a custom domain, no containers needed | App Service |

> **Must know:** scale to zero and traffic splitting between revisions are Container Apps features.

> **Exam trap:** a container group (ACI) is not the way to split traffic between two app versions; revisions are.

## App Service plans and scaling

An **App Service plan** is the compute that runs your apps. All apps in a plan share its instances, and you pay per instance. A plan is Windows or Linux, chosen at creation.

| Tier | Custom domain + TLS | Max instances | Autoscale | Slots | Backups | VNet integration |
|---|---|---|---|---|---|---|
| Free / Shared | Free: no; Shared: domain only, no TLS binding | 1 | No | No | No | No |
| Basic | Yes | 3 (manual) | No | No | Yes | Yes |
| Standard | Yes | 10 | Yes | Yes | Yes | Yes |
| Premium (v3) | Yes | 30 | Yes | Yes | Yes | Yes |
| Isolated (v2) | Yes, in your own environment | More | Yes | Yes | Yes | Native |

**Scale up** changes the tier or size of the instances. **Scale out** changes how many instances run, manually or with **autoscale** rules and profiles (default, recurring schedule, fixed date). Slots never add capacity, because they run on the same plan.

> **Must know:** deployment slots and autoscale start at Standard; Basic scales out manually to 3 instances.

> **Exam trap:** scaling up to Premium makes instances bigger all day; it is not automatic scale-out.

## Creating and configuring a web app

The app name becomes the default host name, name.azurewebsites.net, so it must be globally unique. Creating an app means choosing the runtime stack (or a container), the operating system, the region and the plan.

| Setting | Where | Notes |
|---|---|---|
| App settings and connection strings | Configuration / Environment variables | Exposed to the app as environment variables |
| Secrets | Key Vault references | App setting resolves the secret through the app's managed identity |
| HTTPS Only | TLS/SSL settings | Redirects HTTP to HTTPS |
| Minimum TLS version | TLS/SSL settings | Set 1.2 |
| Always On | Configuration | Keeps the app loaded (Basic and up) |

Certificates for custom domains:

| Certificate | Cost | Notes |
|---|---|---|
| App Service managed certificate | Free | Auto-renewed; one host name; no wildcard; not exportable |
| App Service certificate | Paid | Bought through Azure, stored in Key Vault, wildcard available |
| Imported (PFX) or from Key Vault | Your own | Any certificate you control |

Bindings use **SNI SSL** by default; clients that do not send SNI need **IP based SSL**.

> **Must know:** a wildcard certificate cannot be a free managed certificate.

> **Exam trap:** a Key Vault reference keeps the app setting name the same, so the app code does not change.

## Custom domains

| Domain | Records at your DNS provider |
|---|---|
| Subdomain (www.contoso.com) | CNAME to name.azurewebsites.net, plus TXT asuid.www with the verification ID |
| Root (contoso.com) | A record to the app's IP address, plus TXT asuid with the verification ID |

The **custom domain verification ID** is on the app's Custom domains page. The TXT record proves ownership and protects against subdomain takeover. Custom domains are not available on the Free tier.

> **Must know:** a root domain cannot use a CNAME; use an A record plus the asuid TXT record.

> **Exam trap:** MX and NS records play no part in mapping a custom domain to a web app.

## Backups, networking and deployment slots

**Backups:** App Service has automatic backups (no setup) and custom backups (on demand or scheduled) on Basic, Standard, Premium and Isolated; on Basic only the production slot can be backed up. Custom backups go to a storage account you choose, can include databases linked through connection strings (Microsoft has announced this stops on March 31, 2028), and can be restored to the same app, another app or a slot. Test a backup by restoring it to a new app or a staging slot.

**Networking:**

| Direction | Feature |
|---|---|
| App calls into a VNet (outbound) | VNet integration (delegated subnet, at least /28, /26 recommended) |
| Clients reach the app on a private IP (inbound) | Private endpoint |
| Allow or deny inbound by IP or VNet | Access restrictions |
| Reach an on-premises host and port | Hybrid connections |

**Deployment slots** (Standard and up) are live apps with their own host names, such as name-staging.azurewebsites.net. A **swap** exchanges staging and production with no downtime, and swapping back is the rollback. Settings marked **deployment slot setting** stay with their slot. **Swap with preview** applies production settings to staging and pauses so you can validate; **auto swap** swaps after every deployment.

Basic plan → scale up to Standard → create a staging slot → deploy and test → swap → swap back if needed

> **Must know:** mark connection strings that must not travel, such as the test database, as slot settings.

> **Exam trap:** VNet integration is outbound only; for private inbound access you need a private endpoint.

## Check yourself

1. A web app on a Basic plan needs a staging slot and autoscale at the lowest cost. What do you do first?
   - [x] Scale up to Standard
   - [ ] Add instances on Basic
   - [ ] Move to Isolated
   - [ ] Create a second Basic plan
2. A web app must reach a database VM on a private IP. What do you configure?
   - [x] VNet integration for the app
   - [ ] A private endpoint for the app
   - [ ] Access restrictions
   - [ ] HTTPS Only
3. A container app must send 20% of traffic to a new version. What do you configure?
   - [ ] Two separate Container Apps environments with a load balancer in front of them
   - [x] Multiple revision mode with traffic weights
   - [ ] A container group with both images
   - [ ] An HTTP scale rule
4. Which Azure Container Registry tier supports geo-replication?
   - [ ] Basic
   - [x] Premium
   - [ ] Standard
   - [ ] Every tier
5. In Azure Container Instances, what do containers that share a lifecycle, network and storage form?
   - [ ] A scale set
   - [ ] A pod in AKS
   - [x] A container group
   - [ ] A revision
6. A job in Azure Container Instances should run once and never restart. Which restart policy?
   - [ ] Always
   - [ ] OnFailure
   - [ ] Hourly
   - [x] Never
7. You need serverless containers that scale to zero on HTTP traffic and keep revisions. Which service?
   - [x] Azure Container Apps
   - [ ] Azure Container Instances
   - [ ] Azure Container Registry
   - [ ] Virtual Machine Scale Sets
8. An App Service plan is on Basic. You need autoscale and deployment slots. What do you do?
   - [ ] Add instances manually
   - [x] Scale up to Standard or higher
   - [ ] Move the app to a new region
   - [ ] Turn on Always On and then add instances by hand
9. A connection string must stay with the production slot after a swap. What do you do?
   - [ ] Hard-code the string in the application before each swap
   - [ ] Use a Free plan
   - [x] Mark it as a deployment slot setting
   - [ ] Store it in a tag
10. Which App Service tier does not support custom domains?
   - [ ] Basic
   - [ ] Standard
   - [ ] Premium
   - [x] Free
11. A web app must reach a database VM inside a virtual network. What do you set up?
   - [x] Virtual network integration on the app
   - [ ] A private endpoint placed on the network interface of the database VM
   - [ ] A custom domain
   - [ ] A deployment slot
12. You map www.contoso.com to a web app. Which DNS record do you add?
   - [ ] An MX record
   - [x] A CNAME to the app's default host name
   - [ ] An NS record
   - [ ] A PTR record
