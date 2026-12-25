---
title: Storage: access and data problems
emoji: 🧯
summary: Why a request to storage fails, how to bring data back, and how to choose the right protection.
objs: 2.1.1, 2.1.2, 2.1.4, 2.1.5, 2.2.2, 2.2.3, 2.3.3, 2.3.4, 2.3.6, 2.3.7
minutes: 13
---

## Three gates

A request to storage must pass three gates, in this order. A pass at one gate does not open the next.

Network → Authorization → State of the data

| Gate | What can stop you | Message |
|---|---|---|
| Network | Firewall, disabled public access, wrong DNS | 403 AuthorizationFailure, or a timeout |
| Authorization | Wrong key, expired SAS, missing data role | 403 AuthorizationPermissionMismatch or AuthenticationFailed |
| State | Archived blob, lease, immutability policy | 409, with a reason |

> **Must know:** Owner and Contributor on the account are not data roles. With an Entra sign-in you need a role with "Data" in its name.

> **AWS bridge:** there is no bucket policy. The network rules, the RBAC data roles and the SAS do this work together.

## Why does the SAS fail?

| Clue | Cause |
|---|---|
| It worked yesterday, and a key was rotated | The SAS was signed with that key |
| It fails for the first minutes only | The start time and the clocks differ |
| Read works, and listing fails | The List permission is missing |
| All SAS tokens of one policy stopped | The stored access policy was changed or deleted |
| Every key-based SAS stopped | Shared Key access was disallowed |

exercise: ex-st-06

exercise: ex-g-14

Docs: [SAS overview](https://learn.microsoft.com/en-us/azure/storage/common/storage-sas-overview)

## Get the data back

| What happened | What helps | What must have been on before |
|---|---|---|
| One blob was deleted | Blob soft delete | Yes |
| One blob was overwritten | Versioning | Yes |
| A container was deleted | Container soft delete | Yes |
| Many blobs must go back in time | Point-in-time restore | Yes, with versioning, change feed and soft delete |
| A file on a share was deleted | A share snapshot | Yes |
| A whole share was deleted | Soft delete for file shares | Yes |
| The storage account was deleted | Account recovery, in some cases | A lock would have prevented it |

> **Exam trap:** redundancy is not a backup. A deletion is copied to the other region too.

exercise: ex-g-19

exercise: ex-g-20

## Choose redundancy from the words

| Words in the question | Answer |
|---|---|
| Lowest cost, one datacenter is enough | LRS |
| A zone or a datacenter fails, data stays in the region | ZRS |
| A region fails | GRS or GZRS |
| Read from the second region at any time | RA-GRS or RA-GZRS |
| Zones and a second region | GZRS |

After an unplanned failover the account is locally redundant, and you turn on geo-redundancy again. Last Sync Time tells you which writes are safe.

exercise: ex-st-08

Docs: [Storage redundancy](https://learn.microsoft.com/en-us/azure/storage/common/storage-redundancy)

## Tiers and lifecycle

| Tier | Online | Minimum days |
|---|---|---|
| Hot | Yes | None |
| Cool | Yes | 30 |
| Cold | Yes | 90 |
| Archive | No | 180 |

- Leaving a tier early costs the rest of the minimum period.
- Rehydration takes up to 15 hours with standard priority. High priority can take less than an hour for objects under 10 GB.
- A lifecycle rule moves data to cooler tiers or deletes it. It does not bring a blob back from Archive.
- If two actions fit the same blob, the cheapest action wins, and delete is the cheapest.

exercise: ex-st-05

exercise: ex-st-01

## File shares with identities

Two levels must allow the user: a share-level role, and the Windows permissions of the folder. The account key skips both and gives full access.

exercise: ex-g-15

| Identity source | Fits |
|---|---|
| AD DS | Domain users with contact to a domain controller |
| Microsoft Entra Kerberos | Entra-joined clients with no contact to a domain controller |
| Microsoft Entra Domain Services | A managed domain in Azure |

> **Must know:** SMB needs TCP port 445. Many home networks block it, so use a VPN with a private endpoint, or Azure File Sync.

Docs: [Identity-based access for Azure Files](https://learn.microsoft.com/en-us/azure/storage/files/storage-files-active-directory-overview)

## Check yourself

1. A subscription Owner signs in with Entra ID and cannot read a blob. What is missing?
   - [x] A data role on the storage account
   - [ ] A larger account quota
   - [ ] A resource lock on the container
   - [ ] A second storage key
2. All tokens signed with key1 must stop now. What do you do?
   - [ ] Rename the storage account
   - [x] Regenerate key1
   - [ ] Change the access tier
   - [ ] Turn on versioning
3. A blob was overwritten by mistake. Which feature keeps the earlier content?
   - [x] Versioning
   - [ ] A stored access policy
   - [ ] A CanNotDelete lock on the account
   - [ ] Geo-redundancy to a second region
4. A user can read a file share but cannot open one folder. What do you check?
   - [ ] The redundancy of the account
   - [ ] The access tier of the share
   - [ ] The quota of the share
   - [x] The NTFS permissions
5. Which tier needs rehydration before you can read a blob?
   - [ ] Hot
   - [x] Archive
   - [ ] Cold
   - [ ] Cool
6. What does Last Sync Time tell you?
   - [ ] When a user last read the blob
   - [ ] When the lifecycle policy last ran
   - [ ] When the account key was last rotated
   - [x] Which writes are already in the second region
7. You need zone protection, and the data may not leave the region. What do you choose?
   - [x] ZRS
   - [ ] RA-GRS
   - [ ] LRS
   - [ ] GRS
8. How long is the minimum storage period of the Cool tier?
   - [ ] 180 days
   - [ ] 7 days
   - [ ] 90 days
   - [x] 30 days
9. A lifecycle rule could move or delete the same blob today. What happens?
   - [ ] It is copied to Archive first
   - [ ] It moves to the Cool tier
   - [x] It is deleted
   - [ ] Nothing, because the rules conflict
10. Shared Key access is disallowed. Which token still works?
   - [ ] A service SAS with a policy
   - [ ] A service SAS without a policy
   - [x] A user delegation SAS
   - [ ] An account SAS
11. SMB from home fails with a timeout. Which port is often blocked?
   - [ ] 22
   - [ ] 1433
   - [x] 445
   - [ ] 3389
12. A whole container was deleted. What brings it back?
   - [ ] Blob soft delete
   - [x] Container soft delete
   - [ ] Object replication
   - [ ] A SAS with write permission
