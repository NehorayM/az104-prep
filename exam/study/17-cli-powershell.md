---
title: Azure CLI and PowerShell
emoji: ⌨️
summary: Read, complete and repair the commands the exam shows you.
objs: 1.2.2, 3.2.1, 3.1.4
minutes: 8
---

## Two tools, one Azure

Both call Azure Resource Manager, so permissions and results are the same. As an AWS user, read `az` like the AWS CLI. PowerShell uses Verb-Noun cmdlets and returns objects, not text.

| Task | Azure CLI | Azure PowerShell |
|---|---|---|
| Sign in | az login | Connect-AzAccount |
| Choose a subscription | az account set --subscription NAME | Set-AzContext -Subscription NAME |
| Resource group | az group create -n rg1 -l westeurope | New-AzResourceGroup -Name rg1 -Location westeurope |
| List VMs | az vm list -g rg1 | Get-AzVM -ResourceGroupName rg1 |
| Stop billing a VM | az vm deallocate -g rg1 -n vm1 | Stop-AzVM -ResourceGroupName rg1 -Name vm1 |
| Assign a role | az role assignment create | New-AzRoleAssignment |
| Deploy a template | az deployment group create | New-AzResourceGroupDeployment |

> **Must know:** `az vm stop` keeps the VM allocated and billed. `az vm deallocate` releases it. `Stop-AzVM` deallocates by default.

Users and groups belong to Microsoft Entra ID. Manage them with Microsoft Graph PowerShell (New-MgUser, New-MgGroup) or `az ad`. The AzureAD and MSOnline modules are retired.

## Reading output

`--output table` makes output readable. `--query` filters it with a JMESPath expression: `az vm list --query "[].name" -o tsv` prints only names. In PowerShell, pipe to `Select-Object Name, Location` or filter with `Where-Object`.

## When a command fails

? AuthorizationFailed → your role does not include the action at that scope
? ResourceGroupNotFound → wrong subscription context or name
? A name is already taken → some names, such as storage accounts, are unique across Azure
? Unrecognized argument → check the parameter spelling with --help or Get-Help

> **Exam trap:** the right command in the wrong subscription. Check the context first.

## Check yourself

1. Which command makes compute billing stop for a VM?
   - [ ] az vm stop
   - [x] az vm deallocate
   - [ ] az vm restart
   - [ ] az vm redeploy
2. Which cmdlet changes the subscription you work in?
   - [x] Set-AzContext
   - [ ] Connect-AzAccount
   - [ ] Get-AzSubscription
   - [ ] New-AzSubscription
3. Which command creates a resource group?
   - [ ] az resource create
   - [ ] az deployment create
   - [ ] az account create
   - [x] az group create
4. You need only the VM names from az vm list. What do you add?
   - [ ] --filter name --only-values
   - [ ] --output names --no-headers
   - [x] --query "[].name" -o tsv
   - [ ] --select name --format list
5. Which module manages Microsoft Entra users in PowerShell today?
   - [ ] The retired AzureAD PowerShell module
   - [x] Microsoft Graph PowerShell
   - [ ] The MSOnline module
   - [ ] The Az.Compute module
6. Which cmdlet deploys a template to a resource group?
   - [x] New-AzResourceGroupDeployment
   - [ ] New-AzResourceGroup
   - [ ] New-AzDeploymentStack
   - [ ] Set-AzResourceGroup
7. A command returns AuthorizationFailed. What is the likely cause?
   - [ ] The CLI version is out of date
   - [ ] The resource is in another region
   - [ ] The output format is not supported
   - [x] Your role lacks the action there
8. Which command grants a role at a scope?
   - [ ] az role definition create
   - [ ] az ad group member add
   - [x] az role assignment create
   - [ ] az policy assignment create
9. What does Get-AzVM return?
   - [ ] Plain text lines only
   - [x] Objects with properties
   - [ ] A JSON file on disk
   - [ ] An ARM template
10. Which is the CLI command to sign in?
   - [x] az login
   - [ ] az connect
   - [ ] az signin
   - [ ] az account login
11. Which storage detail must be unique across Azure?
   - [ ] The blob container name
   - [ ] The resource group name
   - [ ] The file share name
   - [x] The storage account name
12. You want to filter PowerShell output by location. What do you pipe to?
   - [ ] Select-String
   - [ ] Format-Table
   - [x] Where-Object
   - [ ] Out-Host
