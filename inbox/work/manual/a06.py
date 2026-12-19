from authlib import Batch
B = Batch(6)
B.q(7, '2.3.1', 1, "Windows computers on the corporate network must mount an Azure file share over SMB. Which outbound TCP port must the firewall allow?",
 ["445", "443", "3389", "2049"], 0,
 "SMB uses TCP port 445 (#0), which many ISPs and corporate firewalls block. Port 443 (#1) is HTTPS, used by REST access and Azure File Sync, not by SMB mounts. Port 3389 (#2) is Remote Desktop. Port 2049 (#3) is NFS, which Windows SMB mounts do not use.",
 "SMB file share = TCP 445; NFS = 2049; REST/File Sync = 443.")
B.q(7, '2.3.1', 2, "A standard general-purpose v2 account hosts a file share that must grow beyond 5 TiB, up to 100 TiB. What should you do?",
 ["Enable large file shares on the storage account, then increase the share's quota", "Create a premium page blob account", "Split the data across several containers", "Enable the hierarchical namespace"], 0,
 "Standard file shares are limited to 5 TiB until large file shares is enabled on the account, after which a share can be set up to 100 TiB (#0). Page blob accounts (#1) do not host file shares. Containers (#2) belong to Blob Storage, not Azure Files. The hierarchical namespace (#3) is a Data Lake Storage feature for blobs.",
 "Standard share > 5 TiB → enable large file shares (up to 100 TiB).")
B.q(6, '2.3.2', 1, "Anonymous blob access is allowed on storage account sa1. Anonymous users must be able to list the blobs in container public and read them. Which public access level should you set on the container?",
 ["Container", "Blob", "Private", "Read-only"], 0,
 "The Container level (#0) allows anonymous users to list the container's blobs and read them. Blob (#1) allows reading a blob only if you know its URL, without listing. Private (#2) allows no anonymous access. There is no Read-only public access level (#3).",
 "Public access levels: Private, Blob (read by URL), Container (read + list).")
B.q(6, '2.3.2', 1, "An application writes log entries by adding data to the end of the same blob all day. Which blob type fits this pattern best?",
 ["Append blob", "Block blob", "Page blob", "Archive blob"], 0,
 "Append blobs (#0) are optimized for append operations, such as logging. Block blobs (#1) suit files uploaded or replaced as a whole. Page blobs (#2) are for random read and write, such as VM disks. There is no archive blob type (#3); Archive is an access tier.",
 "Logs → append blob; VM disks → page blob; most files → block blob.")
B.q(6, '2.3.2', 1, "Which name is valid for a new blob container?",
 ["invoices-2026", "Invoices2026", "in", "invoices_2026"], 0,
 "Container names use 3 to 63 lowercase letters, numbers and hyphens, so invoices-2026 (#0) is valid. Invoices2026 (#1) has an uppercase letter. in (#2) is shorter than three characters. invoices_2026 (#3) contains an underscore.",
 "Container names: 3–63 chars, lowercase letters, digits, hyphens.")
B.q(6, '2.3.3', 2, "A blob was moved to the Archive tier and deleted 60 days later. What does the account owner pay for this early deletion?",
 ["An early deletion charge for the remaining 120 days of the 180-day minimum", "Nothing, because Archive has no minimum retention", "An early deletion charge for the remaining 30 days", "A rehydration charge for the full blob"], 0,
 "Archive has a minimum storage duration of 180 days, so deleting after 60 days incurs a charge for the remaining 120 days (#0). Archive does have a minimum (#1); Cool is 30 days and Cold is 90 days. Thirty days (#2) would be the figure for Cool, not Archive. Deleting does not rehydrate (#3) the blob.",
 "Minimum days: Cool 30, Cold 90, Archive 180 — earlier deletion is charged.")
B.q(6, '2.3.3', 2, "Every night a job uploads backup files to storage account sa1. Each file must be stored in the Archive tier as soon as it is uploaded. What should you do?",
 ["Specify the Archive tier on each blob when it is uploaded", "Set the account's default access tier to Archive", "Set the container's access tier to Archive", "Change the account's redundancy to GRS"], 0,
 "The tier can be set on each blob at upload, which places it in Archive immediately (#0). The account's default tier (#1) cannot be Archive. Containers (#2) have no access tier setting. Redundancy (#3) controls copies, not the tier.",
 "Archive is set per blob (at upload, by Set Blob Tier or lifecycle), never as the account default.")
B.q(6, '2.3.3', 3, "A report in the Archive tier must be readable in the Hot tier today, but the archived copy must also stay in Archive for compliance. What should you do?",
 ["Copy the archived blob to a new blob in the Hot tier", "Change the blob's tier to Hot", "Create a snapshot of the archived blob and read the snapshot", "Read the archived blob with a SAS"], 0,
 "Copying an archived blob to a new blob in an online tier rehydrates the copy and leaves the source in Archive (#0). Changing the tier (#1) rehydrates the original, so no archived copy remains. A snapshot (#2) does not make archived data readable; the data stays offline until it is rehydrated. Archived blobs cannot be read directly (#3), with or without a SAS.",
 "Keep the archive copy and get an online one → Copy Blob to a new blob in Hot/Cool.")
B.q(6, '2.3.4', 1, "You enable blob soft delete on storage account sa1. Which retention period can you configure?",
 ["From 1 to 365 days", "From 1 to 30 days", "From 7 to 90 days", "Only exactly 14 days"], 0,
 "Blob soft delete retention can be set from 1 to 365 days (#0). One to 30 days (#1) is too narrow. Seven to 90 days (#2) is not the allowed range. Fourteen days (#3) is not a fixed value; you choose it.",
 "Blob and container soft delete: 1–365 days.")
B.q(6, '2.3.4', 2, "A user deleted container reports three days ago. Container soft delete is enabled with a retention of seven days. Blob soft delete is disabled. What should you do?",
 ["Show deleted containers and restore the reports container", "Restore each blob from the blob soft delete list", "Restore the storage account from a backup", "Nothing can be done, because blob soft delete is disabled"], 0,
 "Container soft delete keeps a deleted container and its blobs for the retention period, and you restore it from the list of deleted containers (#0). Blob soft delete (#1) is off and protects individual blobs, not containers. There is no account-level restore from backup (#2) for this. Container soft delete alone is enough here (#3).",
 "Deleted container → container soft delete; deleted or overwritten blob → blob soft delete or versioning.")
B.q(6, '2.3.4', 3, "Blob soft delete is enabled on storage account sa1 with a retention of 14 days. Versioning is disabled. A user overwrites a blob by mistake. Can you recover the previous content?",
 ["Yes, because the overwrite saves the previous state as a soft-deleted snapshot that you can restore", "No, because soft delete protects only against deletion, not overwrites", "Yes, but only if container soft delete is also enabled", "No, because only premium accounts keep overwritten data"], 0,
 "With blob soft delete and no versioning, an overwrite keeps the previous state as a soft-deleted snapshot for the retention period, so you can restore it (#0). Soft delete does cover overwrites (#1) in this way. Container soft delete (#2) is not needed for a blob overwrite. The feature works on standard accounts (#3).",
 "Blob soft delete also protects overwrites (as soft-deleted snapshots) when versioning is off.")
B.q(6, '2.3.4', 2, "Blob and container soft delete are enabled on storage account sa1. You must also protect against someone deleting the storage account itself. What should you add?",
 ["A CanNotDelete lock on the storage account", "Blob versioning", "A longer container soft delete retention", "Object replication to a second account"], 0,
 "Soft delete protects data inside the account, not the account resource, so a CanNotDelete lock (#0) is what prevents deleting the account. Versioning (#1) protects blob content, not the account. A longer retention (#2) still protects only containers. Object replication (#3) copies data but would not stop the deletion, and it has its own requirements.",
 "Protect the account resource → lock; protect data → soft delete/versioning.")
B.q(7, '2.3.5', 1, "A file share was deleted three days ago. Soft delete for file shares is enabled with its default retention. What should you do?",
 ["Show deleted shares and undelete the share", "Restore the share from a share snapshot", "Re-create the share with the same name", "Nothing, because deleted shares are kept for one day only"], 0,
 "File share soft delete keeps a deleted share for its retention period, seven days by default, and you undelete it from the list of deleted shares (#0). Share snapshots (#1) are deleted with the share unless soft delete keeps it. A new share with the same name (#2) is empty. The default retention is seven days (#3), not one.",
 "File share soft delete: default 7 days, configurable 1–365.")
B.q(7, '2.3.5', 2, "Users must be able to restore earlier versions of files on an Azure file share themselves, from Windows File Explorer, without contacting IT. What should you configure?",
 ["Share snapshots, which Windows shows as Previous Versions", "Blob versioning on the storage account", "File share soft delete", "Object replication to a second account"], 0,
 "Share snapshots (#0) appear in Windows as Previous Versions, so users can open or restore an earlier copy of a file themselves. Blob versioning (#1) applies to blobs, not to Azure Files. Share soft delete (#2) protects against deleting the whole share. Object replication (#3) works only for blobs.",
 "Self-service file restore from Windows → share snapshots (Previous Versions).")
B.q(7, '2.3.5', 2, "You must take a snapshot of file share data every day and keep each snapshot for 30 days, without writing scripts. What should you use?",
 ["Azure Backup for Azure Files, with a daily backup policy and 30-day retention", "A lifecycle management rule on the file share", "File share soft delete with a 30-day retention", "AzCopy scheduled with Task Scheduler"], 0,
 "Azure Backup for Azure Files (#0) creates and manages share snapshots on a schedule and deletes them when their retention ends. Lifecycle management (#1) applies to blobs, not file shares. Soft delete (#2) keeps deleted shares; it takes no daily snapshots. AzCopy with Task Scheduler (#3) is a script you would have to maintain.",
 "Scheduled share snapshots with retention → Azure Backup for Azure Files.")
B.q(7, '2.3.5', 2, "Which two statements about Azure file share snapshots are true?",
 ["They are incremental and store only the data that changed", "They are read-only", "They are taken per individual file", "They are stored in the paired region"], [0, 1],
 "Share snapshots are incremental (#0), and they are read-only point-in-time copies (#1). They are taken for the whole share (#2), although you can restore single files from them. They are stored with the share in the same account (#3), so they do not protect against a regional outage.",
 "Share snapshots: share-level, incremental, read-only, same account.")
B.q(6, '2.3.6', 2, "Blob versioning is enabled on storage account sa1, and old versions are increasing costs. Previous versions must be deleted 90 days after they become previous versions, while current versions stay untouched. What should you configure?",
 ["A lifecycle management rule with a delete action for previous versions after 90 days", "A lifecycle management rule that deletes base blobs 90 days after modification", "Blob soft delete with a 90-day retention", "A stored access policy that expires after 90 days"], 0,
 "Lifecycle rules can act on previous versions separately, so a delete action on versions 90 days after they became previous (#0) meets the requirement. Deleting base blobs (#1) removes current data, which must stay. Soft delete (#2) keeps deleted data longer; it does not remove old versions. A stored access policy (#3) controls SAS tokens.",
 "Lifecycle rules can target base blobs, snapshots and previous versions separately.")
B.q(6, '2.3.7', 2, "Which two Blob Storage features require blob versioning to be enabled?",
 ["Object replication", "Point-in-time restore for block blobs", "Lifecycle management", "Static website hosting"], [0, 1],
 "Object replication (#0) needs versioning on both accounts, and point-in-time restore (#1) needs versioning together with change feed and soft delete. Lifecycle management (#2) works without versioning. Static website hosting (#3) does not depend on versioning.",
 "Versioning is required by object replication and point-in-time restore.")
B.q(6, '2.3.7', 1, "An application overwrites blobs frequently. You must keep the previous state of a blob automatically every time it is overwritten, without changing the application. What should you enable?",
 ["Blob versioning", "Blob snapshots", "Container soft delete", "Change feed"], 0,
 "Blob versioning (#0) automatically saves the previous version on every write, with no application change. Snapshots (#1) must be created explicitly, so the application or a script would have to take them. Container soft delete (#2) protects only deleted containers. Change feed (#3) logs changes but keeps no blob content.",
 "Automatic previous versions → versioning; manual point-in-time copies → snapshots.")
B.q(6, '2.3.7', 3, "Blob versioning is enabled and blob soft delete is disabled on storage account sa1. A user deletes a blob. Can you recover it?",
 ["Yes, because the current version becomes a previous version that you can promote back", "No, because soft delete is disabled", "Yes, but only within 24 hours", "No, because versioning protects only against overwrites"], 0,
 "With versioning, deleting a blob turns its current version into a previous version, and promoting or copying that version restores the blob (#0). Soft delete (#1) is not required for this. There is no 24-hour limit (#2); previous versions stay until they are deleted. Versioning protects against deletions as well as overwrites (#3).",
 "Versioning keeps a previous version on delete too; promote it to restore.")
B.save()
