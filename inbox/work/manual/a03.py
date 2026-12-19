from authlib import Batch
B = Batch(3)
B.q(3, '1.3.4', 1, "Resource group RG1 was created in West Europe. A developer wants to create a storage account in East US and place it in RG1. What is true?",
 ["It works, because a resource group's location only stores its metadata", "It fails, because every resource must be in its resource group's region", "It works only after you change RG1's location to East US", "It works only for global resources such as DNS zones"], 0,
 "A resource group's location is where its metadata is stored, and its resources can be in any region (#0). There is no rule that resources must match the group's region (#1). A resource group's location cannot be changed after creation (#2). Regional resources such as a storage account (#3) can sit in a group in another region, not only global ones.",
 "Resource group region = metadata location only; resources can be anywhere.")
B.q(3, '1.3.4', 1, "A project has ended. All its resources, and only those, are in resource group RG-Proj. You must remove every resource of the project with the least administrative effort. What should you do?",
 ["Delete the resource group RG-Proj", "Delete each resource in RG-Proj one by one", "Move RG-Proj to another subscription", "Remove all tags from the resources in RG-Proj"], 0,
 "Deleting a resource group deletes every resource in it (#0), in one action. Deleting resources one by one (#1) gets the same result with far more effort. Moving the group (#2) keeps the resources and their costs. Removing tags (#3) changes metadata and deletes nothing.",
 "Group resources by lifecycle; delete the resource group to delete them all.")
B.q(3, '1.3.4', 2, "You start moving a VM, its disks and its network interface from resource group RG1 to RG2 in the same subscription. While the move runs, what happens?",
 ["RG1 and RG2 are locked for write and delete operations, and the VM keeps running", "The VM is stopped until the move completes", "Only RG2 is locked, and you can keep creating resources in RG1", "Both resource groups are deleted and re-created"], 0,
 "During a move, Azure blocks write and delete operations on both the source and target groups until it completes, but the resources themselves keep running (#0). The VM is not stopped (#1); a move between groups is a metadata operation. The source group is locked as well (#2), not only the target. Nothing is deleted (#3); only the resources' resource group, and so their resource IDs, change.",
 "During a move both resource groups are write-locked; resources keep running.")
B.q(3, '1.3.4', 2, "Resource group RG-App was created in North Europe by mistake. Company policy requires all resource group metadata to be stored in West Europe. What should you do?",
 ["Create a resource group in West Europe and move the resources into it", "Change the location of RG-App in its properties", "Assign the Allowed locations policy to RG-App", "Tag RG-App with Location=West Europe"], 0,
 "A resource group's location cannot be changed, so you create a new group in West Europe and move the resources into it (#0). The location property (#1) is read-only after creation. A policy (#2) affects new requests and cannot relocate a group. A tag (#3) is only metadata and changes nothing about where the group's metadata lives.",
 "You cannot change a resource group's region; create a new one and move resources.")
B.q(3, '1.3.4', 1, "Which two statements about resource groups are true?",
 ["A resource belongs to exactly one resource group", "Resource groups cannot be nested inside other resource groups", "A resource group's region limits which regions its resources can use", "A resource group can span two subscriptions"], [0, 1],
 "Every resource is in exactly one resource group (#0), and resource groups form a flat level with no nesting (#1). The group's region (#2) only stores metadata and does not limit its resources. A resource group lives in a single subscription (#3).",
 "One resource → one resource group; groups are flat and live in one subscription.")
B.q(3, '1.3.4', 2, "Users must be able to create resource groups only in West Europe and North Europe. Resources inside the groups are governed by a different policy. Which built-in policy should you assign?",
 ["Allowed locations for resource groups", "Allowed locations", "Require a tag on resource groups", "Not allowed resource types"], 0,
 "Allowed locations for resource groups (#0) targets only resource groups and limits the regions where they can be created. Allowed locations (#1) targets resources and excludes resource groups, so it does not meet the requirement. Requiring a tag (#2) says nothing about location. Not allowed resource types (#3) blocks types, not regions.",
 "'Allowed locations' ignores resource groups; use 'Allowed locations for resource groups'.")
B.q(3, '1.3.5', 2, "A new business unit needs its own invoice and its own resource quotas, separate from the rest of the company. Its staff must keep signing in with their existing company accounts. What should you create?",
 ["A new subscription in the existing Microsoft Entra tenant", "A new resource group in the existing subscription", "A new Microsoft Entra tenant", "A new management group"], 0,
 "A subscription is the unit of billing and quotas, and a new one in the same tenant keeps the existing identities (#0). A resource group (#1) shares its subscription's bill and quotas. A new tenant (#2) would need new accounts or guest invitations for every user. A management group (#3) organizes subscriptions for policy and access but has no invoice or quotas of its own.",
 "Separate billing and quotas → separate subscription (same tenant).")
B.q(3, '1.3.5', 1, "Which statement about subscriptions and Microsoft Entra tenants is true?",
 ["A subscription trusts exactly one tenant, and a tenant can have many subscriptions", "A subscription can trust two tenants at the same time", "A tenant can have only one subscription", "A subscription contains one or more tenants"], 0,
 "Each subscription trusts one Microsoft Entra tenant for identity, while one tenant can be trusted by many subscriptions (#0). A subscription cannot trust two tenants at once (#1). A tenant is not limited to one subscription (#2). The relationship is the other way round (#3): tenants hold identities, and subscriptions trust a tenant.",
 "Tenant 1 → many subscriptions; subscription → exactly 1 tenant.")
B.q(3, '1.3.5', 2, "A deployment of 40 VMs in West Europe fails because the subscription has reached its vCPU limit for that VM family in the region. What should you do?",
 ["Request a quota increase for that VM family and region on the subscription's Usage + quotas page", "Create a new resource group and deploy there", "Move the subscription to another management group", "Assign the Contributor role to the deploying user"], 0,
 "vCPU quotas are set per subscription, per region and per VM family, and you raise them with a quota request (#0). A new resource group (#1) shares the subscription's quota. Management groups (#2) do not affect quotas. Permissions (#3) are not the problem; the quota is.",
 "vCPU quotas: per subscription, per region, per VM family → request an increase.")
B.q(3, '1.3.5', 3, "You plan to transfer subscription Sub1 to a different Microsoft Entra tenant. Which two items will you have to fix after the transfer?",
 ["Azure role assignments, because they are deleted", "Key vaults and managed identities, because they are tied to the old tenant", "VM disks, because they are deleted", "Resource IDs, because they all change"], [0, 1],
 "Changing a subscription's directory deletes its Azure role assignments (#0), and key vaults and managed identities are bound to the old tenant, so the vaults' tenant ID must be updated and the identities re-created (#1). VM disks (#2) and other resources are not deleted. The subscription ID stays the same, so resource IDs (#3) do not change.",
 "Changing a subscription's tenant: role assignments gone; fix Key Vault tenant and managed identities.")
B.q(3, '1.3.5', 1, "A team plans to create 1,200 resource groups in one subscription. After a while, creating new resource groups fails. What is the most likely reason?",
 ["A subscription can have at most 980 resource groups", "A subscription can have at most 500 resource groups", "A resource group limit applies per region, not per subscription", "Resource groups can be created only by the Owner role"], 0,
 "A subscription supports up to 980 resource groups (#0), so 1,200 cannot fit. The limit is not 500 (#1). The resource group limit is per subscription (#2), not per region. Contributor can also create resource groups (#3), and permissions would not let some creations succeed first.",
 "Up to 980 resource groups per subscription.")
B.q(3, '1.3.6', 2, "A finance analyst must create and manage budgets and cost views for subscription Sub1. The analyst must not be able to change any resources. Which built-in role should you assign?",
 ["Cost Management Contributor", "Cost Management Reader", "Contributor", "Billing Reader"], 0,
 "Cost Management Contributor (#0) can view costs and manage budgets and exports, with no rights over resources. Cost Management Reader (#1) can only view cost data and cannot create budgets. Contributor (#2) can change every resource. Billing Reader (#3) only reads billing information.",
 "Manage budgets without touching resources → Cost Management Contributor.")
SERIES = "Series: cost control. When monthly spending in subscription Sub1 reaches 80 percent of its 5,000 USD budget, the finance team must get an email, and an Azure Automation runbook must shut down the development VMs."
B.yn(3, '1.3.6', 2, 'd0-cost', SERIES, "You create a budget of 5,000 USD on Sub1 with an alert condition at 80 percent of actual cost, linked to an action group that emails the finance team and runs the runbook.", True,
 "Yes (#0): a budget alert can trigger an action group, and an action group can both send email and start an Automation runbook. No (#1) would apply only if budgets could not call action groups, but they can.",
 "Budget alert → action group → email + runbook. Budgets alone never stop resources.")
B.yn(3, '1.3.6', 1, 'd0-cost', SERIES, "You create a budget of 5,000 USD on Sub1 with an alert condition at 80 percent that sends an email to the finance team.", False,
 "No (#1): the email is sent, but nothing shuts down the development VMs, because a budget never stops resources by itself. Yes (#0) misses the runbook half of the requirement.",
 "Budgets alert; they do not act unless an action group does.")
B.yn(3, '1.3.6', 2, 'd0-cost', SERIES, "You configure Azure Advisor cost recommendations and a digest email to the finance team.", False,
 "No (#1): Advisor recommends ways to save, such as resizing idle VMs, but it does not track spending against a budget threshold or run a runbook. Yes (#0) confuses recommendations with budget alerts.",
 "Advisor = recommendations; budgets = thresholds and alerts.")
B.q(3, '1.3.7', 2, "New subscriptions created in your tenant must automatically be placed under management group MG-Sandbox, so that its policies apply from the start. What should you configure?",
 ["The default management group in the hierarchy settings, set to MG-Sandbox", "A policy assignment at MG-Sandbox with the Modify effect", "A role assignment at the root management group", "A tag named ManagementGroup on each new subscription"], 0,
 "Hierarchy settings let you choose the default management group where new subscriptions land, instead of the root (#0). A policy (#1) cannot move subscriptions between management groups. A role assignment (#2) grants access and does not place subscriptions. A tag (#3) is metadata and has no effect on the hierarchy.",
 "New subscriptions land in the root group unless you set a default management group.")
B.q(3, '1.3.7', 3, "By default, any user in the tenant can create management groups. You must make sure that only users with write permission at the root management group can create new management groups. What should you do?",
 ["Turn on the hierarchy setting that requires authorization to create new management groups", "Assign the Reader role to all users at the root management group", "Apply a ReadOnly lock to the root management group", "Assign an Azure Policy with the Deny effect for management groups"], 0,
 "The hierarchy settings include an option that requires write permission on the root group to create management groups (#0). Assigning Reader (#1) does not remove the default ability to create management groups. Locks (#2) cannot be applied to management groups. Azure Policy (#3) evaluates resources in subscriptions and does not control creating management groups.",
 "Hierarchy settings: default management group + require authorization to create groups.")
B.q(3, '1.3.7', 1, "A policy must apply to every subscription in the tenant, including subscriptions created in the future, with a single assignment. Where should you assign it?",
 ["The tenant root management group", "Each subscription", "A resource group in each subscription", "The Microsoft Entra tenant's properties page"], 0,
 "Every management group and subscription sits under the tenant root group, so one assignment there applies to all of them, now and later (#0). Assigning per subscription (#1) means many assignments and misses new subscriptions. Resource groups (#2) are below subscriptions and would need even more assignments. Azure Policy is not assigned in the tenant's properties (#3).",
 "Tenant-wide policy → root management group.")
B.save()
