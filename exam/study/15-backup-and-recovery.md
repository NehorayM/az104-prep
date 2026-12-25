---
title: Azure Backup & Site Recovery
emoji: 🗄️
summary: The two vault types, backup policies, backup and restore of VMs and files, soft delete and cross-region restore, reports and alerts, and disaster recovery with Site Recovery.
sections: Backup, Site Recovery
---

## Two kinds of vault

Azure Backup stores recovery points in a **vault**. There are two vault types, and each protects different workloads.

| Workload | Recovery Services vault | Backup vault |
|---|---|---|
| Azure VMs | Yes | — |
| SQL Server and SAP HANA in Azure VMs | Yes | — |
| Azure Files | Yes | — |
| On-premises files and folders (MARS agent) | Yes | — |
| Azure Site Recovery | Yes | — |
| Azure Blobs | — | Yes |
| Azure managed disks (disk backup) | — | Yes |
| Azure Database for PostgreSQL | — | Yes |
| AKS | — | Yes |

To back up an Azure VM, the Recovery Services vault must be in the **same region** as the VM. Set the vault's storage redundancy (LRS, ZRS or GRS) **before** the first item is protected; afterwards it cannot change without a new vault or removing all backup data. A vault cannot be deleted while it still holds protected items or backup data, including soft-deleted data.

> **Must know:** VMs, Azure Files, SQL in VMs, MARS and Site Recovery → Recovery Services vault; blobs, disks, PostgreSQL, AKS → Backup vault.

> **Exam trap:** a vault in another region cannot back up the VM; restore in another region is done with Cross Region Restore.

## Backup policies

A **backup policy** sets the schedule and the retention. One VM policy can hold daily, weekly, monthly and yearly retention ranges together, and each protected item uses one policy.

| Policy | Schedule | Notes |
|---|---|---|
| Standard (VMs) | Once a day | Instant restore snapshots kept for a short period |
| Enhanced (VMs) | Every 4, 6, 8, 12 or 24 hours | Use it for Trusted Launch VMs (newer CLI, PowerShell and API versions also allow Standard); a VM on Enhanced cannot go back to Standard |

For VM backup policies, changing the retention applies to existing recovery points too, so shortening it deletes older points (other workloads, such as blob backup, can differ).

> **Must know:** backups more often than daily need the Enhanced policy.

> **Exam trap:** four separate policies cannot be assigned to one VM; put all retention ranges in one policy.

## Backup and restore operations

| Need | Restore option |
|---|---|
| A few files from a VM backup | File Recovery: mount the recovery point as a drive and copy the files |
| Test a backup without touching the VM | Create a new VM from the recovery point |
| Disks only, to attach or customize | Restore disks |
| Undo a bad change, keep the same VM, IP and settings | Replace existing |
| Restore in the paired region at any time | Cross Region Restore (GRS vault with the option on) |

| Protection feature | What it does |
|---|---|
| Soft delete | Keeps deleted backup data for 14 days by default (enhanced soft delete can keep it longer) |
| Immutable vault | Prevents operations that would delete recovery points early |
| Multi-user authorization | Requires a second approval for critical operations |
| Cross Region Restore | Restores from the secondary region on demand; needs GRS |

For on-premises Windows servers, the **MARS agent** backs up files, folders and system state straight to a Recovery Services vault, with no backup server.

> **Must know:** Cross Region Restore needs a geo-redundant vault and works at any time, not only when Microsoft declares a disaster.

> **Exam trap:** a backup deleted 20 days ago with default settings is gone; soft delete keeps it for 14 days.

## Reports, alerts and monitoring at scale

| Need | Tool |
|---|---|
| Backup reports across vaults and subscriptions | Diagnostic settings on the vaults to a Log Analytics workspace, then Backup reports |
| Built-in alerts for failed jobs and security events | Azure Monitor alerts for Azure Backup |
| Notify the team for those alerts | An alert processing rule that adds an action group |
| One view of jobs, protected items and alerts across vaults | Azure Business Continuity Center (formerly Backup center) |

Built-in backup alerts are raised without notifications; routing them to people is done with an alert processing rule and an action group.

> **Must know:** backup reports need vault diagnostic settings sending data to a Log Analytics workspace.

> **Exam trap:** a workbook connected directly to vaults does not produce backup reports; the diagnostic data must reach a workspace first.

## Azure Site Recovery

Site Recovery replicates VMs **continuously** to another region, so a disaster costs minutes of data instead of a day. For Azure-to-Azure replication, create the Recovery Services vault in the **target** region (any region other than the source).

| Setting | Meaning |
|---|---|
| Replication policy | How long recovery points are kept and how often app-consistent snapshots are taken |
| Cache storage account | Staging storage in the source region |
| Target resources | Target resource group, VNet, availability options in the DR region |
| Recovery plan | Groups of VMs that fail over in order, with scripts or manual steps between groups |

| Failover type | Use |
|---|---|
| Test failover | A drill in an isolated network; replication and production continue; clean up afterwards |
| Planned failover | Controlled move with no data loss, in scenarios that offer it (for example Hyper-V to Azure); Azure-to-Azure uses Failover |
| Failover (unplanned) | The source region is down; choose a recovery point |

After a failover you **commit** it, then **re-protect** so the VM replicates back, and later **fail back**.

Enable replication → Test failover and clean up → Failover → Commit → Re-protect → Fail back

? Database first, then app servers, then web servers → recovery plan with ordered groups
? Quarterly DR test without impact → test failover to an isolated network
? Data loss of minutes only → Site Recovery, not daily backup

> **Must know:** ASR vault in the target region; order after a disaster is failover, commit, re-protect, fail back.

> **Exam trap:** a VM backup vault must be in the VM's region, but the Site Recovery vault must not be in the source region.

## Check yourself

1. You need to back up blobs and managed disks. Which vault?
   - [ ] Recovery Services vault
   - [x] Backup vault
   - [ ] Key Vault
   - [ ] A second storage account
2. VMs in West Europe replicate to North Europe with Site Recovery. Where do you create the vault?
   - [x] In a region other than the source, usually North Europe
   - [ ] In West Europe, like a backup vault
   - [ ] In any region, as long as it belongs to the same subscription
   - [ ] No vault is needed
3. A VM must be backed up every 4 hours. What do you need?
   - [x] An Enhanced backup policy
   - [ ] A Standard backup policy
   - [ ] The MARS agent
   - [ ] A Backup vault
4. You want to back up Azure managed disks with snapshot-based backups. Which vault?
   - [ ] Recovery Services vault
   - [ ] Azure Key Vault
   - [x] Backup vault
   - [ ] Any storage account
5. A VM in West Europe must be backed up. Where must its Recovery Services vault be?
   - [ ] In any region
   - [ ] In the paired region
   - [ ] In the same subscription only
   - [x] In the same region as the VM
6. With soft delete on, how long is deleted backup data kept by default?
   - [x] 14 days
   - [ ] 7 days
   - [ ] 30 days
   - [ ] 90 days
7. A user needs a few files back from yesterday's VM backup. What do you use?
   - [ ] Restore the whole VM
   - [x] File Recovery from the recovery point
   - [ ] Replace the existing disks
   - [ ] Site Recovery failover
8. What must be true to restore a VM in the paired region with Cross Region Restore?
   - [ ] The vault uses LRS
   - [ ] The VM has a public IP
   - [x] The vault uses GRS and Cross Region Restore is on
   - [ ] The VM belongs to a scale set that spans all availability zones
9. When can you change a Recovery Services vault's storage redundancy?
   - [ ] At any time
   - [ ] Only after the first successful backup of a protected item has completed
   - [ ] Only on weekends
   - [x] Only before the first item is backed up
10. You must prove that disaster recovery works without touching production. What do you run?
   - [x] A test failover to an isolated network
   - [ ] A planned failover
   - [ ] An unplanned failover
   - [ ] A commit
11. You need VM backups every four hours. What do you use?
   - [ ] A standard policy
   - [x] An enhanced policy
   - [ ] Two vaults
   - [ ] A lifecycle rule
12. Backup reports show no data. What do they need?
   - [ ] A second Recovery Services vault in the paired region that receives a copy of the report data
   - [ ] A resource lock
   - [x] Diagnostic settings that send vault data to a Log Analytics workspace
   - [ ] Cross Region Restore
