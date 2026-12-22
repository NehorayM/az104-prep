---
title: ARM templates & Bicep
emoji: 📐
summary: Read, change, deploy and export infrastructure as code. Template sections, Bicep keywords, deployment scopes and modes, what-if, export and conversion.
sections: ARM & Bicep
---

## How Azure Resource Manager deploys

Every change to Azure resources, from the portal, the CLI, PowerShell or a template, goes through **Azure Resource Manager**. A template describes the resources you want, and Resource Manager works out the calls, creating resources in parallel unless one depends on another.

Two languages describe the same thing. **ARM templates** are JSON. **Bicep** is a shorter language that compiles (transpiles) to an ARM JSON template; anything you can do in one you can do in the other. On the exam you read and change them, so you must recognise the parts by name. This chapter names them in tables rather than showing code.

| | ARM template (JSON) | Bicep |
|---|---|---|
| File | .json | .bicep |
| Inputs | parameters section | param keyword |
| Internal values | variables section | var keyword |
| Resources | resources array | resource keyword with a symbolic name |
| Return values | outputs section | output keyword |
| Order | dependsOn, written by you | Mostly implicit, from references |
| Loops | copy element | for expression |
| Conditions | condition property | if expression |
| Reuse | Linked or nested templates | Modules |
| Secrets | securestring / secureObject type | @secure() decorator |

> **Must know:** Bicep compiles to ARM JSON; they are two views of the same deployment engine.

> **Exam trap:** in Bicep you rarely write dependsOn, because referencing another resource's symbolic name creates the dependency.

## Reading an ARM template

An ARM template has these top-level sections:

| Section | Purpose | Example of what it holds |
|---|---|---|
| $schema | Template language version | The deployment template schema URL |
| contentVersion | Your version number | 1.0.0.0 |
| parameters | Values supplied at deployment | Admin user name, VM size, environment |
| variables | Values computed inside the template | A disk SKU chosen from the environment |
| functions | User-defined functions | Rarely used |
| resources | The resources to deploy | Type, apiVersion, name, location, sku, properties |
| outputs | Values returned after deployment | An endpoint or a resource ID |

Inside a resource, **type** and **apiVersion** identify the resource kind (such as Microsoft.Storage/storageAccounts), **location** is often set with the function resourceGroup().location (the region of the target resource group, not of your computer), and **sku** holds tier or redundancy, such as Standard_LRS versus Standard_ZRS.

Functions you should recognise by name:

| Function | Returns |
|---|---|
| resourceGroup().location | The target resource group's region |
| uniqueString | A deterministic hash, used for globally unique names |
| concat / format | Joined strings |
| parameters / variables | The value of a parameter or variable |
| resourceId | The ID of a resource, used in references and dependsOn |
| copyIndex | The current loop index, starting at 0 (offset with copyIndex(1)) |

> **Must know:** copyIndex starts at 0, so three copies named with it are 0, 1 and 2.

> **Exam trap:** redundancy is changed in sku.name (Standard_LRS to Standard_ZRS), not in kind or location.

## Changing a template or a Bicep file

| Requirement | Change |
|---|---|
| Let the deployer choose a value from a list | Parameter with allowedValues and a defaultValue |
| Hide a password from the deployment history | securestring type (JSON) or @secure() (Bicep); better, a Key Vault reference in the parameter file |
| Compute a value from a parameter | A variable |
| Deploy a resource only sometimes | condition (JSON) or if (Bicep) |
| Deploy N copies | copy element (JSON) or for expression (Bicep) |
| Create B after A | dependsOn (JSON); a reference to A's symbolic name (Bicep) |
| Use a resource that already exists | existing keyword (Bicep), or a reference by resourceId |
| Share a definition across files | Module (Bicep) or linked template (JSON) |
| Return a value | outputs / output |

A parameter value outside allowedValues fails **validation**, before any resource is created. A resource whose condition is false is simply skipped; the deployment still succeeds. A parameter with a default value is not prompted for.

For a Key Vault reference in a parameter file, the vault needs **Azure Resource Manager for template deployment** access enabled.

> **Must know:** never put secrets in variables or outputs; outputs are stored in the deployment history.

> **Exam trap:** the existing keyword means "already deployed, do not create". Using it on a resource that the file must create means it is never created.

## Deploying: scopes, modes and what-if

A deployment targets a **scope**. The scope decides which command you use and what the template can create.

| Scope | Can create | CLI / PowerShell (names) |
|---|---|---|
| Resource group | Resources in that group | az deployment group create / New-AzResourceGroupDeployment |
| Subscription | Resource groups, policy and role assignments | az deployment sub create / New-AzSubscriptionDeployment |
| Management group | Policies, role assignments, subscriptions | az deployment mg create / New-AzManagementGroupDeployment |
| Tenant | Management groups and tenant-level resources | az deployment tenant create / New-AzTenantDeployment |

For a resource group deployment, the **mode** matters:

| Mode | Resources in the group but not in the template |
|---|---|
| Incremental (default) | Left unchanged |
| Complete | Deleted |

Microsoft now recommends deployment stacks over Complete mode, but the behaviour is still tested. **What-if** previews which resources would be created, changed or deleted, without deploying. In the portal, **Deploy a custom template** lets you paste or upload a template and fill in the parameters. The CLI deploys Bicep files directly, compiling them for you.

? Template must create a resource group, then resources in it → subscription-scope deployment
? See changes before deploying to production → what-if
? Remove resources that are not in the template → Complete mode (with care)
? Paste a template in the portal → Deploy a custom template

> **Must know:** Incremental is the default mode; Complete deletes what the template does not list.

> **Exam trap:** a resource group cannot be created from a resource-group-scope deployment.

## Exporting and converting

| Source | What you get | Watch out for |
|---|---|---|
| Export template on a resource group or resource | A template of the current state | Hard-coded values, few parameters; some resource types not exported |
| Deployment history (resource group → Deployments) | The exact template and parameters that were deployed | Only for resources deployed by templates |
| Bicep decompile | Bicep from an ARM JSON template | Review the result; names may need tidying |
| Bicep build | ARM JSON from a Bicep file | For tools that accept only JSON |

The portal's export can also produce Bicep directly. An exported template is a starting point to clean up, not a finished reusable template.

> **Must know:** the original template and its parameters come from the deployment history; the current state comes from Export template.

> **Exam trap:** decompile goes JSON to Bicep; build goes Bicep to JSON. Swapping them is the classic wrong option.

## Check yourself

1. A Complete-mode deployment targets a resource group with three VMs, and the template lists two. What happens?
   - [ ] All three VMs stay
   - [x] The VM that is not in the template is deleted
   - [ ] Validation fails
   - [ ] The third VM is stopped and deallocated but kept in the group
2. A template uses copyIndex() in a copy loop with count 3 to name network interfaces nic-N. Which names are created?
   - [ ] nic-1, nic-2, nic-3
   - [x] nic-0, nic-1, nic-2
   - [ ] nic-3 only
   - [ ] nic-0 to nic-3
3. A partner can deploy only ARM JSON, and your team writes Bicep. What do you run?
   - [x] Bicep build
   - [ ] Bicep decompile
   - [ ] Export template
   - [ ] What-if
4. Which deployment mode is used when you do not choose one?
   - [ ] Complete
   - [ ] What-if
   - [ ] Validate
   - [x] Incremental
5. A resource group holds a VM that is not in the template. You deploy in complete mode. What happens to the VM?
   - [x] It is deleted
   - [ ] It is kept
   - [ ] It is stopped
   - [ ] It is moved
6. How do you preview what a deployment will change before you run it?
   - [ ] Export the template
   - [x] Run a what-if operation
   - [ ] Deploy in complete mode
   - [ ] Add a lock
7. Which template section takes values from the person who deploys it?
   - [ ] Variables
   - [ ] Outputs
   - [x] Parameters
   - [ ] Resources
8. Which template property makes one resource deploy only after another exists?
   - [ ] condition
   - [ ] copy
   - [ ] outputs
   - [x] dependsOn
9. What happens to a Bicep file when you deploy it?
   - [x] It is converted to an ARM JSON template
   - [ ] It runs as a script on a VM
   - [ ] It is stored in Key Vault
   - [ ] It is compiled into an Azure Policy definition assigned to the group
10. You have an ARM JSON template and want a Bicep file. Which Bicep command?
   - [ ] build
   - [x] decompile
   - [ ] lint
   - [ ] publish
11. A template must create resource groups. At which scope do you deploy it?
   - [ ] Resource group
   - [ ] Management group only
   - [x] Subscription
   - [ ] Tenant only
12. A template needs an admin password without putting it in the parameter file as text. What do you use?
   - [ ] A string parameter whose default value holds the password, with the parameter file left empty
   - [ ] A variable
   - [ ] An output
   - [x] A secure string parameter that references a Key Vault secret
