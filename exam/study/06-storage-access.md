---
title: Storage security: firewalls, keys & SAS
emoji: 🔐
summary: Who and what can reach a storage account. Network rules, access keys, the three kinds of SAS, stored access policies and Microsoft Entra authorization.
sections: Storage access
---

## Network rules: the storage firewall

By default a storage account accepts traffic from any network (it still needs valid authorization). Under **Networking** you choose public network access: enabled from all networks, enabled from **selected virtual networks and IP addresses**, or disabled (private endpoints only).

| Rule type | Allows | Needs |
|---|---|---|
| Virtual network rule | A subnet in an Azure VNet | A Microsoft.Storage service endpoint on that subnet |
| IP rule | A public IP address or range | Public addresses only; private ranges are not accepted |
| Resource instance rule | A specific Azure resource instance (by its managed identity) | The resource type to be supported |
| Trusted Microsoft services exception | Services such as Azure Backup, Event Grid, Azure Monitor | Ticking the exception box |
| Private endpoint | Clients that reach the account's private IP | Works even when public access is disabled |

When you browse blobs in the portal, the request comes from your own computer, so your public IP must be in the IP rules once the firewall is on.

VMs in Subnet1 → Service endpoint (Microsoft.Storage) → Public endpoint of the account → VNet rule allows Subnet1

? Only VMs in one subnet, public endpoint is fine → service endpoint + virtual network rule
? Office computers through the internet → IP rule with the office's public range
? Azure Backup must keep working behind the firewall → allow trusted Microsoft services
? No public access at all, also from on-premises → private endpoint, public access disabled

> **Must know:** IP rules take public addresses only. Traffic from Azure VNets is allowed with virtual network rules (service endpoints) or private endpoints.

> **Exam trap:** an NSG on the VMs' subnet filters what the VMs can reach; it does not stop the rest of the internet from reaching the storage account.

## Access keys

Every account has two 512-bit **access keys**. A key gives full access to the account's data (Shared Key authorization) and signs account and service SAS tokens. Two keys exist so you can rotate without downtime.

App uses key1 → switch app to key2 → regenerate key1 → later switch back and regenerate key2

| Control | What it does |
|---|---|
| Store keys in Azure Key Vault | Keeps them out of code and config files |
| Key expiration policy (rotation reminder) | Flags keys older than N days; does not rotate them |
| Disable Allow storage account key access | Rejects Shared Key and key-signed SAS; Entra ID only |
| Storage Account Key Operator Service Role | List and regenerate keys, nothing else |

Reader cannot see the keys. Contributor, Storage Account Contributor and Owner can list them, which effectively gives data access.

> **Must know:** regenerating a key immediately invalidates every SAS signed with it.

> **Exam trap:** handing a partner the second access key gives full access to everything in the account, and the only way to revoke it is to regenerate the key, which breaks every other app using it.

## Shared access signatures

A **SAS** is a token appended to a URL that grants limited access for a limited time.

| Type | Signed with | Scope | Revoke by |
|---|---|---|---|
| Account SAS | An account key | One or more services (blob, file, queue, table), service- and object-level operations | Regenerating the key |
| Service SAS | An account key | One service, for example one container | A stored access policy, or regenerating the key |
| User delegation SAS | A user delegation key from Microsoft Entra ID | One service: blob, queue, table or file | Revoking user delegation keys, or removing the user's role |

A user delegation SAS is the most secure choice: no account key is involved, and it keeps working when shared key access is disabled. It is valid for at most 7 days. The user who creates it needs a role that allows getting a user delegation key and the data actions being delegated.

What you can restrict in a SAS:

| Field | Example |
|---|---|
| Permissions | Read, Add, Create, Write, Delete, List (Create = new blobs only; Write can overwrite) |
| Start and expiry time | Omit the start, or set it 15 minutes in the past, to avoid clock skew |
| Allowed IP range | Only the partner's public range |
| Allowed protocols | HTTPS only |

> **Must know:** user delegation SAS = signed through Entra ID, up to 7 days, works with shared key disabled. It started as a blob-only feature; Microsoft now supports queues, tables and Azure Files too, so older study material may still say "blobs only".

> **Exam trap:** a SAS cannot be limited to a virtual network, and it cannot require MFA.

## Stored access policies

A **stored access policy** sits on a container (or file share, queue or table) and holds a start time, expiry and permissions. A service SAS that references it takes those values from the policy, so changing the policy changes every SAS tied to it at once.

| Action | Effect on linked SAS tokens |
|---|---|
| Change the expiry | Extends or shortens all of them |
| Change the permissions | Changes what all of them allow |
| Delete or rename the policy | Revokes all of them immediately |

A container can have up to **five** stored access policies. They work only with **service SAS** tokens, not account SAS or user delegation SAS.

? External app, 30 days, revoke anytime without rotating keys → service SAS + stored access policy
? Partner uploads to one container for 7 days, revocable → service SAS (Create/Write) + stored access policy
? Several services in one token → account SAS

> **Must know:** revoking a stored access policy revokes every service SAS that uses it, without touching the keys.

> **Exam trap:** an account SAS that leaked and is not tied to a policy can be revoked only by regenerating the key that signed it.

## Microsoft Entra ID authorization

The recommended way to access blobs and queues is with Microsoft Entra identities and data roles, not keys. It gives per-user auditing and least privilege, and it works for users, groups, service principals and managed identities.

| Need | Role |
|---|---|
| Read blobs | Storage Blob Data Reader |
| Read, write, delete blobs | Storage Blob Data Contributor |
| Full blob data access plus POSIX ACLs | Storage Blob Data Owner |
| Read queue messages / process them | Storage Queue Data Reader / Message Processor |

Management roles such as Owner, Contributor and Reader have no data actions; data access through the portal with them works only by falling back to the keys.

> **Must know:** least privilege for blob data is a Storage Blob Data role at the container or account scope.

> **Exam trap:** "Reader and Data Access" works through the account keys, so it is wrong whenever keys must stay hidden.

## Check yourself

1. A partner needs read access to one container for 30 days, and you must be able to revoke it at once without rotating keys. What do you give them?
   - [ ] An account SAS with read permission that is valid for thirty days
   - [x] A service SAS tied to a stored access policy
   - [ ] The second access key
   - [ ] Public read access on the container
2. Shared key access will be disabled. Which SAS keeps working?
   - [x] A user delegation SAS
   - [ ] An account SAS
   - [ ] A service SAS with a stored access policy
   - [ ] An ad hoc service SAS
3. You add the private IPs of Azure VMs to a storage account's IP rules. What happens?
   - [ ] The VMs get access through their private addresses
   - [x] It does not work: IP rules accept public addresses only; use a virtual network rule or a private endpoint
   - [ ] The VMs get access only over HTTPS
   - [ ] The listed addresses are converted into virtual network rules for the subnets that contain those VMs automatically
4. A storage firewall allows a subnet through a virtual network rule. What must that subnet have?
   - [ ] A NAT gateway
   - [x] A Microsoft.Storage service endpoint
   - [ ] A public IP address
   - [ ] A route to the internet
5. You must rotate storage keys without downtime. What is the right order?
   - [ ] Regenerate both keys, then update apps
   - [ ] Regenerate key1 while every application is still using key1, then restart the applications afterwards
   - [x] Move apps to key2, regenerate key1, then move apps back if needed
   - [ ] Delete the account and create a new one
6. What signs a user delegation SAS?
   - [ ] An account access key
   - [ ] A stored access policy
   - [ ] A connection string
   - [x] Microsoft Entra credentials
7. A service SAS is tied to a stored access policy. How do you revoke it early?
   - [x] Change or delete the stored access policy
   - [ ] Delete the container
   - [ ] Turn on soft delete
   - [ ] Add a CanNotDelete lock to the storage account that holds the data
8. An ad hoc account SAS leaked. How do you revoke it?
   - [ ] Edit its expiry time
   - [x] Regenerate the access key that signed it
   - [ ] Create a stored access policy with the same permissions and link it to the token
   - [ ] Turn off blob versioning
9. How many stored access policies can one container have at the same time?
   - [ ] One
   - [ ] Three
   - [x] Five
   - [ ] Ten
10. Which of these can a SAS itself restrict?
   - [ ] The virtual network of the caller
   - [ ] The caller's user name
   - [ ] The caller's device
   - [x] An allowed IP range and HTTPS only
11. An app's managed identity must only read blobs. Which role?
   - [x] Storage Blob Data Reader
   - [ ] Reader
   - [ ] Storage Account Contributor
   - [ ] Storage Blob Data Owner
12. You disable shared key authorization on an account. Which SAS still works?
   - [ ] An account SAS
   - [x] A user delegation SAS
   - [ ] A service SAS
   - [ ] None
