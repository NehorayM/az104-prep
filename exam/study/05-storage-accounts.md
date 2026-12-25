---
title: Storage accounts, redundancy & data tools
emoji: 💾
summary: Choosing and configuring storage accounts, the six redundancy options, object replication, encryption, and moving data with Storage Explorer and AzCopy.
sections: Storage accounts
---

## Storage account types and settings

A storage account is the container for blobs, files, queues and tables, and the place where most storage settings live: redundancy, network rules, encryption keys and the default access tier. Its name must be globally unique, 3 to 24 characters, lowercase letters and numbers only, because it becomes part of the endpoints such as name.blob.core.windows.net.

| Account type | Performance | Services | Use it for |
|---|---|---|---|
| Standard general-purpose v2 | Standard (HDD-based) | Blobs, files, queues, tables | Almost everything; the default |
| Premium block blobs | Premium (SSD) | Block and append blobs | Low-latency, high-transaction blob workloads |
| Premium file shares (FileStorage) | Premium (SSD) | Azure Files only | High-performance SMB/NFS shares |
| Premium page blobs | Premium (SSD) | Page blobs | Apps that read and write page blobs directly (unmanaged VM disks retired on March 31, 2026) |

Some choices are fixed at creation: the name, the performance tier and infrastructure encryption. To go from Standard to Premium you create a new account and copy the data. Redundancy, the default access tier, TLS settings and network rules can change later.

Turning on the **hierarchical namespace** gives Data Lake Storage capabilities: real directories and POSIX-style ACLs for analytics.

> **Must know:** performance (Standard or Premium) cannot be changed after the account is created.

> **Exam trap:** a premium file shares account hosts only Azure Files; it has no blob containers.

## Redundancy

Azure Storage always keeps several copies. The redundancy option decides where.

| Option | Copies | Survives | Read the secondary without failover |
|---|---|---|---|
| LRS | 3 in one datacenter | Disk and rack failures | — |
| ZRS | 3 across availability zones in one region | A zone outage | — |
| GRS | LRS in the primary + LRS in the paired region | A regional outage (after failover) | No |
| RA-GRS | As GRS | A regional outage | Yes |
| GZRS | ZRS in the primary + LRS in the paired region | A zone or regional outage | No |
| RA-GZRS | As GZRS | A zone or regional outage | Yes |

The secondary region is the primary region's fixed **paired region**; you do not choose it. Geo-replication is **asynchronous**: the **Last Sync Time** shows up to when the secondary is guaranteed current, and writes after it may be lost in a failover. With an RA- option, applications can read from the secondary endpoint (the account name with -secondary) at any time.

You can change redundancy later: between LRS and ZRS through a conversion request, and to or from geo-redundancy by changing the setting. A **customer-managed failover** makes the secondary the new primary. After an unplanned failover the account is LRS in the new region until you configure geo-redundancy again.

? Survive a zone outage at the lowest cost → ZRS
? Survive a regional outage and read during it → RA-GRS (or RA-GZRS to survive zones too)
? Need the archive tier and a copy in another region → GRS or RA-GRS
? Cheapest possible → LRS

> **Must know:** the archive tier works only with LRS, GRS and RA-GRS, not with zone-redundant options.

> **Exam trap:** GRS alone does not let you read the secondary copy; you need RA-GRS or RA-GZRS, or a failover.

## Object replication

Object replication copies block blobs **asynchronously** from a container in a source account to a container in a destination account, which can be in another region. It is one-way and rule based.

| Requirement | Detail |
|---|---|
| Account types | General-purpose v2 or premium block blob |
| Versioning | On both source and destination |
| Change feed | On the source |
| Hierarchical namespace | Not supported |
| Rules | Per container pair; optional prefix filters; copy only new objects or existing ones too |

Object replication is different from GRS: you choose the destination account, region and containers, and the destination is readable at any time.

> **Must know:** object replication needs versioning on both accounts and change feed on the source.

> **Exam trap:** lifecycle management and soft delete are not prerequisites for object replication.

## Encryption at rest

All data in Azure Storage is encrypted at rest with 256-bit AES, always; you cannot turn it off. What you choose is who manages the key.

| Option | Who controls the key | Notes |
|---|---|---|
| Microsoft-managed keys | Microsoft | Default, nothing to configure |
| Customer-managed keys | You, in Azure Key Vault or Managed HSM | The vault needs soft delete and purge protection |
| Infrastructure encryption | Microsoft, second layer | Double encryption; only at account creation |
| Encryption scopes | You or Microsoft, per scope | Different keys for different containers or blobs |

If you reference a customer-managed key **without a version**, the account picks up new key versions automatically when the key is rotated. If you pin a version, someone must update the account after each rotation. The storage account reaches the vault with a managed identity.

> **Must know:** customer-managed keys need a Key Vault with soft delete and purge protection enabled.

> **Exam trap:** infrastructure encryption cannot be enabled on an existing account.

## Connection security and defaults

| Setting | Effect |
|---|---|
| Secure transfer required | Rejects requests over plain HTTP |
| Minimum TLS version | Rejects clients using older TLS (set 1.2) |
| Allow Blob anonymous access | Off means no container can be made public |
| Allow storage account key access | Off means only Microsoft Entra ID (and user delegation SAS) |
| Default access tier | Hot, Cool or Cold for blobs uploaded without a tier (or smart tier, on zone-redundant accounts) |

> **Must know:** the default access tier applies to new blobs uploaded without an explicit tier; Archive can never be the default.

> **Exam trap:** if a container's public access option is greyed out, anonymous access is disabled at the account level.

## Moving data: Storage Explorer and AzCopy

**Azure Storage Explorer** is a free desktop app for Windows, macOS and Linux to browse and manage blobs, files, queues and tables across subscriptions. **AzCopy** is a command-line tool for scripted and large copies, including fast server-to-server copies between accounts.

| | Storage Explorer | AzCopy |
|---|---|---|
| Interface | Graphical | Command line |
| Best for | Browsing, small tasks, managing access | Large or scheduled transfers, scripts |
| Authorization | Entra ID, account key, SAS | Entra ID (azcopy login) or SAS |
| Keeps two locations identical | Manual | The sync command (with delete-destination to remove extras) |
| Resume after failure | Retries | jobs resume |

With Entra ID authorization, AzCopy needs a data role such as Storage Blob Data Contributor to write; Owner is not enough. For very large datasets over a slow link, Azure Data Box ships the data on a device.

> **Must know:** AzCopy sync copies only what changed and, with the delete-destination option, removes files deleted at the source.

> **Exam trap:** downloading to your computer and uploading again is never the fastest way between accounts; AzCopy copies server to server.

## Check yourself

1. Data must survive a zone outage and a regional outage, and be readable from the secondary during an outage. Which option?
   - [ ] ZRS
   - [ ] GRS
   - [ ] RA-GRS
   - [x] RA-GZRS
2. You must use the archive tier in an account that also keeps a copy in another region. Which redundancy fits?
   - [ ] GZRS
   - [x] GRS
   - [ ] ZRS
   - [ ] RA-GZRS
3. What must be enabled before configuring object replication between two accounts?
   - [x] Versioning on both accounts and change feed on the source
   - [ ] Soft delete on both accounts
   - [ ] Hierarchical namespace enabled on both the source and destination accounts
   - [ ] A private endpoint on the destination
4. Data must survive a zone outage and a region outage, and the secondary copy must be readable. Which redundancy?
   - [x] RA-GZRS
   - [ ] ZRS
   - [ ] GRS
   - [ ] LRS
5. How does LRS store your data?
   - [ ] Three copies across zones
   - [x] Three copies in one datacenter
   - [ ] Six copies spread across a primary region and its paired secondary region
   - [ ] One copy with backups
6. You need premium performance for an existing standard general-purpose v2 account. What do you do?
   - [ ] Change the performance setting
   - [ ] Turn on zone-redundant storage and then select the premium tier for the account
   - [x] Create a new premium account and copy the data
   - [ ] Upgrade the access tier to Hot
7. You need premium file shares. Which account kind?
   - [ ] General-purpose v2
   - [ ] BlockBlobStorage
   - [ ] General-purpose v1
   - [x] FileStorage
8. What must be on before you can set up object replication?
   - [x] Blob versioning on both accounts and change feed on the source
   - [ ] Soft delete for containers on both the source and the destination storage accounts
   - [ ] A private endpoint
   - [ ] The archive tier
9. Where are customer-managed keys for storage encryption kept?
   - [ ] In the storage account itself
   - [x] In Azure Key Vault or Managed HSM
   - [ ] In Microsoft Entra ID
   - [ ] In a locked blob container inside the same storage account
10. What is the default minimum TLS version for a new storage account?
   - [ ] TLS 1.0
   - [ ] TLS 1.1
   - [x] TLS 1.2
   - [ ] None
11. You must copy 5 TB from an on-premises server to blob storage from a script, and resume if it stops. Which tool?
   - [ ] Storage Explorer
   - [ ] The portal upload button
   - [ ] Azure Import/Export
   - [x] AzCopy
12. Which storage account name is valid?
   - [x] contosodata01
   - [ ] Contoso-Data
   - [ ] contoso_data
   - [ ] cd
