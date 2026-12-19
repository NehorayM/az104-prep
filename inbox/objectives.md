# AZ-104 objectives (official skills outline)

Source: Microsoft Learn, *Study guide for Exam AZ-104: Microsoft Azure Administrator*,
<https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-104>
— "Skills measured as of April 17, 2026" (page updated 2026-11-30, read 2026-12-19).
No later revision was announced on the page.

Other facts, same date:
- Certification page <https://learn.microsoft.com/en-us/credentials/certifications/azure-administrator/>:
  100 minutes, proctored, "may have interactive components", retake after 24 hours.
- Duration page <https://learn.microsoft.com/en-us/credentials/support/exam-duration-exam-experience>:
  exams without labs 100 min, exams that may contain labs 120 min; most exams have 40–60
  questions (AZ-104's count is not published); Microsoft Learn may be opened during the exam.
- Passing score: 700 (study guide). Microsoft reports scores on a 1–1000 scale.

The ids (1.1.1 …) are ours, used to track coverage in `exam/questions.json` (field `obj`).
`→ §n` is the exam.json section the objective is filed under.

## 1. Manage Azure identities and governance (20–25%)

### 1.1 Manage Microsoft Entra users and groups → §0
- 1.1.1 Create users and groups
- 1.1.2 Manage user and group properties
- 1.1.3 Manage licenses in Microsoft Entra ID
- 1.1.4 Manage external users
- 1.1.5 Configure self-service password reset (SSPR)

### 1.2 Manage access to Azure resources → §1
- 1.2.1 Manage built-in Azure roles
- 1.2.2 Assign roles at different scopes
- 1.2.3 Interpret access assignments

### 1.3 Manage Azure subscriptions and governance → §2 (policy, locks, tags), §3 (the rest)
- 1.3.1 Implement and manage Azure Policy → §2
- 1.3.2 Configure resource locks → §2
- 1.3.3 Apply and manage tags on resources → §2
- 1.3.4 Manage resource groups → §3
- 1.3.5 Manage subscriptions → §3
- 1.3.6 Manage costs by using alerts, budgets, and Azure Advisor recommendations → §3
- 1.3.7 Configure management groups → §3

## 2. Implement and manage storage (15–20%)

### 2.1 Configure access to storage → §5 (identity-based Azure Files → §7)
- 2.1.1 Configure Azure Storage firewalls and virtual networks
- 2.1.2 Create and use shared access signature (SAS) tokens
- 2.1.3 Configure stored access policies
- 2.1.4 Manage access keys
- 2.1.5 Configure identity-based access for Azure Files → §7

### 2.2 Configure and manage storage accounts → §4
- 2.2.1 Create and configure storage accounts
- 2.2.2 Configure Azure Storage redundancy
- 2.2.3 Configure object replication
- 2.2.4 Configure storage account encryption
- 2.2.5 Manage data by using Azure Storage Explorer and AzCopy

### 2.3 Configure Azure Files and Azure Blob Storage → §6 (blob), §7 (files)
- 2.3.1 Create and configure a file share in Azure Files → §7
- 2.3.2 Create and configure a container in Azure Blob Storage → §6
- 2.3.3 Configure storage tiers → §6
- 2.3.4 Configure soft delete for blobs and containers → §6
- 2.3.5 Configure snapshots and soft delete for Azure Files → §7
- 2.3.6 Configure blob lifecycle management → §6
- 2.3.7 Configure blob versioning → §6

## 3. Deploy and manage Azure compute resources (20–25%)

### 3.1 Automate deployment of resources by using ARM templates or Bicep files → §8
- 3.1.1 Interpret an Azure Resource Manager template or a Bicep file
- 3.1.2 Modify an existing Azure Resource Manager template
- 3.1.3 Modify an existing Bicep file
- 3.1.4 Deploy resources by using an Azure Resource Manager template or a Bicep file
- 3.1.5 Export a deployment as an ARM template or convert an ARM template to a Bicep file

### 3.2 Create and configure virtual machines → §9 (availability → §10)
- 3.2.1 Create a virtual machine
- 3.2.2 Configure encryption at host for Azure virtual machines
- 3.2.3 Move a virtual machine to another resource group, subscription, or region
- 3.2.4 Manage virtual machine sizes
- 3.2.5 Manage virtual machine disks
- 3.2.6 Deploy virtual machines to availability zones and availability sets → §10
- 3.2.7 Deploy and configure Azure Virtual Machine Scale Sets → §10

### 3.3 Provision and manage containers in the Azure portal → §11
- 3.3.1 Create and manage an Azure Container Registry
- 3.3.2 Provision a container by using Azure Container Instances
- 3.3.3 Provision a container by using Azure Container Apps
- 3.3.4 Manage sizing and scaling for containers, including Azure Container Instances and Azure Container Apps

### 3.4 Create and configure Azure App Service → §12
- 3.4.1 Provision an App Service plan
- 3.4.2 Configure scaling for an App Service plan
- 3.4.3 Create an App Service
- 3.4.4 Configure certificates and Transport Layer Security (TLS) for an App Service
- 3.4.5 Map an existing custom DNS name to an App Service
- 3.4.6 Configure backup for an App Service
- 3.4.7 Configure networking settings for an App Service
- 3.4.8 Configure deployment slots for an App Service

## 4. Implement and manage virtual networking (15–20%)

### 4.1 Configure and manage virtual networks in Azure → §13 (routes, troubleshooting → §14)
- 4.1.1 Create and configure virtual networks and subnets
- 4.1.2 Create and configure virtual network peering
- 4.1.3 Configure public IP addresses
- 4.1.4 Configure user-defined routes → §14
- 4.1.5 Troubleshoot network connectivity → §14

### 4.2 Configure secure access to virtual networks → §15 (endpoints → §16)
- 4.2.1 Create and configure network security groups (NSGs) and application security groups
- 4.2.2 Evaluate effective security rules in NSGs
- 4.2.3 Implement Azure Bastion
- 4.2.4 Configure service endpoints for Azure platform as a service (PaaS) → §16
- 4.2.5 Configure private endpoints for Azure PaaS → §16

### 4.3 Configure name resolution and load balancing → §17 (DNS), §18 (load balancer)
- 4.3.1 Configure Azure DNS → §17
- 4.3.2 Configure an internal or public load balancer → §18
- 4.3.3 Troubleshoot load balancing → §18

## 5. Monitor and maintain Azure resources (10–15%)

### 5.1 Monitor resources in Azure → §19 (metrics, logs), §20 (alerts, Insights), §21 (Network Watcher)
- 5.1.1 Interpret metrics in Azure Monitor → §19
- 5.1.2 Configure log settings in Azure Monitor → §19
- 5.1.3 Query and analyze logs in Azure Monitor → §19
- 5.1.4 Set up alert rules, action groups, and alert processing rules in Azure Monitor → §20
- 5.1.5 Configure and interpret monitoring of VMs, storage accounts, and networks by using Azure Monitor Insights → §20
- 5.1.6 Use Azure Network Watcher and Connection monitor → §21

### 5.2 Implement backup and recovery → §22 (Backup), §23 (Site Recovery)
- 5.2.1 Create a Recovery Services vault → §22
- 5.2.2 Create an Azure Backup vault → §22
- 5.2.3 Create and configure a backup policy → §22
- 5.2.4 Perform backup and restore operations by using Azure Backup → §22
- 5.2.5 Configure Azure Site Recovery for Azure resources → §23
- 5.2.6 Perform a failover to a secondary region by using Site Recovery → §23
- 5.2.7 Configure and interpret reports and alerts for backups → §22
