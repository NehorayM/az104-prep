from authlib import Batch
B = Batch(5)
B.q(4, '2.2.1', 1, "A team needs SMB file shares with consistently low latency and high IOPS for a database workload. Which type of storage account should you create?",
 ["Premium file shares (FileStorage)", "Standard general-purpose v2 with the hot tier", "Premium block blobs", "Premium page blobs"], 0,
 "Premium file shares (#0) run on SSDs and are the account type built for high-performance Azure Files. A standard general-purpose v2 account (#1) offers file shares on HDD-based storage, with lower and less consistent performance. Premium block blobs (#2) serve blob workloads, not SMB shares. Premium page blobs (#3) back VM disks and do not host file shares.",
 "High-performance Azure Files → Premium file shares account (FileStorage).")
B.q(4, '2.2.1', 1, "A data team needs Azure Data Lake Storage capabilities, such as directories with POSIX-style access control, in a general-purpose v2 account. Which setting provides this?",
 ["Hierarchical namespace", "Large file shares", "Blob versioning", "Infrastructure encryption"], 0,
 "Enabling the hierarchical namespace (#0) turns the account into Data Lake Storage, with real directories and POSIX-style ACLs. Large file shares (#1) raise Azure Files share size limits. Blob versioning (#2) keeps earlier versions of blobs. Infrastructure encryption (#3) adds a second layer of encryption at rest.",
 "Data Lake Storage = general-purpose v2 + hierarchical namespace.")
B.q(4, '2.2.1', 1, "You must harden how clients connect to storage account sa1. Which two settings protect data in transit?",
 ["Secure transfer required", "Minimum TLS version set to 1.2", "Infrastructure encryption", "Blob soft delete"], [0, 1],
 "Secure transfer required (#0) rejects requests over plain HTTP, and a minimum TLS version of 1.2 (#1) rejects clients that use older TLS versions. Infrastructure encryption (#2) protects data at rest, not in transit. Blob soft delete (#3) protects against deletion, not interception.",
 "In transit: secure transfer + minimum TLS. At rest: encryption (always on).")
B.q(4, '2.2.1', 1, "Most blobs uploaded to storage account sa1 are rarely read after upload. New blobs that are uploaded without an explicit tier must start in the cool tier. What should you configure?",
 ["Set the account's default access tier to Cool", "Create a lifecycle rule that moves blobs to Cool after 0 days since creation", "Set each container's tier to Cool", "Change the account's redundancy to ZRS"], 0,
 "The account's default access tier (#0) is applied to blobs uploaded without a tier, so setting it to Cool puts new blobs there directly. A lifecycle rule (#1) moves blobs only when the policy runs, so they start in Hot first. Containers (#2) do not have an access tier; tiers are set per account default or per blob. Redundancy (#3) controls copies, not tiers.",
 "Default access tier (Hot or Cool) is set on the account and inherited by new blobs.")
B.q(4, '2.2.2', 2, "Storage account sa1 uses LRS. You must change it to ZRS with the least effort and no application downtime. What should you do?",
 ["Start a redundancy conversion to ZRS from the account's Redundancy page", "Create a new ZRS account and copy the data with AzCopy", "Create a lifecycle rule that moves the data to ZRS", "Nothing can be done, because redundancy cannot change after creation"], 0,
 "A customer-initiated conversion (#0) changes an LRS account to ZRS in place, while the account stays available. A new account with AzCopy (#1) works but needs a cutover and more effort. Lifecycle rules (#2) change blob tiers, not redundancy. Redundancy can change after creation (#3); between LRS and ZRS through a conversion, and to or from geo-redundancy in the settings.",
 "LRS ↔ ZRS: request a conversion; LRS → GRS: change the setting.")
B.q(4, '2.2.2', 2, "Storage account sa1 uses RA-GRS. The primary region has an outage. An application must keep reading blobs immediately, without waiting for any failover. What should the application do?",
 ["Read from the account's secondary endpoint", "Start a customer-managed failover and wait for it to finish", "Switch to the account's ZRS copy in the same region", "Read from a snapshot in the primary region"], 0,
 "RA-GRS gives read access to the copy in the secondary region through a separate endpoint (the account name with a -secondary suffix), so reads can continue at once (#0). A failover (#1) makes the secondary writable, but it takes time and is not needed for reads. RA-GRS has no ZRS copy (#2); its primary copies are LRS. Snapshots in the primary region (#3) are unreachable during the outage.",
 "RA-GRS and RA-GZRS: read from the -secondary endpoint at any time.")
B.q(4, '2.2.2', 3, "Storage account sa1 uses GRS. During a regional outage you plan a customer-managed failover. The account's Last Sync Time is 09:40, and the outage started at 09:50. What should you expect?",
 ["Writes made after 09:40 may be lost, because they might not have reached the secondary region", "No data is lost, because GRS replicates synchronously", "Only data written before 09:40 may be lost", "The failover cannot run while the primary region is down"], 0,
 "Geo-replication is asynchronous, and Last Sync Time marks the point up to which the secondary is guaranteed to be current, so writes after it may be lost (#0). Replication to the secondary region is not synchronous (#1); only the copies inside the primary region are. Data written before Last Sync Time (#2) is already in the secondary region. An unplanned customer-managed failover (#3) exists exactly for when the primary is unavailable.",
 "Geo-replication is async; Last Sync Time = your possible data loss point.")
B.q(4, '2.2.3', 3, "You try to create an object replication policy from storage account sa1 to sa2, but sa1 cannot be selected as the source. sa1 is a general-purpose v2 account with the hierarchical namespace enabled. What is the reason?",
 ["Object replication is not supported for accounts with the hierarchical namespace enabled", "Object replication requires both accounts to use premium page blobs", "The source account must use ZRS", "The source account must have soft delete disabled"], 0,
 "Object replication does not support accounts that have the hierarchical namespace (Data Lake Storage) enabled (#0). It works with general-purpose v2 and premium block blob accounts, not premium page blobs (#1). Redundancy (#2) is not a requirement for object replication. Soft delete (#3) does not need to be disabled.",
 "Object replication: GPv2 or premium block blob, versioning both sides, change feed on source, no hierarchical namespace.")
B.q(4, '2.2.3', 2, "You configure object replication from container logs in sa1 to container logs in sa2. Only blobs whose names start with app1/ must be replicated, and existing blobs must not be copied. What should you configure in the replication rule?",
 ["A prefix filter of app1/ and the option to copy only new objects", "A lifecycle rule with the prefix app1/", "A stored access policy named app1", "An encryption scope named app1"], 0,
 "A replication rule can filter by blob name prefix and can copy only new objects or also existing ones, so app1/ with only new objects (#0) meets both needs. Lifecycle rules (#1) tier or delete blobs and do not replicate them. A stored access policy (#2) controls SAS tokens. An encryption scope (#3) selects encryption keys.",
 "Object replication rules: per container pair, optional prefix filters, copy new vs existing.")
B.q(4, '2.2.4', 1, "You create a storage account and change no encryption settings. Which statement about its data at rest is true?",
 ["It is encrypted with Microsoft-managed keys, and this encryption cannot be disabled", "It is not encrypted until you enable encryption", "It is encrypted only if you configure customer-managed keys", "It is encrypted only for blobs, not for files, queues or tables"], 0,
 "Azure Storage encrypts all data at rest with 256-bit AES by default, using Microsoft-managed keys, and it cannot be turned off (#0). Data is never stored unencrypted (#1). Customer-managed keys (#2) are optional; they change who controls the key, not whether data is encrypted. Encryption covers every service in the account (#3).",
 "Storage encryption at rest is always on; you only choose who manages the key.")
B.q(4, '2.2.4', 3, "Storage account sa1 uses a customer-managed key from Azure Key Vault. When the security team creates a new version of the key, sa1 must start using it without anyone updating the account. How should you configure the key?",
 ["Select the key without a specific version, so that the account updates to the latest version automatically", "Select the current key version and enable soft delete on the vault", "Store the key in a managed HSM and select its current version", "Configure an encryption scope that points at the current version"], 0,
 "When the customer-managed key is configured without a version, Azure Storage checks the vault and moves to the newest key version automatically (#0). Pinning a version (#1) means someone must update the account after each rotation; soft delete does not change that. A managed HSM (#2) with a pinned version still needs a manual update. An encryption scope pinned to a version (#3) has the same problem.",
 "CMK auto-rotation: reference the key without a version.")
B.q(4, '2.2.4', 2, "A storage account holds data for several customers in separate containers. Each customer's data must be encrypted with a different key. What should you use?",
 ["Encryption scopes, one per customer, applied to each container", "A separate storage account key for each container", "Infrastructure encryption on the account", "A stored access policy per container"], 0,
 "Encryption scopes (#0) let you encrypt containers or blobs with different keys inside one account. Account keys (#1) authorize access and are not per container; there are only two per account. Infrastructure encryption (#2) adds a second layer for the whole account, with one key. A stored access policy (#3) controls SAS tokens, not encryption.",
 "Different keys inside one account → encryption scopes.")
B.q(4, '2.2.4', 2, "Which two storage account settings can be chosen only when you create the account?",
 ["Infrastructure encryption", "Performance (Standard or Premium)", "Minimum TLS version", "Redundancy"], [0, 1],
 "Infrastructure encryption (#0) must be enabled at creation, and performance (#1) cannot change from Standard to Premium afterwards; you create a new account and copy the data. The minimum TLS version (#2) can be changed at any time. Redundancy (#3) can be changed later, by a setting change or a conversion.",
 "Creation-time only: performance tier, infrastructure encryption (and the account name).")
B.q(4, '2.2.5', 1, "A support engineer needs a free graphical tool, on Windows, macOS or Linux, to browse and manage blobs, file shares, queues and tables across several subscriptions. What should you recommend?",
 ["Azure Storage Explorer", "AzCopy", "Azure Data Box", "The Azure Import/Export service"], 0,
 "Azure Storage Explorer (#0) is the free cross-platform desktop application for browsing and managing storage data. AzCopy (#1) is a command-line copy tool, not a graphical browser. Azure Data Box (#2) is a physical device for offline transfers. Import/Export (#3) ships your own disks to a datacenter.",
 "GUI → Storage Explorer; scripted or large copy → AzCopy.")
B.q(4, '2.2.5', 2, "An administrator signs in to AzCopy with Microsoft Entra ID and tries to upload files to a blob container, but the upload is denied. The administrator has the Owner role on the storage account. What should you assign?",
 ["Storage Blob Data Contributor on the storage account or container", "Storage Account Contributor on the storage account", "User Access Administrator on the storage account", "Reader on the resource group"], 0,
 "AzCopy with Microsoft Entra authorization needs a data-plane role such as Storage Blob Data Contributor to write blobs (#0); Owner has no data actions. Storage Account Contributor (#1) is also a management-plane role. User Access Administrator (#2) manages role assignments and grants no data access. Reader (#3) is read-only on the management plane.",
 "azcopy login (Entra ID) → needs a Storage Blob Data role; Owner is not enough.")
B.q(4, '2.2.5', 2, "A large AzCopy upload job was interrupted by a network failure halfway through. You must continue it without uploading the completed files again. What should you do?",
 ["Resume the job with the AzCopy jobs resume command", "Run the same copy command again from the start", "Switch to Azure Storage Explorer and drag the folder again", "Create a lifecycle rule to finish the upload"], 0,
 "AzCopy keeps a plan file for each job, and its jobs resume command continues with the files that are not yet done (#0). Running the copy again (#1) restarts the job. Storage Explorer (#2) would start a new transfer of the whole folder. Lifecycle rules (#3) manage existing blobs and cannot transfer data.",
 "AzCopy jobs can be listed and resumed after a failure.")
B.save()
