from authlib import Batch
B = Batch(4)
SERIES = "Series: storage firewall. VMs in Subnet1 of virtual network VNet1 must reach storage account sa1. All other access to sa1 from the internet must be blocked. The VMs may keep using the account's public endpoint."
B.yn(5, '2.1.1', 2, 'd1-firewall', SERIES, "You enable the Microsoft.Storage service endpoint on Subnet1, set sa1's public network access to Enabled from selected virtual networks and IP addresses, and add Subnet1 as a virtual network rule.", True,
 "Yes (#0): the service endpoint gives Subnet1's traffic a VNet identity on the public endpoint, the virtual network rule allows it, and selecting networks blocks everyone else. No (#1) would be right only if a private endpoint were required, but the requirement allows the public endpoint.",
 "Service endpoint on the subnet + virtual network rule on the account = public endpoint, limited to that subnet.")
B.yn(5, '2.1.1', 2, 'd1-firewall', SERIES, "You set sa1 to allow access only from selected networks and add the private IP addresses of the VMs to the firewall's IP rules.", False,
 "No (#1): storage firewall IP rules accept only public IP addresses; private address ranges are not allowed, and traffic from Azure VMs reaches the account from inside Azure, so the VMs would be blocked. Yes (#0) assumes private IPs can be listed, which the firewall rejects.",
 "Storage IP rules = public IPs only; Azure VNets need virtual network rules or private endpoints.")
B.yn(5, '2.1.1', 2, 'd1-firewall', SERIES, "You associate an NSG with Subnet1 that allows outbound traffic to the Storage service tag and denies other outbound internet traffic.", False,
 "No (#1): the NSG controls what the VMs can reach, but sa1 still accepts connections from anywhere on the internet. Yes (#0) confuses filtering the subnet's traffic with restricting who can reach the storage account.",
 "An NSG filters the VM side; the storage firewall protects the account side.")
B.q(5, '2.1.1', 2, "Storage account sa1 allows access only from selected networks, and only VNet1 is listed. Administrators who open sa1's containers in the Azure portal from the office now get an authorization error when they list blobs. They must keep this ability. What should you do?",
 ["Add the office's public IP range to sa1's firewall IP rules", "Assign the administrators the Owner role on sa1", "Disable the storage account's firewall", "Create a service endpoint for the office network"], 0,
 "The portal reads blob data from the administrator's own computer, so its public IP must be allowed in the firewall IP rules (#0). Owner (#1) is a permission and does not get past a network rule. Disabling the firewall (#2) opens the account to the whole internet. Service endpoints (#3) exist only for Azure virtual network subnets, not on-premises networks.",
 "Portal data access comes from your client IP; add it to the storage firewall.")
B.q(5, '2.1.2', 2, "Your security team plans to disable shared key access on storage account sa1. An application must still hand out time-limited links to blobs. Which type of SAS should the application use?",
 ["A user delegation SAS", "An account SAS", "A service SAS tied to a stored access policy", "An ad hoc service SAS"], 0,
 "A user delegation SAS (#0) is signed with a key obtained through Microsoft Entra credentials, so it keeps working when shared key access is disabled. An account SAS (#1) is signed with an account key, which stops working without shared key access. A service SAS with a stored access policy (#2) is still signed with an account key. An ad hoc service SAS (#3) is also signed with an account key.",
 "No shared keys allowed → user delegation SAS (Entra-signed, blobs only).")
B.q(5, '2.1.2', 2, "A partner must be able to upload new files to container uploads in storage account sa1. The partner must not be able to read, list or overwrite existing blobs. What should you give the partner?",
 ["A service SAS on the uploads container with only the Create permission", "An account SAS with Read, Write and List permissions", "A service SAS on the uploads container with Read and List permissions", "Set the uploads container's public access level to Container"], 0,
 "A service SAS scoped to the container with only Create (#0) lets the partner add new blobs but not read, list or overwrite existing ones. An account SAS with Read, Write and List (#1) covers the whole account and allows reading and overwriting. Read and List (#2) are exactly the permissions the partner must not have. Public access (#3) only allows anonymous reads, never uploads.",
 "SAS permissions are granular: Create = new blobs only; Write also overwrites.")
B.q(5, '2.1.2', 1, "An application needs one token that grants access to the Queue, Table and File services of a storage account. Which type of SAS supports this?",
 ["An account SAS", "A service SAS", "A user delegation SAS", "A stored access policy"], 0,
 "An account SAS (#0) can grant access to one or more storage services in a single token. A service SAS (#1) is limited to one service. A user delegation SAS (#2) works only for Blob Storage. A stored access policy (#3) is not a token; it constrains service SAS tokens.",
 "Several services in one token → account SAS.")
B.q(5, '2.1.2', 3, "You create a SAS for a partner at 10:00 with a start time of 10:00. Your own tests succeed, but the partner gets authentication failures for the first few minutes. The partner's computer clock is a few minutes behind. What should you do for future SAS tokens?",
 ["Omit the start time, or set it about 15 minutes in the past", "Make the expiry time one year later", "Use an account SAS instead of a service SAS", "Restrict the SAS to HTTPS only"], 0,
 "If the start time is set to now, small clock differences can make the token not yet valid, so Microsoft recommends leaving the start time out or setting it about 15 minutes earlier (#0). A later expiry (#1) does not change when the token becomes valid. An account SAS (#2) has the same start-time rule. HTTPS only (#3) is good practice but unrelated to clock skew.",
 "SAS start time = now can fail on clock skew; omit it or back-date ~15 minutes.")
B.q(5, '2.1.3', 1, "What is the maximum number of stored access policies that you can set on one blob container?",
 ["Five", "One", "Ten", "There is no limit"], 0,
 "A container, file share, queue or table can have up to five stored access policies (#0). One (#1) is too few; several policies can coexist. Ten (#2) is more than allowed. The number is limited (#3).",
 "Up to five stored access policies per container, share, queue or table.")
B.q(5, '2.1.3', 2, "Twenty partners hold service SAS tokens that are tied to a stored access policy named partners on container docs. The contract was extended by a month. You must extend all the tokens' validity without issuing new ones. What should you do?",
 ["Change the expiry time in the partners stored access policy", "Regenerate the storage account key that signed the tokens", "Create a new stored access policy with a later expiry", "Edit the expiry inside each SAS URL"], 0,
 "A SAS tied to a stored access policy takes its expiry from the policy, so changing the policy (#0) extends every token at once. Regenerating the key (#1) revokes all the tokens instead. A new policy (#2) affects only tokens issued against it. Editing a SAS URL (#3) breaks its signature.",
 "Stored access policy = change or revoke many service SAS tokens at once.")
B.q(5, '2.1.3', 1, "Which type of SAS can be tied to a stored access policy?",
 ["A service SAS", "An account SAS", "A user delegation SAS", "Both an account SAS and a user delegation SAS"], 0,
 "Stored access policies apply only to service SAS tokens (#0). An account SAS (#1) cannot reference a stored access policy. A user delegation SAS (#2) cannot either; you revoke it by revoking the user delegation key. Neither of those two types (#3) supports stored access policies.",
 "Only service SAS can use a stored access policy.")
B.q(5, '2.1.4', 2, "An application connects to storage account sa1 with key1. You must rotate the account keys without any downtime for the application. Which sequence should you follow?",
 ["Switch the application to key2, regenerate key1, and later switch back and regenerate key2", "Regenerate key1, then update the application with the new key1", "Regenerate both keys at the same time, then update the application", "Disable shared key access, then re-enable it"], 0,
 "Two keys exist so you can move the application to key2, regenerate key1 safely, and repeat in the other direction later (#0). Regenerating key1 first (#1) breaks the application until it is updated. Regenerating both keys (#2) breaks every client that uses either key. Disabling shared key access (#3) breaks the application completely and does not rotate anything.",
 "Rotate with no downtime: move clients to the other key, then regenerate.")
B.q(5, '2.1.4', 3, "Your security policy requires that storage account keys be rotated at least every 90 days, and you must be able to see accounts whose keys are older than that. What should you configure on each storage account?",
 ["A key expiration policy (rotation reminder) of 90 days", "A lifecycle management rule of 90 days", "Soft delete for blobs with a 90-day retention", "A CanNotDelete lock that expires after 90 days"], 0,
 "A key expiration policy, set in the portal as a rotation reminder, records the interval and lets Azure flag keys that are past it, which Azure Policy can also report (#0). Lifecycle management (#1) tiers and deletes blobs, not keys. Soft delete (#2) protects deleted data and has nothing to do with keys. Locks (#3) have no expiry and do not track keys.",
 "Key expiration policy = rotation reminder; it flags old keys but does not rotate them.")
B.q(5, '2.1.4', 2, "Security requires that all requests to storage account sa1 be authorized with Microsoft Entra ID. Requests signed with the account keys, including SAS tokens signed with them, must be rejected. What should you do?",
 ["Disable Allow storage account key access on sa1", "Regenerate both account keys", "Set the minimum TLS version to 1.2", "Enable infrastructure encryption"], 0,
 "Turning off storage account key access (#0) makes Azure Storage reject Shared Key requests and SAS tokens signed with a key, leaving Microsoft Entra ID authorization. Regenerating the keys (#1) only invalidates the old ones; new keys still work. The minimum TLS version (#2) controls encryption in transit, not authorization. Infrastructure encryption (#3) adds encryption at rest and does not change authorization.",
 "Disallow Shared Key → only Entra ID (and user delegation SAS) work.")
B.q(5, '2.1.4', 2, "An automation account must be able to list and regenerate the access keys of storage account sa1. It must not read the data or change any other setting of the account. Which built-in role should you assign?",
 ["Storage Account Key Operator Service Role", "Storage Account Contributor", "Owner", "Storage Blob Data Reader"], 0,
 "Storage Account Key Operator Service Role (#0) allows listing and regenerating access keys and nothing else. Storage Account Contributor (#1) can also change every account setting. Owner (#2) adds full management and the ability to grant access. Storage Blob Data Reader (#3) reads blob data and cannot list or regenerate keys.",
 "List/regenerate keys only → Storage Account Key Operator Service Role.")
B.q(7, '2.1.5', 2, "Identity-based access with AD DS is enabled on storage account sa1, which has 30 file shares. Every authenticated user must get read access to all shares, without a role assignment per user or per share. What should you configure?",
 ["The default share-level permission, set to Storage File Data SMB Share Reader", "A share-level role assignment for each share to the Domain Users group", "A SAS with read permission for each share", "Anonymous public read access on the storage account"], 0,
 "The default share-level permission (#0) applies one SMB role, here Reader, to every authenticated identity on all shares of the account. Assigning a role per share (#1) works but means 30 assignments, which is what the requirement rules out. A SAS (#2) is not used for identity-based SMB access. Anonymous access (#3) applies to blob containers, not file shares, and is not identity-based.",
 "One share-level role for all authenticated users → default share-level permission.")
B.q(7, '2.1.5', 2, "A file share uses identity-based access with AD DS. An administrator must be able to change the Windows (NTFS) permissions on directories and files in the share. Which share-level role should the administrator have?",
 ["Storage File Data SMB Share Elevated Contributor", "Storage File Data SMB Share Contributor", "Storage File Data SMB Share Reader", "Storage Account Contributor"], 0,
 "Storage File Data SMB Share Elevated Contributor (#0) allows read, write, delete and changing NTFS permissions over SMB. Storage File Data SMB Share Contributor (#1) can read, write and delete, but cannot change NTFS permissions. Storage File Data SMB Share Reader (#2) is read-only. Storage Account Contributor (#3) is a management-plane role and grants no SMB data access.",
 "SMB share roles: Reader / Contributor / Elevated Contributor (can change NTFS ACLs).")
B.save()
