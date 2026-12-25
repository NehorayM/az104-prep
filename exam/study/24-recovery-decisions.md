---
title: Backup and recovery decisions
emoji: 🚑
summary: Which service, vault, policy and restore option fits, and what must be on before the accident.
objs: 5.2.1, 5.2.2, 5.2.3, 5.2.4, 5.2.5, 5.2.6, 5.2.7
minutes: 12
---

## Backup or Site Recovery?

? Old data must come back? → Azure Backup
? The servers must run elsewhere after a disaster? → Azure Site Recovery
? One datacenter may fail? → Availability zones
? Someone deleted a blob or a file? → Soft delete, versions or snapshots

| Term | Question it answers |
|---|---|
| RPO | How much data may we lose? |
| RTO | How long may we be down? |

> **AWS bridge:** Azure Backup is like AWS Backup. Site Recovery is like AWS Elastic Disaster Recovery.

## Which vault?

| Recovery Services vault | Backup vault |
|---|---|
| Azure VMs | Managed disks |
| Azure Files | Azure Blob Storage |
| SQL Server and SAP HANA in Azure VMs | Azure Database for PostgreSQL |
| Servers with the MARS agent | Azure Kubernetes Service |
| Site Recovery | |

exercise: ex-bk-03

Rules that the exam likes:

- The vault is in the same region as the VM that it backs up.
- For Site Recovery, the vault is not in the source region.
- Storage redundancy of the vault is chosen before the first item is protected.
- Cross Region Restore needs geo-redundancy.

exercise: ex-bk-01

exercise: ex-g-52

Docs: [Backup support matrix](https://learn.microsoft.com/en-us/azure/backup/backup-support-matrix)

## Policy

| Part | What it sets |
|---|---|
| Schedule | How often, and at what time |
| Instant restore | How many days the snapshots stay near the VM |
| Retention | How many daily, weekly, monthly and yearly points are kept |

The Standard policy makes one backup a day. The Enhanced policy can make several, and it supports Trusted Launch VMs.

exercise: ex-bk-06

> **Must know:** a change of the policy affects existing recovery points too. A shorter retention can remove old points at the next cleanup.

## Choose the restore option

| Need | Option |
|---|---|
| One file from a VM | File Recovery |
| A new VM next to the old one | Create new |
| The same VM with its earlier state | Replace existing |
| Only the disks, to change the VM first | Restore disks |
| The paired region | Cross Region Restore |

exercise: ex-bk-04

> **Exam trap:** Replace existing works only when the VM still exists. If the VM was deleted, create a new one from the recovery point.

Docs: [Restore Azure VMs](https://learn.microsoft.com/en-us/azure/backup/backup-azure-arm-restore-vms)

## The life of a failover

Replicate → Test failover → Failover → Commit → Reprotect → Failback

| Step | Effect on production |
|---|---|
| Test failover | None, if you use an isolated network |
| Failover | The VMs start in the second region |
| Commit | You can no longer choose another recovery point |
| Reprotect | Replication runs in the other direction |

A recovery plan puts VMs in groups, so that the database starts before the web servers. It can also run scripts and wait for a person.

exercise: ex-bk-05

Docs: [Azure to Azure disaster recovery](https://learn.microsoft.com/en-us/azure/site-recovery/azure-to-azure-tutorial-enable-replication)

## Protect the backups

- Soft delete keeps deleted backup data for at least 14 days.
- Immutability stops anyone from deleting recovery points before their time.
- Multi-user authorization asks a second person to approve a critical operation.

## Delete a vault

Stop protection → Delete backup data → Clear soft-deleted items → Remove registrations → Delete the vault

## Reports and alerts

Azure Backup raises alerts in Azure Monitor for failed jobs and for dangerous operations. Someone hears about them only if an action group is connected. For trends across vaults, send the diagnostic data to a Log Analytics workspace and open Backup reports.

exercise: ex-g-53

## Check yourself

1. Which vault protects an Azure VM?
   - [ ] A key vault
   - [ ] A Backup vault
   - [x] A Recovery Services vault
   - [ ] A storage account with a vault tier
2. Which vault protects a single managed disk?
   - [ ] A Recovery Services vault
   - [ ] A key vault with soft delete
   - [ ] No vault, only snapshots by hand
   - [x] A Backup vault
3. You need one file from last week's VM backup. Which option is best?
   - [x] File Recovery
   - [ ] Create new
   - [ ] Cross Region Restore
   - [ ] Replace existing
4. In which region is the vault for Site Recovery of a VM in West Europe?
   - [ ] Only West Europe
   - [x] Any region except West Europe
   - [ ] The region with the lowest price only
   - [ ] The region of the user
5. When can you change the redundancy of a vault?
   - [x] Before the first item is protected
   - [ ] At any time
   - [ ] Only on the first day of a month
   - [ ] Only after a failover
6. What does a test failover do to production?
   - [ ] It deletes old recovery points
   - [ ] It stops the source VMs
   - [ ] It changes the public DNS
   - [x] Nothing, in an isolated network
7. What do you run after a failover so that you can go back later?
   - [ ] Commit twice
   - [ ] A test failover
   - [x] Reprotect
   - [ ] A new backup policy
8. What does RPO describe?
   - [ ] How many users are affected
   - [ ] How long you may be down
   - [x] How much data you may lose
   - [ ] How many vaults you need
9. A VM was deleted. Which restore option cannot be used?
   - [ ] Restore disks
   - [x] Replace existing
   - [ ] File Recovery
   - [ ] Create new
10. What does a recovery plan add?
   - [x] An order for starting the VMs
   - [ ] A second subscription
   - [ ] A cheaper storage tier
   - [ ] A longer retention for backups
11. A vault cannot be deleted. What is the usual reason?
   - [ ] It is older than 30 days
   - [x] It still has protected or soft-deleted items
   - [ ] It is in a paired region
   - [ ] It has a tag
12. Which policy allows several VM backups in a day?
   - [ ] Weekly
   - [ ] Standard
   - [ ] Basic
   - [x] Enhanced
