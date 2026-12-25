---
title: Virtual machines, availability & scale sets
emoji: 🖥️
summary: Create, size, stop, encrypt and move VMs, manage their disks, and keep them available with availability sets, zones and Virtual Machine Scale Sets.
sections: VMs, Availability & VMSS
---

## Creating a virtual machine

The create blade walks through **Basics** (subscription, resource group, name, region, availability option, security type, image, size, administrator account, inbound ports), **Disks**, **Networking** (virtual network, subnet, public IP, NIC NSG), **Management**, **Monitoring** and **Advanced** (extensions, custom data).

| Requirement | Choice when creating |
|---|---|
| Interruptible batch job, lowest price | Azure Spot VM (can be evicted) |
| You own Windows Server licenses with Software Assurance | Azure Hybrid Benefit |
| Same custom image for many teams, versions, regions | Azure Compute Gallery |
| Secure boot and vTPM | Security type: Trusted launch |
| Install software after deployment on many VMs | Custom Script Extension |
| Survive a zone outage | Availability zone (deploy several VMs across zones) |

> **Must know:** Spot VMs are cheap because Azure can evict them; never use them for workloads that must not stop.

> **Exam trap:** opening RDP or SSH to the internet in the create blade is never the secure answer; use Azure Bastion.

## Sizes and resizing

| Series | Optimized for |
|---|---|
| B | Burstable: mostly idle workloads that sometimes spike (credits) |
| D | General purpose, balanced CPU and memory |
| E, M | Memory: databases, in-memory analytics |
| F | Compute: high CPU-to-memory ratio |
| L | Storage: high local disk throughput |
| N | GPU |

Resizing a running VM **restarts** it. If the size you want is not in the list, the current hardware cluster does not offer it: deallocate the VM and look again. For a VM in an **availability set**, you must deallocate **all** VMs in the set before resizing to a size from another cluster.

> **Must know:** resize = restart. Missing size = deallocate first (every VM in the availability set).

> **Exam trap:** moving the VM to another resource group does not change which sizes are available.

## Power states and billing

| State | How you get there | Compute billed? |
|---|---|---|
| Running | Start | Yes |
| Stopped (allocated) | Shut down from inside the OS, or a stop that keeps the VM provisioned | Yes |
| Stopped (deallocated) | Stop from the portal, or deallocate | No (disks still billed) |

The tools differ. In the Azure CLI, az vm stop only powers off (still billed) and az vm deallocate releases the compute. In PowerShell, Stop-AzVM deallocates by default, and its StayProvisioned switch keeps the VM allocated. In a custom role, the action that stops billing is virtualMachines/deallocate/action, not powerOff.

> **Must know:** only a deallocated VM stops compute charges; the temporary disk is wiped and a dynamic public IP is released.

> **Exam trap:** "the admin shut the VM down from inside Windows" means it is still allocated and billed.

## Disks

A VM has an **OS disk**, optional **data disks**, and usually a **temporary disk** on the host. The temporary disk is for page files and scratch data only: its contents can be lost on deallocation, host moves and maintenance.

| Disk type | Performance | Use |
|---|---|---|
| Standard HDD | Lowest | Backups, infrequent access |
| Standard SSD | Consistent, moderate | Web servers, light production |
| Premium SSD | High, tied to size tier | Production and databases |
| Premium SSD v2 | Capacity, IOPS and throughput set separately | Databases needing tuning; data disks only |
| Ultra Disk | Highest, sub-millisecond, adjustable | Top-tier databases; data disks only |

| Task | How |
|---|---|
| Change disk type (for example HDD to Premium SSD) | Deallocate the VM (or detach the disk), then change it |
| Make a disk bigger | Increase the size in Azure, then extend the volume in the OS |
| Make a disk smaller | Not possible; create a smaller disk and copy |
| Quick point-in-time copy | Snapshot |
| One disk on two clustered VMs | Shared disk (Standard SSD, Premium SSD, Premium SSD v2 or Ultra) |
| Host caching | OS disk ReadWrite; read-heavy data ReadOnly; database log disks None |

> **Must know:** managed disks can grow but never shrink.

> **Exam trap:** files saved on the temporary disk are not safe; they disappear after maintenance or deallocation.

## Disk encryption

| Option | Encrypts | Keys |
|---|---|---|
| Server-side encryption (always on) | Managed disk data at rest | Platform-managed, or customer-managed through a disk encryption set |
| Encryption at host | Also the temporary disk and the OS/data disk caches, on the host | Platform- or customer-managed |
| Azure Disk Encryption (retiring) | Inside the guest with BitLocker or DM-Crypt | Key Vault in the same region and subscription |

To use encryption at host: register the EncryptionAtHost feature on the subscription, deallocate the VM, and enable the setting. For keys your company controls, create a **disk encryption set** that points to a key in Azure Key Vault. Microsoft recommends encryption at host for new VMs instead of Azure Disk Encryption.

> **Must know:** encryption at host covers temp disks and caches; it needs the subscription feature registered and the VM deallocated.

> **Exam trap:** storage account infrastructure encryption has nothing to do with managed disks.

## Moving virtual machines

| Move | Tool | Notes |
|---|---|---|
| Another resource group | Move resources | Move the dependent resources too (disks, NIC, public IP); the resource ID changes; region does not |
| Another subscription (same tenant) | Move resources | Target must have the resource providers registered; write access on both sides |
| Another region | Azure Resource Mover (or Site Recovery) | A move between groups never changes the region |

During a move both resource groups are locked for writes and deletes, but the VM keeps running.

> **Must know:** changing region needs Azure Resource Mover or Site Recovery.

> **Exam trap:** "The subscription is not registered to use namespace Microsoft.Compute" means register the resource provider in the target subscription.

## Availability: sets, zones and scale sets

| | Availability set | Availability zones |
|---|---|---|
| Protects against | Rack (fault domain) and maintenance (update domain) failures in one datacenter | Loss of a whole datacenter (zone) |
| Fault domains | Up to 3 | One per zone |
| Update domains | Up to 20 (default 5) | — |
| SLA for 2+ VMs | 99.95% | 99.99% |
| Add an existing VM | No: re-create it in the set | No: re-create it in a zone |

A single VM with Premium SSD or better has a 99.9% SLA.

A **Virtual Machine Scale Set** runs identical (or, in Flexible mode, mixed) VMs and scales them automatically.

| Setting | Options |
|---|---|
| Orchestration mode | Flexible (recommended; mixed sizes, zones, standard VM features) or Uniform |
| Autoscale | Minimum, maximum and default instance counts; rules by metric, threshold, change count and cool down; schedules |
| Scale-in policy | Default (balance across zones and fault domains), NewestVM, OldestVM |
| Instance protection | Protect from scale-in, or from scale set actions |
| Upgrade policy | Automatic, Rolling (batches), Manual |

? 99.99% and survive a zone outage → two or more VMs across zones
? Never fewer than two instances at night → raise the autoscale minimum
? Remove the newest VM first when scaling in → NewestVM scale-in policy
? Update the image in batches → Rolling upgrade policy

> **Must know:** availability sets protect within a datacenter (99.95%); zones protect across datacenters (99.99%).

> **Exam trap:** you cannot add an existing VM to an availability set or zone; you re-create it from its disk.

## Check yourself

1. The size you need for a running VM is not in the list. What do you do first?
   - [x] Deallocate the VM and check the list again
   - [ ] Re-create the VM in another resource group
   - [ ] Open a support ticket
   - [ ] Change the disk type
2. A web tier needs a 99.99% SLA and must survive a datacenter failure. What do you deploy?
   - [ ] Two VMs in one availability set
   - [x] Two or more VMs in different availability zones
   - [ ] One VM with Premium SSD
   - [ ] One VM with Premium SSD, daily backup and an alert on availability
3. Which change needs the VM deallocated?
   - [ ] Increasing a data disk's size in every case
   - [x] Enabling encryption at host
   - [ ] Taking a snapshot
   - [ ] Adding a tag
4. A VM is stopped from inside the guest OS. Are you still charged for compute?
   - [x] Yes, until it is stopped (deallocated)
   - [ ] No, the VM is off
   - [ ] Only for the first hour
   - [ ] Only if a public IP address or a data disk is still attached to it
5. The size you want is not offered for a running VM. What usually makes it appear?
   - [ ] Add a data disk
   - [x] Deallocate the VM, then resize
   - [ ] Move it to a new subscription
   - [ ] Change the operating system disk type to Premium SSD first
6. Up to how many fault domains can an availability set have?
   - [ ] 2
   - [ ] 20
   - [x] 3
   - [ ] 5
7. Which design gives the highest VM SLA?
   - [ ] One VM with Premium SSD
   - [ ] Two virtual machines placed together in one availability set
   - [ ] One VM in a scale set
   - [x] Two or more VMs across availability zones
8. Can you add an existing VM to an availability set?
   - [x] No, only when the VM is created
   - [ ] Yes, from the VM's Availability blade
   - [ ] Yes, after a resize
   - [ ] Yes, after a restart
9. Which disk loses its data when a VM is deallocated or redeployed?
   - [ ] The OS disk
   - [x] The temporary disk
   - [ ] A Premium SSD data disk
   - [ ] A Standard HDD data disk
10. Which disk type cannot be used as an OS disk?
   - [ ] Premium SSD
   - [ ] Standard SSD
   - [x] Ultra Disk
   - [ ] Standard HDD
11. You must move a VM to another region with little downtime. Which service?
   - [ ] Azure Backup with a cross-subscription restore of the machine
   - [ ] Resource group move
   - [ ] Storage Explorer
   - [x] Azure Site Recovery or Azure Resource Mover
12. A scale set must add instances when average CPU passes 70%. What do you configure?
   - [x] An autoscale rule on the scale set
   - [ ] A larger VM size
   - [ ] An availability set
   - [ ] An alert with an email
