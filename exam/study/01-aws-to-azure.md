---
title: From AWS to Azure
emoji: 🌉
summary: What your AWS Solutions Architect experience gives you for AZ-104, and the places where it leads you to the wrong answer.
sections: Entra ID, RBAC, Policy & locks, Subs & cost, Storage accounts, VMs, VNets & peering, NSG & Bastion, Load Balancer, Metrics & logs, Backup
---

## An administrator exam, not an architect exam

Your SAA-C03 knowledge covers most of the concepts: regions and zones, identity, private networks, object storage, scaling, monitoring and backup. AZ-104 asks about them from a different angle. It is an **administrator** exam. The questions ask which setting is missing, which role is the least privilege, which tier unlocks a feature, and in what order you click through a task.

Most stems end with a requirement such as "least administrative effort", "minimize cost" or "least privilege". Read that last line first. It usually rules out two options straight away.

| SAA-C03 habit | What AZ-104 wants instead |
|---|---|
| Pick the best architecture | Pick the exact setting, role, SKU or step |
| Any service that works | The narrowest built-in role at the narrowest scope |
| Design for scale | Know which tier unlocks slots, autoscale, zones or private access |
| Reason about services | Reason about portal blades, defaults and limits |

> **Must know:** in AZ-104 "least privilege" means the narrowest built-in role at the narrowest scope, and "least effort" usually means one assignment at a higher scope that is inherited.

> **Exam trap:** the AWS-shaped answer (write a policy document, add a script) is rarely right. Azure usually has a built-in role, a built-in policy or a portal setting for it.

## Identity and access

AWS gives every account its own IAM. Azure has one identity service for the whole organization, **Microsoft Entra ID**, and every subscription trusts exactly one Entra tenant. Users, groups, guests and app identities live in the tenant, not in a subscription.

Permissions work through **role assignments**: a security principal, a role definition and a scope. Assignments are inherited down the hierarchy: management group, subscription, resource group, resource. Azure RBAC is additive, and there is no customer-written explicit deny. Deny assignments exist, but Azure creates them (for example for deployment stacks and managed applications).

| Topic | AWS | Azure |
|---|---|---|
| Identity store | IAM per account, IAM Identity Center | One Microsoft Entra tenant for all subscriptions |
| Permissions | JSON policies attached to identities | Role assignment = principal + role + scope |
| Explicit deny | Any policy can deny | Only Azure-created deny assignments |
| Admin of the directory | IAM permissions | Microsoft Entra roles (a separate system) |
| Identity for a workload | Instance profile / role | Managed identity (system- or user-assigned) |
| Temporary credentials | STS | Tokens issued by Entra ID |

There are **two separate permission systems**. Microsoft Entra roles (Global Administrator, User Administrator, Helpdesk Administrator) manage the directory. Azure roles (Owner, Contributor, Reader, Virtual Machine Contributor) manage resources. A Global Administrator has no access to subscriptions until they elevate access.

> **Must know:** Owner, Contributor and Reader manage the control plane only. Reading blob data or secrets needs data roles such as Storage Blob Data Reader or Key Vault Secrets User.

> **Exam trap:** "Security Administrator" and "User Administrator" sound like they could manage resources. They are Microsoft Entra roles and give nothing in a subscription.

## Accounts, organizations and governance

An AWS account is roughly an Azure **subscription**: a billing and resource boundary. AWS Organizations and OUs map to **management groups**. A service control policy maps to **Azure Policy**, but Azure Policy does more than deny: it can audit, append, modify tags and deploy missing resources.

Azure adds a level that AWS lacks: the **resource group**. Every resource is in exactly one resource group, resource groups cannot be nested, and deleting a group deletes everything in it. Many questions are built on this scope.

| AWS | Azure | Note |
|---|---|---|
| Organization root | Tenant root management group | Assign here to cover every subscription |
| OU | Management group | Up to six levels below the root |
| Account | Subscription | Billing, quotas, trust one tenant |
| (no equivalent) | Resource group | Lifecycle and RBAC scope |
| SCP | Azure Policy (Deny) | Policy also audits and remediates |
| AWS Config rules | Azure Policy compliance | Existing resources are only reported |
| Termination protection | Resource lock (CanNotDelete) | Locks bind even Owners |
| Tags | Tags | Not inherited by default in either |

> **Must know:** tags are not inherited from the resource group or subscription. To copy them down you assign a policy with the Modify effect and run a remediation task for existing resources.

> **Exam trap:** a Deny policy does not delete or fix resources that already exist. It blocks new requests and marks existing ones non-compliant.

## Networking

An Azure **virtual network** is regional like a VPC, but **a subnet spans every availability zone** of the region. You pick a zone for the VM, not for the subnet. Azure reserves five addresses in every subnet, the same number as AWS.

Filtering uses **network security groups**: one rule list with allow and deny rules processed by priority, stateful, associated with a subnet, a NIC or both. When both exist, traffic must pass both. There are no stateless NACLs.

| Topic | AWS | Azure |
|---|---|---|
| Subnet and zones | Subnet in one AZ | Subnet spans all zones |
| Reserved addresses | 5 per subnet | 5 per subnet |
| Firewall rules | Security group (allow only) + NACL | NSG with allow/deny by priority |
| Internet egress | Internet gateway + NAT gateway | Public IP, NAT gateway or load balancer outbound rules |
| Peering | Non-transitive | Non-transitive (hub needs an appliance + UDRs) |
| Private access to PaaS | Gateway/interface endpoints | Service endpoints / private endpoints |
| Admin access without public IP | Session Manager | Azure Bastion |
| DNS | Route 53 | Azure DNS (public and private zones) |
| Layer 4 load balancer | NLB | Azure Load Balancer |

There is no internet gateway. Outbound traffic leaves through a public IP on the NIC, a NAT gateway on the subnet, or a load balancer's outbound rules. Microsoft is retiring default outbound access, and subnets can be created as private subnets, so explicit egress matters.

> **Must know:** to send traffic through a firewall VM you need a route table (next hop: virtual appliance), IP forwarding on the appliance's NIC, and, across peerings, Allow forwarded traffic.

> **Exam trap:** a service endpoint is not a private IP. The PaaS resource keeps its public endpoint, and on-premises clients cannot use the endpoint. For a private IP reachable from on-premises, use a private endpoint.

## Storage

An S3 bucket maps to a **container** inside a **storage account**. The account is where you set redundancy, the firewall, encryption keys and the default access tier, and its name must be globally unique (3–24 lowercase letters and numbers).

| AWS | Azure |
|---|---|
| S3 bucket | Container in a storage account |
| Presigned URL | SAS (account, service or user delegation) |
| Bucket policy revocation | Stored access policy (service SAS) |
| S3 storage classes | Hot, Cool, Cold and Archive tiers |
| S3 Lifecycle | Lifecycle management rules |
| S3 Versioning | Blob versioning |
| Cross-Region Replication | Object replication, or GRS to the paired region |
| EBS | Managed disks |
| EFS / FSx for Windows | Azure Files (SMB and NFS) |

Geo-redundancy (GRS, RA-GRS, GZRS, RA-GZRS) copies data to the region's **fixed paired region**, which you do not choose. Reading from the secondary needs one of the RA- options.

> **Must know:** Archive cannot be the account's default tier, is not supported with zone-redundant options, and needs rehydration (hours) before data can be read.

> **Exam trap:** regenerating an account key revokes every SAS signed with it. To revoke a few tokens without touching keys, use a stored access policy.

## Compute and deployment

An EC2 instance maps to a **virtual machine**, an Auto Scaling group to a **Virtual Machine Scale Set**. The biggest billing trap: a VM that is stopped from inside the operating system stays **allocated** and keeps being billed for compute. Only **Stop (deallocate)** releases the compute.

| AWS | Azure | Note |
|---|---|---|
| EC2 stop | Stop (deallocate) | Shutting down in the OS keeps billing |
| Spread placement group | Availability set | Fault and update domains in one datacenter |
| Multi-AZ instances | Availability zones | 99.99% for two or more VMs across zones |
| Auto Scaling group | Scale set | Uniform or Flexible orchestration |
| CloudFormation stack | ARM template / Bicep deployment | No stack object; incremental by default |
| Change set | What-if | Preview before deploying |
| Elastic Beanstalk | App Service | Plan tier decides features |
| ECS on Fargate (simple) | Azure Container Instances | One container group, no autoscale |
| App Runner | Azure Container Apps | Scale to zero, revisions |
| ECR | Azure Container Registry | AcrPull / AcrPush roles |

A template deployment in **Complete** mode deletes resources in the resource group that the template does not list. Incremental mode, the default, leaves them alone.

> **Must know:** deployment slots and autoscale need App Service Standard or higher; Basic scales out manually only.

> **Exam trap:** moving a VM to another resource group or subscription does not move its region. To change region use Azure Resource Mover or Site Recovery.

## Monitoring and backup

CloudWatch and CloudTrail map to **Azure Monitor**. The **activity log** records control-plane operations for 90 days. Resource logs are not collected at all until you create a **diagnostic setting** that sends them to a Log Analytics workspace, a storage account or Event Hubs. Logs are queried with KQL.

| AWS | Azure |
|---|---|
| CloudWatch metrics | Azure Monitor metrics (93 days) |
| CloudWatch Logs + Insights | Log Analytics workspace + KQL |
| CloudTrail | Activity log |
| CloudWatch alarm + SNS | Alert rule + action group |
| VPC Flow Logs | VNet flow logs (Network Watcher) |
| Reachability Analyzer | IP flow verify, next hop, connection troubleshoot |
| AWS Backup vault | Recovery Services vault or Backup vault |
| Elastic Disaster Recovery | Azure Site Recovery |

Azure has **two vault types**. The Recovery Services vault protects Azure VMs, Azure Files, SQL Server in VMs and on-premises servers with the MARS agent, and it hosts Site Recovery. The Backup vault protects blobs, managed disks and some PaaS databases. A VM is backed up to a vault in its own region; Site Recovery uses a vault in the target region.

> **Must know:** a budget never stops resources by itself. It alerts, and it can call an action group that runs automation.

> **Exam trap:** NSG flow logs can no longer be created; new flow logging uses VNet flow logs.

## Check yourself

1. In AWS each subnet lives in one Availability Zone. How does a subnet in an Azure virtual network relate to availability zones?
   - [ ] It belongs to the zone chosen when the subnet is created
   - [x] It spans every availability zone in the region, and you choose the zone per VM
   - [ ] It is tied to one zone, and you create a matching subnet in every other zone
   - [ ] It spans zones only when it is delegated to a service
2. A VM was shut down from inside Windows, and compute charges continue. What should the administrator do?
   - [ ] Remove the VM's public IP
   - [x] Stop the VM from Azure so that it is deallocated
   - [ ] Detach the data disks from the VM and leave the machine running
   - [ ] Move the VM to another resource group
3. A user has the Global Administrator role in Microsoft Entra ID but cannot see any resources in a subscription. Why?
   - [x] Microsoft Entra roles and Azure roles are separate systems, so the user needs an Azure role or must elevate access
   - [ ] Global Administrators can see only resources they created
   - [ ] The subscription trusts more than one tenant
   - [ ] The user must be given a Microsoft Entra ID P2 license before the portal lists any resources
4. In AWS you group accounts and apply service control policies. Which Azure feature enforces rules on what resources can be created?
   - [x] Azure Policy
   - [ ] A custom RBAC role
   - [ ] A resource lock
   - [ ] A management group tag
5. Which Azure container is the closest match to an AWS account as a billing and quota boundary?
   - [ ] Resource group
   - [x] Subscription
   - [ ] Tenant
   - [ ] Management group
6. Which Azure service is the identity directory that replaces AWS IAM users and IAM Identity Center?
   - [ ] Azure Key Vault
   - [ ] Azure Arc
   - [x] Microsoft Entra ID
   - [ ] Azure Policy with built-in identity initiatives
7. An AWS subnet lives in one Availability Zone. How does an Azure subnet differ?
   - [ ] It lives in one datacenter
   - [ ] It can span two regions
   - [ ] It must be pinned to one zone when you create it
   - [x] It spans all availability zones in the region
8. Which Azure resource is the closest match to an AWS security group?
   - [x] Network security group
   - [ ] Azure Firewall
   - [ ] Route table
   - [ ] Application Gateway with a web application firewall policy
9. Which Azure service stores objects the way Amazon S3 does?
   - [ ] Azure Files
   - [x] Blob storage in a storage account
   - [ ] Managed disks
   - [ ] Azure NetApp Files volumes exposed over NFS
10. Which Azure service plays the role of Amazon CloudWatch for metrics, logs and alerts?
   - [ ] Azure Advisor
   - [ ] Microsoft Defender for Cloud
   - [x] Azure Monitor
   - [ ] Network Watcher
11. Which Azure resource matches an Amazon EBS volume attached to an EC2 instance?
   - [ ] Blob storage
   - [ ] Azure Files
   - [ ] Azure Backup
   - [x] A managed disk
12. Which Azure tools fill the role of AWS CloudFormation?
   - [x] ARM templates and Bicep
   - [ ] Azure Automation runbooks
   - [ ] Azure Advisor
   - [ ] Azure Policy initiatives
