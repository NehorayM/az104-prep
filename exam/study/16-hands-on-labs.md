---
title: Hands-on labs: what to click
emoji: 🧪
summary: The 20 labs from your workbook as portal walkthroughs — where each setting lives, what to enter and why. Read them before the exam even if you cannot do them all.
sections: Entra ID, RBAC, Policy & locks, Subs & cost, Storage accounts, Storage access, Blob Storage, Azure Files, ARM & Bicep, VMs, Availability & VMSS, Containers, App Service, VNets & peering, NSG & Bastion, Endpoints, Azure DNS, Load Balancer, Metrics & logs, Alerts, Network Watcher, Backup, Site Recovery
---

## Lab 1: Budget and alert, before anything else

Avoid a surprise bill, and learn budgets and action groups. You need your own subscription with Owner rights. This lab costs nothing. Do it first, so every lab after it is under a budget.

| Step | Where in the portal | What to set |
|---|---|---|
| Open Budgets | Portal › search "Cost Management" › Cost Management › Budgets | At the top, check that the Scope is your subscription. If not, click Scope and choose it. Click + Add. |
| Budget details | Create budget › Budget details | Name: budget-az104; Reset period: Monthly; Creation date: Today (the default); Expiration date: Keep the default; Amount: 20 |
| Two alert conditions | Create budget › Set alerts › Alert conditions | Type: Actual; % of budget: 50; Type (row 2): Forecasted; % of budget (row 2): 80; Alert recipients (email): Your email |
| Create an action group | Set alerts › Action group › Manage action group › + Create | Resource group: rg-az104-lab1; Region: Global; Action group name: ag-az104-email; Display name: az104mail; Notifications › Notification type: Email/SMS message/Push/Voice; Notifications › Name: email-me |
| Cost analysis | Cost Management › Cost analysis | Open the view of costs by resource group. In the Group by menu, choose Resource group name, then Tag. Set the date range to the current month. |

> **Must know:** This is how you see who spends money. Tags let you split costs by department or project, and you will see this again in lab 4.

### Lab card

Cost Management → Budget → Alert condition → Action group → Email

| | |
|---|---|
| Cost | Free |
| Licence | None. You need Owner or Cost Management Contributor on the subscription |
| Challenge | Add a second budget that covers only the resource group rg-az104-lab1 |
| Done when | The budget list shows two budgets with two different scopes |
| Proof of cleanup | Keep the budget. Nothing in this lab is billed |

## Lab 2: Users, groups and password reset

Get to know Entra ID from the admin side. You need the Global Administrator role in the tenant. This lab costs nothing. The P2 trial is free for a limited time.

| Step | Where in the portal | What to set |
|---|---|---|
| Start the P2 trial | Portal › Microsoft Entra ID › Licenses › All products › + Try / Buy | Choose Microsoft Entra ID P2, open Free trial and click Activate. Refresh after a few minutes, and check that the license shows in All products. |
| Create the first user | Microsoft Entra ID › Users › + New user › Create new user | User principal name: dana; Display name: Dana Sales; Password: Auto-generate password; Account enabled: ✓; Properties › Department: Sales; Properties › Usage location: Israel |
| Bulk create | Users › Bulk operations › Bulk create | Click Download and get the CSV file. Open it in a spreadsheet. Do not delete the two header rows. Fill three rows: name, user name with your domain, initial password, and Yes in the account enabled column. Save as CSV, upload it and click Submit. Then open Bulk operation results and check for errors. |
| Invite a guest | Users › + New user › Invite external user | Email: A private email of yours; Display name: Guest Test; Send invite message: ✓ |
| Limit invitations to a domain | Microsoft Entra ID › External Identities › External collaboration settings | Collaboration restrictions: Allow invitations only to the specified domains (most restrictive); Target domains: partner.com |
| Dynamic group | Microsoft Entra ID › Groups › + New group | Group type: Security; Group name: sales-dynamic; Membership type: Dynamic User; Dynamic user members › Add dynamic query: Property: department · Operator: Equals · Value: Sales |
| Administrative unit | Microsoft Entra ID › Administrative units › + Add | Name: au-sales; Assign roles: Skip. You do it after creation |
| SSPR for a group | Microsoft Entra ID › Password reset › Properties | Self service password reset enabled: Selected; Select group: sales-dynamic; Authentication methods › Number of methods required to reset: 1. The methods themselves are managed in Microsoft Entra ID › Authentication methods › Policies: enable Email OTP for the group there |
| Delete and restore | Users › (user) › Delete · Users › Deleted users | Delete a user from the bulk create. Open Deleted users, select them and click Restore users. |

> **Must know:** None, Selected or All. The exam asks how to enable SSPR for only some users, and the answer is Selected with a group.

### Lab card

User → Department property → Dynamic group → SSPR

| | |
|---|---|
| Cost | Free during the trial |
| Licence | Entra ID P1 for dynamic groups and for administrators of an administrative unit. The P2 trial covers both |
| Challenge | Give a Helpdesk Administrator rights over au-sales only, and check that they cannot reset a user outside it |
| Done when | The reset works for Dana and fails for a user outside the unit |
| Proof of cleanup | Users and Deleted users hold no lab accounts, and the trial is set not to become a paid plan |

## Lab 3: Permissions at several levels

Understand permission inheritance and the difference between roles. You need the users from lab 2. Very small cost: an empty storage account.

| Step | Where in the portal | What to set |
|---|---|---|
| Two resource groups | Portal › Resource groups › + Create | Subscription: Yours; Resource group: rg-az104-lab3a; Region: West Europe |
| Reader on the subscription | Subscriptions › (your subscription) › Access control (IAM) › + Add › Add role assignment | Role › Job function roles: Reader; Members › Assign access to: User, group, or service principal; Members › + Select members: yossi |
| Contributor on one group | rg-az104-lab3a › Access control (IAM) › + Add › Add role assignment | Role › Privileged administrator roles: Contributor; Members: yossi |
| Test as the user | InPrivate window › portal.azure.com › yossi | Sign in as yossi in a private window. Create a storage account in rg-az104-lab3a. Name: 3 to 24 lowercase letters and numbers, unique in all of Azure. Try to create a resource in rg-az104-lab3b. In rg-az104-lab3a › Access control (IAM), try + Add › Add role assignment. |
| Check access | rg-az104-lab3b › Access control (IAM) › Check access › Check access | Go back to the admin window. Search for yossi and select him. |
| Custom role | Subscription › Access control (IAM) › + Add › Add custom role | Custom role name: VM Operator Lab; Baseline permissions: Clone a role; Role to clone: Reader; Permissions › + Add permissions: Microsoft.Compute › Virtual Machines › start, deallocate; Assignable scopes: Your subscription. |
| Data plane versus management plane | Storage account › Containers › + Container › open container | As admin, create a container named data and upload a file. As yossi, open the container. Next to Authentication method, click Switch to Microsoft Entra user account. As admin, give yossi Storage Blob Data Reader on the storage account, wait a few minutes and try again. |

> **Must know:** Contributor controls the resource, not the data in it. For data you need a data role, like Storage Blob Data Reader.

### Lab card

Subscription: Reader → Resource group: Contributor → Storage account: Blob Data Reader

| | |
|---|---|
| Cost | Close to zero |
| Licence | None |
| Challenge | Let yossi start a VM in one group but not create one, with your custom role only |
| Done when | Start works and Create gives an authorization error |
| Proof of cleanup | No role assignment for yossi is left at any scope, and the custom role is deleted |

## Lab 4: Policy, tags and locks

See a denying policy, a remediating policy and a lock in action. This lab costs almost nothing. Use a new resource group, so the policy and locks do not get in the way of other labs.

| Step | Where in the portal | What to set |
|---|---|---|
| Allowed locations policy | Portal › Policy › Authoring › Assignments › Assign policy | Scope: Subscription › rg-az104-lab4; Policy definition: Allowed locations; Assignment name: allow-westeurope; Parameters › Allowed locations: West Europe; Non-compliance messages: Only West Europe is allowed |
| Test the block | Storage accounts › + Create | Wait about half an hour. Create a storage account in rg-az104-lab4 in North Europe. Create another one in West Europe. |
| Tag on the resource group | rg-az104-lab4 › Tags | Name: CostCenter; Value: 1001 |
| A policy that inherits a tag | Policy › Assignments › Assign policy | Scope: rg-az104-lab4; Policy definition: Inherit a tag from the resource group; Parameters › Tag Name: CostCenter; Remediation › Create a remediation task: ✓; Remediation › Managed identity: System assigned managed identity |
| Remediation task | Policy › Remediation › Remediation tasks | Wait for the task to finish. If none was created, open Policies to remediate, choose the assignment and click Remediate. |
| Delete lock | rg-az104-lab4 › Settings › Locks › + Add | Lock name: no-delete; Lock type: Delete |
| Read-only lock | Locks › no-delete › Edit | Lock type: Read-only |
| Remove | Locks › Delete | Delete the lock. In Policy › Assignments, delete both assignments. |

> **Must know:** A policy fixes new resources by itself. Existing resources are fixed only by a remediation task.

### Lab card

Policy definition → Assignment → Compliance → Remediation task

| | |
|---|---|
| Cost | Close to zero |
| Licence | None |
| Challenge | Exclude one resource group from the location policy with an exemption that ends in a week |
| Done when | The group shows as Exempt in the compliance view |
| Proof of cleanup | Policy › Assignments shows no lab assignment, Locks is empty, and the group can be deleted |

## Lab 5: Storage account and blobs

Practice redundancy, tiers, lifecycle, data protection and SAS. Very small cost. Do not upload large files. The storage account name must be unique in all of Azure.

| Step | Where in the portal | What to set |
|---|---|---|
| Create a storage account | Portal › Storage accounts › + Create › Basics | Resource group: rg-az104-lab5; Storage account name: stlab5xyz; Region: West Europe; Performance: Standard; Redundancy: Locally-redundant storage (LRS) |
| Change redundancy | Storage account › Data management › Redundancy | Redundancy: Geo-redundant storage (GRS) |
| Container and upload | Data storage › Containers › + Container | Name: docs; Anonymous access level: Private (no anonymous access) |
| Data protection | Data management › Data protection | Enable soft delete for blobs: ✓ · 7 days; Enable soft delete for containers: ✓ · 7 days; Enable versioning for blobs: ✓ |
| Previous version and undelete | docs › Upload (Overwrite) › blob › Versions | Edit one file locally, and upload it again with the same name. Tick Overwrite if files already exist. Open the blob › Versions, choose the previous version and click Make current version. Delete another file. Turn on Show deleted blobs, and in the file's menu choose Undelete. |
| Archive and rehydrate | docs › blob › Change tier | Access tier: Archive |
| Lifecycle management | Data management › Lifecycle management › Add a rule | Rule name: cool-then-delete; Rule scope: Apply rule to all blobs in your storage account; Blob type / subtype: Block blobs · Base blobs; Base blobs › If: Last modified · More than 30 days ago; Then: Move to cool storage; + Add conditions: More than 365 days ago › Delete the blob |
| Stored access policy and SAS | docs › Settings › Access policy › + Add policy | Identifier: read-2h; Permissions: Read; Start / Expiry time: Now / in two hours |
| Account firewall | Security + networking › Networking › Firewalls and virtual networks | Public network access: Enabled from selected virtual networks and IP addresses; Firewall › Add your client IP address: ✓ |

> **Must know:** The rule runs once a day. Lifecycle does not move back from Cool to Hot by last modified. There is a last access condition for that.

### Lab card

Storage account → Container → Blob → Tier → Lifecycle rule

| | |
|---|---|
| Cost | A few cents |
| Licence | None |
| Challenge | Give a friend read access to one blob for one hour, in a way that you can cancel early |
| Done when | The link works, and stops when you change the stored access policy |
| Proof of cleanup | The resource group is gone, and Deleted accounts in Storage accounts shows only accounts that you meant to delete |

## Lab 6: File share

Get to know file shares, snapshots and soft delete. There is a Windows VM here, so there is a cost. Stop and delete it right at the end. You can use the storage account from lab 5, after you set its firewall back to all networks.

| Step | Where in the portal | What to set |
|---|---|---|
| Create a file share | Storage account › Data storage › File shares › + File share | Name: share1; Access tier: Transaction optimized; Backup › Enable backup: Clear it |
| A Windows VM | Virtual machines › + Create › Azure virtual machine | Resource group: rg-az104-lab6; Virtual machine name: vm-files; Image: Windows Server 2022 Datacenter: Azure Edition; Size: Standard_B2s; Username / Password: Your own name and a strong password; Public inbound ports: Allow selected ports · RDP (3389) |
| Connect the share | share1 › Connect › Windows | Drive letter: Z; Authentication method: Storage account key |
| A file and a snapshot | share1 › Operations › Snapshots › + Add snapshot | On Z, create a text file named notes with one line. In the portal, create a snapshot. You can add a comment. |
| Restore from the snapshot | share1 › Snapshots › snapshot › notes › Restore | Delete notes from Z. In the portal, open the snapshot, choose the file and click Restore. Choose a new name or overwrite the original. Delete it again, and this time on the VM: right-click Z › Properties › Previous Versions › Restore. |
| Share soft delete | Storage account › Data management › Data protection | Enable soft delete for file shares: ✓ · 7 days |
| Identity-based access: read | Storage account › Data storage › File shares › Identity-based access | Open the screen and go over the three sources: AD DS, Microsoft Entra Domain Services and Microsoft Entra Kerberos. In share1 › Access control (IAM), search for the roles that start with Storage File Data SMB Share. |

> **Must know:** Three layers: an authentication source for the account, a share-level role, and NTFS permissions on folders and files. You come back to this in lab 18.

### Lab card

Storage account → File share → Snapshot → Mounted drive on the VM

| | |
|---|---|
| Cost | A small VM by the hour |
| Licence | None |
| Challenge | Delete one file on the mounted drive and bring it back without the portal |
| Done when | Previous versions in Windows shows the file, and it opens again |
| Proof of cleanup | No VM, disk or public address is left in the group |

## Lab 7: Deployment template

Read a real template, deploy it, export it and convert it. Almost no cost: one storage account. You write no code, you only read, change values and deploy.

| Step | Where in the portal | What to set |
|---|---|---|
| Open a ready template | Portal › search "Deploy a custom template" › Custom deployment | Template source: Quickstart template; Quickstart template: storage-account-create |
| Find the parts | Edit template › left pane | In the tree on the left, click Parameters, Variables, Resources and Outputs. Each click marks that part in the file. Write on paper: which parameters there are, the default of each one, and which values are allowed. |
| Deploy | Edit template › Save › Basics | Resource group: rg-az104-lab7; Region: West Europe; Storage Account Type: Standard_LRS; Location: Keep the default |
| The deployment record | rg-az104-lab7 › Settings › Deployments | Open the deployment and go over Overview, Inputs, Outputs and Template. |
| Export template | rg-az104-lab7 › Automation › Export template | Compare to what you deployed: which parameters were made, and which settings show that you did not write. Click Download and save the file. |
| Convert to Bicep | Portal top bar › Cloud Shell › Bash | Storage: No storage account required |
| What-if | Cloud Shell | Run the resource group deployment command from the commands table with the What-if option, and change Storage Account Type to Standard_GRS. Read the output: create, modify, delete or no change. |

> **Must know:** Parameters come from outside. Variables are computed inside. Resources are what gets created. Outputs are what comes back at the end.

### Lab card

Template → Parameters → Deployment → Export → Bicep

| | |
|---|---|
| Cost | Close to zero |
| Licence | None |
| Challenge | Deploy the same template again with another redundancy, and predict the result with what-if first |
| Done when | What-if shows one change and no new resource |
| Proof of cleanup | The resource group is deleted. The deployment history goes with it |

## Lab 8: VMs, disks and availability

Get to know the VM lifecycle and the availability options. Two small VMs, so there is a cost. Stop them at the end of each session and delete at the end. Pick a region with availability zones, like West Europe.

| Step | Where in the portal | What to set |
|---|---|---|
| First VM in zone 1 | Virtual machines › + Create › Azure virtual machine › Basics | Resource group: rg-az104-lab8; Virtual machine name: vm-z1; Region: West Europe; Availability options: Availability zone; Zone options: Self-selected zone; Availability zone: Zone 1; Image: Ubuntu Server 24.04 LTS; Size: Standard_B1s; Authentication type: Password; Public inbound ports: None |
| Second VM in zone 2 | Virtual machines › + Create | Virtual machine name: vm-z2; Availability zone: Zone 2; Virtual network: vnet-lab8 |
| Shutdown inside versus Stop | vm-z1 › Operations › Run command › RunShellScript | Write the Linux shutdown command and run it. The portal may not get an answer, because the machine shut down. In Overview, read Status. Click Start, then Stop from the portal. Read Status again. |
| Resize | vm-z2 › Availability + scale › Size | While the VM runs, see which sizes are offered. Stop it and open the screen again. Compare. Choose another size and click Resize. |
| Data disk and snapshot | vm-z1 › Settings › Disks › + Create and attach a new disk | LUN: 0; Disk name: vm-z1-data1; Storage type: Standard SSD; Size (GiB): 4 |
| Encryption at host: read | vm-z1 › Settings › Disks › Additional settings | Find Encryption at host. If it is grayed out, read the message. In Subscription › Settings › Preview features, search for EncryptionAtHost. |
| Move to another resource group | rg-az104-lab8 › select › Move › Move to another resource group | Create rg-az104-lab8b. Select vm-z1. The portal adds the dependent resources: disks and NIC. Wait for validation, confirm and click Move. |

> **Must know:** While the VM runs, only sizes on the current hardware cluster are offered. After deallocate, all sizes in the region are. Resizing restarts the VM.

### Lab card

VM → Data disk → Resize → Availability zone

| | |
|---|---|
| Cost | Two small VMs by the hour |
| Licence | None |
| Challenge | Move a data disk from the first VM to the second without losing a file |
| Done when | The file opens on the second VM |
| Proof of cleanup | The group has no VM, disk, network interface or public address. Disks can stay after a VM is deleted |

## Lab 9: Scale set with autoscale

Configure scale out and scale in by a metric. Up to three small VMs, so there is a cost. Delete the resource group at the end.

| Step | Where in the portal | What to set |
|---|---|---|
| Create a scale set | Virtual machine scale sets › + Create › Basics | Resource group: rg-az104-lab9; Virtual machine scale set name: vmss-lab9; Region: West Europe; Availability zone: Zones 1, 2; Orchestration mode: Flexible; Scaling mode: Manually update capacity; Instance count: 1; Image / Size: Ubuntu Server 24.04 LTS · Standard_B1s; Authentication type: Password |
| Manual scale | vmss-lab9 › Availability + scale › Scaling › Manual scale | Instance count: 3 |
| Custom autoscale | Scaling › Custom autoscale | Scale mode: Scale based on a metric; Instance limits: Minimum 1 · Maximum 3 · Default 1 |
| The two rules | Custom autoscale › + Add a rule | Metric name: Percentage CPU; Operator / threshold (out): Greater than · 70; Duration (minutes): 10; Operation (out): Increase count by · 1; Operator / threshold (in): Less than · 30; Operation (in): Decrease count by · 1; Cool down (minutes): 5 |
| Scale-in policy | Scaling › Scale-In Policy | Scale-in policy: Newest VM |
| Custom Script Extension: read | vmss-lab9 › Settings › Extensions + applications › + Add | Choose Custom Script For Linux and go over the fields: the script file from a storage account, and the command that runs it. |

> **Must know:** An extension runs a script after the VM starts, like installing a web server. On new instances it runs by itself.

### Lab card

Scale set → Metric → Rule → New instance

| | |
|---|---|
| Cost | Up to three small VMs by the hour |
| Licence | None |
| Challenge | Add a schedule that keeps two instances between 08:00 and 10:00 |
| Done when | The Run history of autoscale shows the change at 08:00 |
| Proof of cleanup | The scale set and its load balancer are gone |

## Lab 10: Containers

Get to know the three container services on the exam. A small cost. A Basic registry costs a few dollars a month, so delete it at the end.

| Step | Where in the portal | What to set |
|---|---|---|
| Container registry | Container registries › + Create › Basics | Resource group: rg-az104-lab10; Registry name: acrlab10xyz; Location: West Europe; Pricing plan: Basic |
| Container instance | Container instances › + Create › Basics | Container name: aci-hello; Image source: Quickstart images; Image: mcr.microsoft.com/azuredocs/aci-helloworld:latest (Linux); Networking › Networking type: Public; Networking › DNS name label: acihelloxyz; Networking › Ports: 80 · TCP; Advanced › Restart policy: Always |
| Check the container | aci-hello › Overview · Settings › Containers | Copy the FQDN and open it in a browser. In Containers, open the Logs and Events tabs. |
| Container app | Container Apps › + Create › Container App | Container app name: ca-hello; Container Apps environment: Create new; Container › Use quickstart image: ✓ · Simple hello world container; Ingress › Ingress: Enabled; Ingress › Ingress traffic: Accepting traffic from anywhere; Ingress › Target port: 80 |
| Scale rule | ca-hello › Application › Scale | Min replicas: 0; Max replicas: 5; + Add › Type: HTTP scaling; Concurrent requests: 10 |
| Traffic split | ca-hello › Application › Revisions and replicas | Revision mode: Multiple; Traffic: 80 · 20 |

> **Must know:** A container app scales by itself, even to zero. A container instance does not scale by itself.

### Lab card

Image → Registry → Container Instances or Container Apps

| | |
|---|---|
| Cost | A few dollars a month if you forget the registry |
| Licence | None |
| Challenge | Run a container that ends by itself and never starts again |
| Done when | The state is Terminated with exit code 0, and the restart count is 0 |
| Proof of cleanup | The registry, the container group and the Container Apps environment are deleted |

## Lab 11: Web app

Practice tiers, deployment slots, scaling and access. Standard tier costs money by the hour. Do the lab in one session and delete at the end. If you will do lab 19, keep the app until then.

| Step | Where in the portal | What to set |
|---|---|---|
| A web app on Basic | App Services › + Create › Web App › Basics | Resource group: rg-az104-lab11; Name: app-lab11-xyz; Publish: Code; Runtime stack: Node 20 LTS; Operating System: Linux; Region: West Europe; Linux Plan: asp-lab11; Pricing plan: Basic B1 |
| No slots on Basic | app › Deployment › Deployment slots | Read the message asking you to upgrade. In Settings › Scale up (App Service plan), choose Standard S1 and click Select or Upgrade. |
| A slot named staging | Deployment slots › + Add slot | Name: staging; Clone settings from: Do not clone settings |
| Settings that stay and settings that move | app › Settings › Environment variables › App settings › + Add | Name / Value (production): GREETING · prod; Name / Value (production): VERSION · v1; Name / Value (staging): GREETING · staging; Name / Value (staging): VERSION · v2 |
| Swap | Deployment slots › Swap | Source: staging; Target: production |
| Autoscale | App Service plan › Settings › Scale out (App Service plan) | Scale out method: Rule Based; Instance limits: Minimum 1 · Maximum 3 · Default 1; Rule: CPU Percentage > 70 · Increase by 1 |
| Access restriction | app › Settings › Networking › Public network access | Public network access: Enabled from select virtual networks and IP addresses; Unmatched rule action: Deny; + Add › Name: allow-me; Action / Priority: Allow · 100; Type / IP address block: IPv4 · your address with /32. |
| HTTPS, TLS and custom domain | app › Settings › Configuration › General settings · Settings › Custom domains | HTTPS Only: On; Minimum Inbound TLS Version: 1.2 |

> **Must know:** A swap moves the code and normal settings. Ticked settings stay put, like a connection string to a test database.

### Lab card

Plan → Web app → Staging slot → Swap

| | |
|---|---|
| Cost | Standard tier by the hour, also when the app is stopped |
| Licence | None |
| Challenge | Make one setting stay on staging in a swap, and prove it |
| Done when | After the swap the value on production did not change |
| Proof of cleanup | The App Service plan is deleted. Deleting only the app leaves the plan and its cost |

## Lab 12: Networks and peering

See for yourself that peering is not transitive, and play with routing. Three small VMs with no public IP. Delete the resource group at the end. Lab 13 can use the same networks.

| Step | Where in the portal | What to set |
|---|---|---|
| Three networks | Virtual networks › + Create | Resource group: rg-az104-lab12; Virtual network name: vnet1; Region: West Europe; IP addresses › IPv4 address space: 10.1.0.0/16; Subnet › default: 10.1.0.0/24 |
| Peering vnet1 to vnet2 | vnet1 › Settings › Peerings › + Add | Remote › Peering link name: vnet2-to-vnet1; Remote › Virtual network: vnet2; Remote › Allow vnet2 to access vnet1: ✓; Local › Peering link name: vnet1-to-vnet2; Local › Allow vnet1 to access vnet2: ✓ |
| Connection troubleshoot | Network Watcher › Network diagnostic tools › Connection troubleshoot | Source type / VM: Virtual machine · vm1; Destination: Select a virtual machine · vm2; Protocol / Destination port: TCP · 22 |
| Effective routes | vm1 › Networking › NIC › Help › Effective routes | Look for 10.2.0.0/16 and 10.3.0.0/16 in the table. |
| Route table with None | Route tables › + Create · rt › Routes › + Add | Name: rt-lab12; Route name: block-vnet2; Destination type: IP Addresses; Destination IP addresses/CIDR ranges: 10.2.0.0/16; Next hop type: None |
| Address space and sync | vnet2 › Settings › Address space | Add 10.20.0.0/16 and click Save. In the peerings of both networks, if there is a message that sync is needed, select the peering and click Sync. |

> **Must know:** A route table is associated with a subnet, not a network. A user route beats a system route with the same range.

### Lab card

vnet1 ↔ vnet2 ↔ vnet3, no direct path → Route table → Appliance

| | |
|---|---|
| Cost | Three small VMs by the hour, and a few cents for peering traffic |
| Licence | None |
| Challenge | Let vnet1 reach vnet3 without a peering between them |
| Done when | Next hop shows the appliance, and the connection test succeeds |
| Proof of cleanup | No VMs, peerings or route tables are left |

## Lab 13: Network security groups and IP flow verify

Understand priorities, effective rules and the diagnostic tools. You can use vnet1 and vm1 from lab 12. If you deleted them, create a network with one VM and no public IP.

| Step | Where in the portal | What to set |
|---|---|---|
| Two NSGs | Network security groups › + Create | Resource group: rg-az104-lab13; Name: nsg-subnet; Region: West Europe |
| Open 80 only on the subnet | nsg-subnet › Inbound security rules › + Add | Source: Any; Destination: Any; Service: HTTP; Action: Allow; Priority: 300; Name: allow-http |
| IP flow verify | Network Watcher › Network diagnostic tools › IP flow verify | Virtual machine / NIC: vm1; Protocol / Direction: TCP · Inbound; Local IP address / port: vm1's private IP · 80; Remote IP address / port: 203.0.113.10 · 60000 |
| Priority: low number first | nsg-nic › Inbound security rules › + Add | allow-http: HTTP · Allow · 200; deny-all: Destination port * · Protocol Any · Deny · 100 |
| Application security group | Application security groups › + Create | Name: asg-web; Region: West Europe |
| Effective security rules | vm1 NIC › Help › Effective security rules | Switch between the two NSGs in the list. |

> **Must know:** An ASG is a name for a group of servers. The rule does not depend on addresses, and a new server gets it when added to the group.

### Lab card

Internet → NSG of the subnet → NSG of the interface → VM

| | |
|---|---|
| Cost | One small VM by the hour |
| Licence | None |
| Challenge | Allow HTTPS from your address only, with an application security group as the destination |
| Done when | IP flow verify names your rule for your address and the default deny rule for another one |
| Proof of cleanup | The NSG is not used by any subnet or interface, and the group is deleted |

## Lab 14: Private access: Bastion, endpoints and DNS

Connect to VMs with no public IP and reach a service on a private address. Bastion costs money by the hour, even when idle. Delete it right at the end. You need a network with a VM without a public IP, and a storage account.

| Step | Where in the portal | What to set |
|---|---|---|
| Subnet for Bastion | vnet › Settings › Subnets › + Subnet | Subnet purpose: Azure Bastion; Size: /26 |
| Deploy Bastion | Bastions › + Create | Name: bas-lab14; Region: The network's region; Tier: Basic; Virtual network: vnet1; Public IP address: Create new |
| Connect through Bastion | vm1 › Connect › Connect via Bastion | Authentication Type: VM Password; Username / Password: The VM's |
| Private endpoint for blob | Storage account › Security + networking › Networking › Private endpoints › + Private endpoint | Name: pe-blob; Region: The network's region; Target sub-resource: blob; Virtual network / Subnet: vnet1 · default; Integrate with private DNS zone: Yes |
| Service endpoint to compare | vnet1 › Settings › Subnets › + Subnet | Name / range: subnet2 · 10.1.1.0/24; Service endpoints › Services: Microsoft.Storage |
| Private DNS zone with auto-registration | Private DNS zones › + Create · zone › Virtual network links › + Add | Name: lab.internal; Link name: link-vnet1; Virtual network: vnet1; Enable auto registration: ✓ |
| Public DNS zone | DNS zones › + Create | Name: az104lab-example.com |

> **Must know:** A service endpoint keeps the service's public address, and identifies the subnet as the source. A private endpoint gives a private IP in the network, and works from on-premises too.

### Lab card

VM → Private DNS zone → Private endpoint → Storage account

| | |
|---|---|
| Cost | Azure Bastion by the hour, also when idle, and a small price for the endpoint |
| Licence | None |
| Challenge | Close public access to the storage account and still read a blob from the VM |
| Done when | nslookup on the VM gives a private address, and the same name fails from home |
| Proof of cleanup | No Bastion, private endpoint or public address is left. Check Bastion first, because it costs the most |

## Lab 15: Load balancer

Build a load balancer, and see what happens when a health probe fails. Two VMs and a Standard load balancer, so there is a cost. Delete the resource group at the end.

| Step | Where in the portal | What to set |
|---|---|---|
| Two VMs with a web server | Virtual machines › + Create | Resource group: rg-az104-lab15; Names: vm-web1 · vm-web2; Availability: Zone 1 · Zone 2; Public IP: None; Virtual network: vnet-lab15 |
| Create the load balancer | Load balancers › + Create › Basics | Name: lb-lab15; SKU: Standard; Type: Public; Tier: Regional; Frontend IP configuration › Name: fe1; Frontend › Public IP address: Create new: pip-lb; Backend pools › Name: pool1; Backend pools › + Add: vm-web1 · vm-web2. |
| Balancing rule and health probe | Inbound rules › + Add a load balancing rule | Name: http; Frontend IP / Backend pool: fe1 · pool1; Protocol / Port / Backend port: TCP · 80 · 80; Health probe: Create new: HTTP · 80 · /; Session persistence: None |
| Open port 80 and test | NSG of the VMs › Inbound security rules › + Add | Service / Action / Priority: HTTP · Allow · 300 |
| One VM goes down | vm-web1 › Run command · lb-lab15 › Monitoring › Metrics | On vm-web1, stop the nginx service with Run command. In Metrics choose Health Probe Status, and Apply splitting by Backend IP Address. Refresh the site a few times. |
| Block the probes | NSG › Inbound security rules › + Add | Source: Service Tag · AzureLoadBalancer; Action / Priority: Deny · 100 |
| Inbound NAT rule | lb-lab15 › Settings › Inbound NAT rules › + Add | Name: ssh-web1; Type: Azure virtual machine; Target virtual machine: vm-web1; Frontend port: 50001; Backend port / Protocol: 22 · TCP |

> **Must know:** When probes are blocked, all VMs look unhealthy, and the site goes down. Even when the servers are fine.

### Lab card

Client → Frontend address → Rule → Probe → Backend pool

| | |
|---|---|
| Cost | Two small VMs and a Standard load balancer by the hour |
| Licence | None |
| Challenge | Break the probe on purpose, read the metric, and repair it |
| Done when | The health probe status goes down to 0 and back to 100 |
| Proof of cleanup | The load balancer, both VMs and the public address are gone |

## Lab 16: Monitoring, backup and restore

Collect data, query it, alert and back up. You need one small VM, a storage account, and the action group from lab 1. A small cost for the VM, the backup and log data. Delete at the end. If you will do lab 17, keep the workspace until then.

| Step | Where in the portal | What to set |
|---|---|---|
| Log Analytics workspace | Log Analytics workspaces › + Create | Resource group: rg-az104-lab16; Name: law-lab16; Region: West Europe |
| VM insights | VM › Monitoring › Insights › Enable | Log Analytics workspace: law-lab16; Data collection rule: Create new |
| Diagnostic setting for storage | Storage account › Monitoring › Diagnostic settings › blob › + Add diagnostic setting | Diagnostic setting name: diag-blob; Categories: StorageRead · StorageWrite · StorageDelete; Destination details: Send to Log Analytics workspace · law-lab16 |
| Sample queries | law-lab16 › Logs › Queries hub | Choose a ready query from the VMs category and click Run. Read it as a sentence: which table, which filter, what it groups by and what it shows. Look for tables like Heartbeat and StorageBlobLogs in the list on the left. |
| Metric alert on CPU | VM › Monitoring › Alerts › + Create › Alert rule | Signal name: Percentage CPU; Threshold: Static; Aggregation type / Operator / Threshold value: Average · Greater than · 80; Check every / Lookback period: 1 minute · 5 minutes; Actions: ag-az104-email; Severity / Alert rule name: 2 - Warning · cpu-80 |
| Activity log alert and processing rule | Monitor › Alerts › + Create › Alert rule · Monitor › Alerts › Alert processing rules | Scope: The subscription; Signal: Delete Virtual Machine (Virtual Machines); Alert rule name: vm-deleted; Processing rule › Rule type: Suppress notifications; Processing rule › Scheduling: Recurring, every day 22:00 to 06:00 |
| Back up the VM | Recovery Services vaults › + Create · VM › Operations › Backup | Vault name: rsv-lab16; Region: The VM's region; Backup policy: DefaultPolicy |
| File recovery | VM › Backup › File Recovery | Choose a restore point and click Download Executable. Keep the password shown. Run the file on the VM. It mounts the backup as disks. Copy one file. Go back to the portal and click Unmount Disks. |
| Restore a new VM | VM › Backup › Restore VM | Restore Configuration: Create new; Restore Type: Create new virtual machine; Virtual machine name: vm-restored; Virtual network / Subnet: The VM's network; Staging Location: A storage account in the same region |

> **Must know:** Enabling installs the Azure Monitor Agent and creates a data collection rule. Without the agent there are no logs from inside the OS.

### Lab card

VM → Agent and data collection rule → Workspace → Alert → Action group

| | |
|---|---|
| Cost | A small VM, log data and backup storage |
| Licence | None |
| Challenge | Get an email when no heartbeat arrives for ten minutes |
| Done when | You stop the VM and the email comes |
| Proof of cleanup | Backup data is deleted, soft-deleted items are cleared, and the vault and workspace are gone |

## Lab 17: Reading and deploying templates, and log queries

Read templates on your own, change and deploy them, and write queries based on ready-made ones. Without writing code from scratch. You need law-lab16 from lab 16. You write no code from scratch. You read ready templates and queries, and change values.

| Step | Where in the portal | What to set |
|---|---|---|
| Three templates from the gallery | Azure Quickstart Templates › quickstarts | Open the folders storage-account-create, vnet-two-subnets and vm-simple-linux. Each folder has an azuredeploy.json file and a main.bicep file. Open both. |
| A table on paper | azuredeploy.json · main.bicep | Parameters: parameters · param; Variables: variables · var; Resources: resources · resource; Dependencies: dependsOn · a name reference; Outputs: outputs · output |
| Deploy from the portal | Deploy a custom template › Quickstart template | Resource group: rg-az104-lab17; Parameters: Change two, for example name and redundancy |
| Deploy from Cloud Shell | Cloud Shell › Manage files › Upload | Upload the storage account main.bicep. Run the resource group deployment command from the commands table. Find the matching PowerShell command in the same table. |
| What-if | Cloud Shell › editor | Change the redundancy default in the file, and save. Run the same command with What-if, and read what is marked as a change. |
| Ten queries | law-lab16 › Logs › Queries hub | Choose ten queries from different categories: heartbeat, CPU, memory, disk, errors and activity log. Run each one. |
| Change one thing in each query | Logs › editor | Time range: Last 24 hours > Last 7 days; Filter: where; Group by: summarize … by; Chart: Chart tab |
| Log search alert | Logs › Save › Save as query · Logs › + New alert rule | Measurement: Table rows · Count; Threshold: Greater than · 0; Frequency of evaluation: 5 minutes; Actions: ag-az104-email |

> **Must know:** A resource group deployment is at group level. A deployment that creates resource groups is at subscription level.

### Lab card

Template → What-if → Deployment · Table → where → summarize

| | |
|---|---|
| Cost | Close to zero |
| Licence | None |
| Challenge | Predict on paper what a changed template will do, and then compare with what-if |
| Done when | Your list and the what-if list are the same |
| Proof of cleanup | The resource group is deleted |

## Lab 18: Advanced storage: copy, replication and identity-based access

Practice AzCopy, object replication between accounts, and identity-based access settings for a file share. Two small storage accounts in different regions. Very small cost. AzCopy is already installed in Cloud Shell.

| Step | Where in the portal | What to set |
|---|---|---|
| Two accounts | Storage accounts › + Create | Storage account name: stsrcxyz · stdstxyz; Region: West Europe · North Europe; Redundancy: LRS; Containers: src · dst |
| SAS for the container | stsrcxyz › src › Settings › Shared access tokens | Signing method: Account key; Permissions: Read · Write · Delete · List; Start / Expiry: Now / in two hours; Allowed protocols: HTTPS only |
| Copy with AzCopy | Cloud Shell › Bash | Create a folder with three text files. Run the AzCopy copy command (azcopy copy) from the folder to the SAS URL, with the subfolders option (recursive). In the portal, open src. |
| Sync with delete | Cloud Shell | Delete one file from the folder, and change another. Run the sync command (azcopy sync) with the delete at destination option (delete-destination). |
| Object replication | stsrcxyz › Data management › Object replication › Create replication rules | Versioning (both accounts): Enable versioning for blobs; Change feed (source): Enable blob change feed; Destination storage account: stdstxyz; Source / Destination container: src > dst; Copy over: Only new objects |
| Test the replication | src › Upload · dst › Upload | Upload a new file to src. Wait a few minutes and open dst. Try to upload a file directly to dst. |
| Identity-based access to a file share | stsrcxyz › Data storage › File shares › Identity-based access | Sources: AD DS · Microsoft Entra Domain Services · Microsoft Entra Kerberos; Default share-level permissions: Enable permissions for all authenticated users and groups; share › Access control (IAM): Storage File Data SMB Share Reader |

> **Must know:** The share-level role decides whether you get into the share. NTFS permissions decide what is allowed in each folder and file. You need both.

### Lab card

Source account → Replication policy → Target account

| | |
|---|---|
| Cost | Two small accounts, and traffic between regions |
| Licence | None |
| Challenge | Try to write to the target container, and explain the error |
| Done when | The write is refused while the policy exists |
| Proof of cleanup | The replication policy is deleted, and then both accounts |

## Lab 19: Web app: backup, restore and network integration

Back up and restore an app, and connect it to a virtual network so it can reach private servers. You need the app from lab 11 on Standard tier, and one small VM. Delete at the end.

| Step | Where in the portal | What to set |
|---|---|---|
| Automatic backup | app › Settings › Backups | Check that there are automatic backups in the list. |
| Custom backup | Backups › Configure custom backups | Storage account / Container: stlab19xyz · webbackup; Scheduled backup: On |
| Restore to a slot | Backups › backup › Restore | Restore destination: Existing app · staging; Restore site configuration: ✓ |
| An empty subnet | vnet › Settings › Subnets › + Subnet | Name: snet-app; Range: /26 |
| VNet integration | app › Settings › Networking › Outbound traffic configuration › Virtual network integration | Virtual network: vnet; Subnet: snet-app |
| Test outbound to a private address | app › Development Tools › Advanced Tools › Go | Create a VM in another subnet of the same network, with no public IP, with nginx as in lab 15. In Kudu, open the console and run the connection test tool to the VM's private address on port 80. |
| Private inbound: read | app › Settings › Networking › Inbound traffic configuration | Find Private endpoints and read what it gives. |

> **Must know:** VNet integration is outbound from the app only. To reach the app on a private address, you need a private endpoint.

### Lab card

Web app → VNet integration → Subnet → VM with a private address

| | |
|---|---|
| Cost | Standard tier and one small VM by the hour |
| Licence | None |
| Challenge | Restore a backup to a slot and not over the live app |
| Done when | The slot shows the old version, and production did not change |
| Proof of cleanup | The plan, the VM, the backup container and the network are deleted |

## Lab 20: Backup vault and disaster recovery

Get to know the newer Backup vault, and run a test failover all the way through. There is a cost for replication, disks and a test VM. After the test, disable replication and delete everything. You need a small VM and a storage account.

| Step | Where in the portal | What to set |
|---|---|---|
| Backup vault | Backup vaults › + Create | Resource group: rg-az104-lab20; Backup vault name: bv-lab20; Region: The storage account's region; Backup storage redundancy: Locally-redundant |
| Blob backup | bv-lab20 › + Backup | Datasource type: Azure Blobs (Azure Storage); Backup policy: Create new: Operational, 30 days; Datasources: Your storage account |
| Point-in-time restore | bv-lab20 › Backup instances › instance › Restore | Delete a file from a container and note the time. In Restore, choose a time before the delete, and Restore all blobs or one container. Click Restore. |
| Managed disk backup | bv-lab20 › + Backup | Datasource type: Azure Disks; Snapshot resource group: rg-az104-lab20-snaps; Disks: The VM's disk |
| Enable disaster recovery | VM › Backup + disaster recovery › Disaster recovery | Target region: North Europe; Advanced settings: Keep the defaults |
| Test failover | VM › Disaster recovery › Test failover | Recovery point: Latest processed; Azure virtual network: A test network in the target region |
| Cleanup and real failover order | VM › Disaster recovery › Cleanup test failover | Testing is complete: ✓ |

> **Must know:** A Backup vault backs up blobs, managed disks and more. A Recovery Services vault backs up VMs and is used by Site Recovery.

### Lab card

Source region → Replication → Test failover → Clean up

| | |
|---|---|
| Cost | Replication for each VM, disks in two regions, and a test VM |
| Licence | None. Site Recovery is free for the first 31 days of each protected machine |
| Challenge | Write a recovery plan that starts the database before the web server |
| Done when | The job of the test failover shows the groups in the right order |
| Proof of cleanup | Replication is disabled, the test failover is cleaned up, and no disks are left in the second region |

## Check yourself

1. Where do you create a monthly budget with alert conditions for a subscription?
   - [x] Cost Management > Budgets, with the scope set to the subscription
   - [ ] Azure Advisor > Cost, then apply every recommendation that lowers the monthly estimate
   - [ ] Azure Advisor > Cost
   - [ ] Monitor > Alerts > Action groups only
2. In the lab that tests NSGs, which Network Watcher tool shows the rule that allows or denies one packet?
   - [ ] Next hop
   - [x] IP flow verify
   - [ ] Topology
   - [ ] Connection monitor
3. Why do the labs start with a budget?
   - [x] So every later lab runs under a spending alert
   - [ ] Because resources cannot be created without a budget
   - [ ] Because budgets stop resources automatically
   - [ ] Because a budget is required for Owner rights
4. You start a new lab subscription. What should you set up first to avoid a surprise bill?
   - [ ] A resource lock
   - [ ] A private endpoint
   - [ ] A NAT gateway
   - [x] A budget with an alert
5. What is the quickest way to remove every resource a lab created?
   - [x] Delete the lab's resource group
   - [ ] Stop each VM
   - [ ] Remove every tag from the resources so that billing no longer counts them
   - [ ] Disable the subscription
6. Deleting a lab resource group fails. A CanNotDelete lock is on one resource. What do you do?
   - [ ] Wait 24 hours
   - [x] Remove the lock, then delete the group
   - [ ] Move the locked resource into another resource group and delete that one
   - [ ] Add a ReadOnly lock
7. A Recovery Services vault will not delete. What usually blocks it?
   - [ ] Its tags
   - [ ] Its region
   - [x] Backup items still in it; stop backup and delete the data first
   - [ ] Its name, because a vault name can't be released while the subscription exists
8. You must RDP to a lab VM that has no public IP, from the portal only. What do you deploy?
   - [ ] A NAT gateway
   - [ ] A public load balancer
   - [ ] A VPN gateway
   - [x] Azure Bastion
9. A lab VM cannot be reached on port 80. Which tool shows which NSG rule blocks it?
   - [x] IP flow verify
   - [ ] Cost analysis
   - [ ] Activity log
   - [ ] Azure Advisor
10. After you add a private endpoint, how do you confirm it works from a VM in the VNet?
   - [ ] Ping the storage account
   - [x] Look up the account's name and check it returns a private IP
   - [ ] Check the account's tags and confirm that the private endpoint is listed there
   - [ ] Open the activity log
11. How do you test autoscale on a lab scale set?
   - [ ] Delete an instance
   - [ ] Change the VM size
   - [x] Put CPU load on the instances and watch the instance count
   - [ ] Restart the whole scale set and watch whether the instances come back one by one
12. You deploy the same template twice in incremental mode with no changes. What happens the second time?
   - [ ] Every resource is recreated
   - [ ] The deployment fails
   - [ ] Resources not in the template are deleted
   - [x] Nothing changes; the deployment is idempotent
