---
title: Blob Storage & Azure Files
emoji: 🪣
summary: Containers and access tiers, lifecycle rules, blob data protection, Azure file shares, their snapshots and soft delete, and identity-based access to shares.
sections: Blob Storage, Azure Files
---

## Containers and blob types

Blobs live in **containers**. Container names are 3 to 63 characters: lowercase letters, numbers and hyphens. Each container has a public access level, which matters only if anonymous access is allowed on the account.

| Public access level | Anonymous users can |
|---|---|
| Private | Nothing (default) |
| Blob | Read a blob if they know its URL |
| Container | Read blobs and list the container |

| Blob type | Built for |
|---|---|
| Block blob | Files uploaded or replaced as a whole: documents, images, backups |
| Append blob | Adding to the end: logs |
| Page blob | Random read/write in 512-byte pages: VM disks |

> **Must know:** if public access cannot be set on a container, anonymous blob access is disabled at the account level.

> **Exam trap:** "Archive" is an access tier, not a blob type.

## Access tiers

| Tier | Online? | Minimum storage period | Storage cost | Access cost | Typical data |
|---|---|---|---|---|---|
| Hot | Yes | None | Highest | Lowest | Data in active use |
| Cool | Yes | 30 days | Lower | Higher | Rarely read, needed immediately |
| Cold | Yes | 90 days | Lower still | Higher still | Read about once a quarter, needed immediately |
| Archive | No (offline) | 180 days | Lowest | Highest, plus rehydration | Kept for years, can wait hours |

Deleting or moving a blob before its minimum period incurs an **early deletion** charge for the remaining days. The account's default tier is Hot, Cool or Cold; Archive is set per blob (at upload, with Set Blob Tier, or by a lifecycle rule) and is not supported with zone-redundant accounts.

Archived data cannot be read until it is **rehydrated** to an online tier. You can change the blob's tier (the original leaves Archive) or **copy** it to a new blob in an online tier (the archived copy stays). Rehydration priority is **Standard** (up to about 15 hours) or **High** (under an hour for most blobs smaller than 10 GB).

? Read once a quarter, must be instant, cheapest → Cold
? Kept seven years, almost never read → Archive
? Archived report needed within an hour → rehydrate with High priority
? Need an online copy but keep the archived one → copy to a new blob in Hot

**Smart tier** is an account default for zone-redundant accounts: Azure moves block blobs between Hot, Cool and Cold by how they are used, with no lifecycle rule. It never uses Archive.

> **Must know:** minimum periods: Cool 30, Cold 90, Archive 180 days.

> **Exam trap:** an archived blob cannot be read with a SAS or any other way until it is rehydrated.

## Lifecycle management

A lifecycle management policy is a set of rules that the platform runs about once a day. Each rule has **filters** (blob type, name prefix, blob index tags) and **actions** with conditions.

| Action | Applies to | Condition |
|---|---|---|
| Move to Cool, Cold or Archive | Base blobs, versions, snapshots | Days since modification, creation or last access |
| Delete | Base blobs, previous versions, snapshots | Days since modification, creation, last access, or becoming a previous version |

Rules based on **last access** need **last access time tracking** enabled on the account first; otherwise the option does not appear. Lifecycle rules cannot move blobs to another account or change redundancy.

> **Must know:** "not read for N days" requires last access time tracking plus a lifecycle rule.

> **Exam trap:** a rule on days since creation moves blobs that are still read every day.

## Protecting blob data

| Feature | Protects against | Key facts |
|---|---|---|
| Blob soft delete | Deleted or overwritten blobs | Retention 1–365 days; restore with Undelete |
| Container soft delete | Deleted containers | Retention 1–365 days; restore the container with its blobs |
| Versioning | Overwrites and deletes | Every write keeps the previous version automatically |
| Snapshots | A chosen point in time | Created manually or by a tool; read-only |
| Point-in-time restore | Mistakes across many blobs | Needs versioning, change feed and blob soft delete |
| Immutability: legal hold | Changes and deletes until the hold is removed | No end date needed |
| Immutability: time-based retention | Changes and deletes for a set period | WORM for a fixed number of days |

With versioning, deleting a blob turns its current version into a previous version, so you can promote it back. With blob soft delete and no versioning, an overwrite keeps the previous state as a soft-deleted snapshot. None of these protect the account itself: use a CanNotDelete lock for that.

> **Must know:** object replication and point-in-time restore both require versioning.

> **Exam trap:** container soft delete does not restore a single overwritten blob; blob soft delete or versioning does.

## Azure file shares

Azure Files provides managed file shares over **SMB** (Windows, Linux, macOS) and **NFS** (Linux, premium shares). SMB uses **TCP port 445**, which many ISPs and networks block; when it is blocked, use a VPN, ExpressRoute, or Azure File Sync with a local server.

| Share tier | Account type | Use |
|---|---|---|
| Transaction optimized | Standard | Transaction-heavy workloads that don't need low latency |
| Hot | Standard | General-purpose shares |
| Cool | Standard | Online archive scenarios |
| Premium | Premium file shares (SSD) | Low latency, databases, high IOPS |

Pay-as-you-go shares can grow to 100 TiB. The old **large file shares** switch that was needed to pass 5 TiB is no longer a separate step for new accounts. A share's quota sets its maximum size, so an older share may still need a higher quota.

**Azure File Sync** caches a share on Windows Servers on premises. A Storage Sync Service holds sync groups; each sync group has one cloud endpoint (the share) and server endpoints (folders on registered servers). Cloud tiering keeps hot files local and the rest in Azure.

> **Must know:** SMB = port 445. A sync group has exactly one cloud endpoint.

> **Exam trap:** a premium share does not fix slow access from a branch; Azure File Sync with a local cache does.

## Snapshots, soft delete and backup for Azure Files

**Share snapshots** are incremental, read-only copies of a whole share. Windows users see them as **Previous Versions** and can restore files themselves. **Share soft delete** keeps a deleted share for its retention period (7 days by default, configurable up to 365) so you can undelete it.

| Need | Feature |
|---|---|
| Users restore earlier versions of their files | Share snapshots (Previous Versions) |
| Recover a deleted share | Share soft delete |
| Daily snapshots kept 30 days, managed | Azure Backup for Azure Files (Recovery Services vault) |
| Protect against deleting the account | CanNotDelete lock |

> **Must know:** Azure Backup for Azure Files schedules and expires share snapshots for you.

> **Exam trap:** blob versioning does not apply to Azure Files.

## Identity-based access to Azure Files

Instead of the account key, users can open SMB shares with their own identities. Three steps:

Choose an identity source → Grant a share-level role → Keep or set NTFS permissions on folders and files

| Identity source | When |
|---|---|
| On-premises AD DS | Clients joined to AD DS with line of sight to a domain controller |
| Microsoft Entra Domain Services | Clients joined to the managed domain |
| Microsoft Entra Kerberos | Hybrid or cloud-only identities on Microsoft Entra joined devices, no domain controller needed |

| Share-level role | Allows |
|---|---|
| Storage File Data SMB Share Reader | Read |
| Storage File Data SMB Share Contributor | Read, write, delete |
| Storage File Data SMB Share Elevated Contributor | Also change NTFS permissions |

The **default share-level permission** applies one of these roles to every authenticated identity on all shares of the account, which avoids per-share assignments. Both the share-level role and the NTFS permissions must allow an action.

> **Must know:** identity-based access = identity source + share-level role + NTFS permissions.

> **Exam trap:** a SAS is not used for SMB access, and guests cannot use AD DS Kerberos access to a share.

## Check yourself

1. Images not read for 180 days must move to a cheaper tier automatically. What do you configure?
   - [x] Last access time tracking and a lifecycle rule based on last access
   - [ ] A lifecycle rule based on creation date
   - [ ] Object replication of every blob to a second account whose default access tier is Cool
   - [ ] Object replication to a Cool account
2. Users must restore earlier versions of files on an Azure file share from Windows File Explorer. What do you use?
   - [ ] Blob versioning
   - [x] Share snapshots
   - [ ] Share soft delete
   - [ ] Container soft delete
3. Hybrid users on Microsoft Entra joined laptops must open a file share with their identities, with no line of sight to a domain controller. Which method?
   - [ ] On-premises AD DS authentication
   - [ ] Microsoft Entra Domain Services
   - [x] Microsoft Entra Kerberos
   - [ ] The storage account key
4. Which blob type backs virtual machine disks and supports random writes?
   - [ ] Block blob
   - [ ] Append blob
   - [x] Page blob
   - [ ] Archive blob
5. How do you read a blob that sits in the archive tier?
   - [ ] Open it directly
   - [ ] Take a snapshot of the blob and read the snapshot instead
   - [ ] Turn on soft delete
   - [x] Rehydrate it to an online tier first
6. What is the early deletion period for the archive tier?
   - [x] 180 days
   - [ ] 30 days
   - [ ] 90 days
   - [ ] 7 days
7. A lifecycle rule should move blobs to cool 30 days after they last changed. What condition does it use?
   - [ ] Blob size
   - [x] Days since last modification
   - [ ] Blob type
   - [ ] Container name
8. What is the retention range for blob soft delete?
   - [ ] 1 to 7 days
   - [ ] 7 to 30 days
   - [x] 1 to 365 days
   - [ ] Always 14 days
9. Records must not be changed or deleted for seven years. What do you use?
   - [ ] Soft delete
   - [ ] Blob versioning
   - [ ] A ReadOnly resource lock on the storage account and its resource group
   - [x] An immutability policy with time-based retention
10. A Windows PC cannot mount an Azure file share over SMB. Which port is usually blocked?
   - [x] 445
   - [ ] 443
   - [ ] 3389
   - [ ] 22
11. A branch server should keep hot files locally and the rest in Azure Files. What do you use?
   - [ ] AzCopy
   - [x] Azure File Sync with cloud tiering
   - [ ] Object replication
   - [ ] A lifecycle rule
12. Users sign in with AD DS accounts to an Azure file share. Which built-in role gives them read and write at share level?
   - [ ] Storage Blob Data Contributor
   - [ ] Storage Blob Data Contributor assigned on the storage account
   - [x] Storage File Data SMB Share Contributor
   - [ ] Reader
