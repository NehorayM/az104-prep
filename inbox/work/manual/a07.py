from authlib import Batch
B = Batch(7)
B.q(8, '3.1.1', 1, "An ARM template deploys a storage account, and the deployment pipeline needs the account's primary blob endpoint after the deployment finishes. Which section of the template returns that value?",
 ["outputs", "variables", "parameters", "functions"], 0,
 "The outputs section (#0) returns values, such as an endpoint or a resource ID, after the deployment. Variables (#1) hold values used inside the template and are not returned. Parameters (#2) are inputs supplied at deployment time. The functions section (#3) defines user-defined functions used inside the template.",
 "ARM sections: parameters (in), variables (internal), resources, outputs (out).")
B.q(8, '3.1.2', 2, "You must change an ARM template so that the person deploying it can choose the storage SKU, limited to Standard_LRS or Standard_GRS, with Standard_LRS used when nothing is chosen. What should you add?",
 ["A parameter of type string with allowedValues and a defaultValue, referenced by the storage account's sku name", "A variable with both SKU names, referenced by the storage account's sku name", "An output with allowedValues for the SKU", "A dependsOn element that lists both SKUs"], 0,
 "A parameter (#0) is the input the deployer supplies; allowedValues restricts the choice and defaultValue applies when none is given. A variable (#1) is fixed inside the template and cannot be chosen at deployment. Outputs (#2) return values after deployment and take no input. dependsOn (#3) orders resources and has nothing to do with SKUs.",
 "Let deployers choose from a list → parameter with allowedValues + defaultValue.")
B.q(8, '3.1.3', 2, "In a Bicep file, a virtual machine resource sets its network interface ID by referencing the symbolic name of a network interface declared in the same file. What must you add so that the network interface is created first?",
 ["Nothing, because Bicep adds the dependency automatically from the reference", "A dependsOn property on the virtual machine", "A module for the network interface", "The existing keyword on the network interface"], 0,
 "Bicep detects that the VM references the network interface's symbolic name and creates an implicit dependency (#0). An explicit dependsOn (#1) is needed only when no such reference exists. A module (#2) is for reusing a set of resources from another file and is not required for ordering. The existing keyword (#3) would treat the network interface as already deployed, so it would not be created at all.",
 "Bicep: referencing a symbolic name creates an implicit dependency.")
B.q(8, '3.1.3', 2, "A Bicep file has a parameter that receives a VM administrator password. The value must not be logged or shown in the deployment history. What should you add to the parameter?",
 ["The @secure() decorator", "The @allowed() decorator", "The @description() decorator", "A default value"], 0,
 "@secure() (#0) marks a string or object parameter as secure, so its value is not logged or returned. @allowed() (#1) restricts the values that can be supplied. @description() (#2) only documents the parameter. A default value (#3) for a password would put the secret in the file itself.",
 "Bicep secrets → @secure(); ARM JSON → securestring.")
B.q(8, '3.1.3', 2, "A Bicep file must create a blob container in a storage account that already exists and is not deployed by this file. How should you declare the storage account in the file?",
 ["Declare it as a resource with the existing keyword, then use it as the container's parent", "Declare it as a new resource with the same name, so the deployment overwrites it", "Declare it as a parameter of type object", "Declare it as a module"], 0,
 "The existing keyword (#0) references a deployed resource without redeploying it, so the container can use it as its parent. Redeclaring it as a new resource (#1) makes the deployment manage the account's properties and can change them. A parameter (#2) passes values in; it does not give a resource reference to use as a parent. A module (#3) deploys another Bicep file; it does not reference an existing resource.",
 "Reference something already deployed → resource … existing.")
B.q(8, '3.1.3', 2, "A Bicep file must create one storage account for each name in an array parameter. What should you use?",
 ["A for loop expression on the resource declaration", "A copy element on the resource declaration", "A condition with an if expression", "Several resource declarations, one per name"], 0,
 "Bicep uses a for loop expression (#0) to deploy a resource once per item in an array. The copy element (#1) is the ARM JSON syntax; Bicep uses for loops instead. An if condition (#2) decides whether a resource is deployed, not how many times. Separate declarations (#3) cannot follow an array whose length changes.",
 "Loops: Bicep for expression ↔ ARM JSON copy element.")
B.q(8, '3.1.3', 1, "The same virtual network definition is needed in several Bicep files maintained by different teams. You must define it once and reuse it. What should you use?",
 ["A module that the other Bicep files reference", "A variable in each file", "An output in each file", "The existing keyword in each file"], 0,
 "A module (#0) is a separate Bicep file that other files call with their own parameter values, so the definition lives in one place. A variable (#1) holds a value inside one file. An output (#2) returns values after deployment. The existing keyword (#3) references a deployed resource rather than defining one.",
 "Reuse a set of resources across files → Bicep module.")
B.q(8, '3.1.4', 1, "You received an ARM template as a JSON file and must deploy it from the Azure portal without installing any tools. What should you use?",
 ["Deploy a custom template, and load or paste the template in the editor", "Export template on the target resource group", "The Azure Resource Mover", "The Template specs blade, Export option"], 0,
 "The portal's Deploy a custom template experience (#0) accepts a pasted or uploaded template and deploys it after you fill in the parameters. Export template (#1) produces a template from existing resources rather than deploying one. Resource Mover (#2) moves resources between regions. There is no Template specs export (#3) that deploys a JSON file.",
 "Portal deployment of a template → Deploy a custom template.")
B.q(8, '3.1.5', 2, "You export a template from resource group RG1 in the portal and plan to reuse it to deploy the same resources in other environments. What should you expect?",
 ["Many values are hard-coded and some resource types may not be exported, so you must review it and add parameters", "It is ready to reuse as is, with every value already a parameter", "It contains only the resources deployed in the last 24 hours", "It is exported as a Bicep module with all dependencies removed"], 0,
 "An exported template is a snapshot of the current resources, with most names and settings hard-coded, and some resource types cannot be exported, so it needs review and parameters before reuse (#0). It is not parameterized for you (#1). It includes the resources that exist now, not only recent ones (#2). It is not a ready-made module with dependencies removed (#3).",
 "Exported templates are a starting point: hard-coded values, possible gaps.")
B.q(8, '3.1.5', 2, "Six months ago a team deployed resources to RG2 with a template and parameter values that nobody saved. You need that exact template and the parameter values it used. Where should you get them?",
 ["From the deployment in RG2's Deployments history", "From Export template on RG2", "From the activity log of RG2", "From Azure Advisor"], 0,
 "The resource group's deployment history (#0) keeps the template and the parameters each deployment used, and can export them. Export template on the group (#1) builds a new template from the current state, not the original. The activity log (#2) records operations, not templates. Azure Advisor (#3) gives recommendations.",
 "Original template + parameters → deployment history; current state → Export template.")
B.q(8, '3.1.5', 1, "A team works in Bicep, but a partner can deploy only ARM JSON templates. What should you do to produce the JSON template?",
 ["Build the Bicep file into an ARM template with the Bicep build command", "Decompile the Bicep file", "Export template from the partner's resource group", "Rename the Bicep file with a .json extension"], 0,
 "Bicep build (#0) transpiles a Bicep file into an equivalent ARM JSON template. Decompile (#1) works the other way, converting JSON into Bicep. Exporting from a resource group (#2) describes deployed resources, not this file. Renaming the file (#3) does not change its syntax, so it is not valid JSON.",
 "Bicep → JSON: build. JSON → Bicep: decompile.")
B.q(9, '3.2.1', 1, "A batch rendering job can be interrupted at any time and restarted later. You must run it on VMs at the lowest possible cost. What should you choose when creating the VMs?",
 ["Azure Spot VMs", "Reserved instances for three years", "A dedicated host", "Premium SSD v2 disks"], 0,
 "Spot VMs (#0) use spare capacity at a deep discount and can be evicted, which suits interruptible jobs. A three-year reservation (#1) lowers the price only for steady, long-running use. A dedicated host (#2) costs more because you rent the whole server. Premium SSD v2 (#3) is a disk type, not a way to cut compute cost.",
 "Interruptible workload, lowest cost → Spot VMs.")
B.q(9, '3.2.1', 1, "Your company owns Windows Server licenses with active Software Assurance. You will deploy 20 Windows Server VMs in Azure and must reduce their cost. What should you use?",
 ["Azure Hybrid Benefit", "Azure Spot VMs", "A larger VM size with fewer instances", "Reserved capacity for storage"], 0,
 "Azure Hybrid Benefit (#0) applies existing Windows Server licenses with Software Assurance, so you pay only the base compute rate. Spot VMs (#1) can be evicted, which suits interruptible jobs, not general servers. A larger size (#2) does not use the licenses you already own. Storage reserved capacity (#3) discounts storage, not Windows licensing.",
 "Own Windows Server/SQL licenses with SA → Azure Hybrid Benefit.")
B.q(9, '3.2.1', 2, "You built a generalized Windows image. Teams in three subscriptions and two regions must create VMs from it, and you must manage versions of the image. What should you use?",
 ["An Azure Compute Gallery with image definitions and versions replicated to both regions", "A managed disk snapshot shared with each subscription", "A copy of the VHD in a storage account in each subscription", "The Azure Marketplace"], 0,
 "An Azure Compute Gallery (#0) stores image definitions and versions, replicates them to regions, and can be shared across subscriptions. A snapshot (#1) is a disk copy, not a versioned image source for many teams. Copying VHDs around (#2) works but you would manage every copy and version by hand. The Marketplace (#3) publishes images publicly and is not for internal images.",
 "Share and version custom images across subscriptions/regions → Azure Compute Gallery.")
B.q(9, '3.2.2', 1, "Microsoft recommends a disk encryption option for new VMs instead of Azure Disk Encryption, which is scheduled for retirement. Which option is it?",
 ["Encryption at host", "BitLocker configured manually inside each VM", "Storage account infrastructure encryption", "Customer-managed keys for Azure Files"], 0,
 "Encryption at host (#0) encrypts data on the VM host, including temporary disks and caches, and it is Microsoft's recommended replacement for Azure Disk Encryption. Manual BitLocker (#1) is guest-level encryption that you manage yourself, which is what Azure Disk Encryption automated. Infrastructure encryption (#2) applies to storage accounts, not managed disks. Customer-managed keys for Azure Files (#3) protect file shares, not VM disks.",
 "New VMs: encryption at host (ADE is retiring).")
B.q(9, '3.2.2', 2, "Which two items does encryption at host encrypt, in addition to the server-side encryption that managed disks already have?",
 ["The temporary disk", "The OS and data disk caches", "Blobs in the VM's storage accounts", "Files on Azure file shares mounted in the VM"], [0, 1],
 "Encryption at host encrypts the temporary disk (#0) and the OS and data disk caches (#1) on the VM host, and the data flows encrypted to storage. Blobs in storage accounts (#2) are covered by storage service encryption, not by this VM setting. Mounted Azure file shares (#3) are protected by Azure Files encryption, not by encryption at host.",
 "Encryption at host adds: temp disk + disk caches, encrypted end to end.")
B.q(9, '3.2.2', 3, "VM disks must be encrypted with keys that your company controls, and the temporary disk and disk caches must be encrypted too. What should you configure?",
 ["Enable encryption at host and use a disk encryption set that points to a key in Azure Key Vault", "Enable infrastructure encryption on a storage account", "Use platform-managed keys and enable soft delete on the disks", "Enable encryption at host only, with platform-managed keys"], 0,
 "Encryption at host covers the temporary disk and caches, and a disk encryption set with a customer-managed key in Key Vault gives your company control of the keys (#0). Infrastructure encryption on a storage account (#1) does not apply to managed disks. Platform-managed keys (#2) are controlled by Microsoft, and disks have no soft delete setting. Encryption at host alone with platform-managed keys (#3) does not meet the customer-controlled key requirement.",
 "Customer-controlled disk keys → disk encryption set (Key Vault key).")
B.save()
