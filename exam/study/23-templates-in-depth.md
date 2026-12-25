---
title: Templates: read, change, deploy
emoji: 🧱
summary: How to read ARM and Bicep files fast, what the deployment modes do, and which errors to expect.
objs: 3.1.1, 3.1.2, 3.1.3, 3.1.4, 3.1.5
minutes: 12
---

## Read a template in one minute

The exam shows a file and asks what it creates. Read in this order.

Parameters → Variables → Resources → Dependencies → Outputs

| ARM JSON | Bicep | Meaning |
|---|---|---|
| parameters | param | Input from the person who deploys |
| variables | var | A helper value |
| resources | resource | What is created |
| outputs | output | A result to return |
| copy | for | A loop |
| condition | if | Create it only when true |
| dependsOn | a reference to the symbolic name | The order |
| linked template | module | Reused code |

> **AWS bridge:** ARM and Bicep are like CloudFormation, and what-if is like a change set. There is no state file to keep, because Azure Resource Manager compares with the real resources.

exercise: ex-iac-03

exercise: ex-iac-06

## What to look for in a question

- **How many?** Look for copy or for, and for the size of the list.
- **Where?** resourceGroup().location means the region of the resource group.
- **Which name?** uniqueString gives the same text for the same input. A second deployment to the same group does not create a second account.
- **Is the secret safe?** A parameter with the secure type is not shown in the history. A normal string is.
- **Which value wins?** The value in the parameter file or on the command line wins over defaultValue.

Docs: [Template structure](https://learn.microsoft.com/en-us/azure/azure-resource-manager/templates/syntax)

## Deployment modes

| Resource in the group | Incremental, the default | Complete |
|---|---|---|
| In the template and new | Created | Created |
| In the template and changed | Updated | Updated |
| Not in the template | Stays | Deleted |

> **Exam trap:** in Incremental mode, a property that you leave out of an existing resource is not always kept. The template describes the whole resource, and the property can go back to its default.

> **Must know:** Complete mode works at the resource group level only. Microsoft recommends deployment stacks as the newer way to manage deletion.

exercise: ex-g-21

Docs: [Deployment modes](https://learn.microsoft.com/en-us/azure/azure-resource-manager/templates/deployment-modes)

## Scopes

| You create | You deploy at |
|---|---|
| Resources in a group | Resource group |
| Resource groups, policy or role assignments on a subscription | Subscription |
| Policy for many subscriptions | Management group |

## Typical errors

| Error | Cause | Fix |
|---|---|---|
| InvalidTemplate | The JSON or an expression is broken | Check brackets, commas and quotes |
| ResourceNotFound during the deployment | A dependency is missing | Add dependsOn, or a reference |
| StorageAccountAlreadyTaken | The name is used somewhere in Azure | Choose a unique name |
| AuthorizationFailed | No write permission at the scope | Assign a role such as Contributor |
| RequestDisallowedByPolicy | A policy with Deny | Change the template to fit the policy |
| SkuNotAvailable | The size is not offered in the region or zone | Choose another size or region |

exercise: ex-iac-01

exercise: ex-iac-02

## From one language to the other

Decompile → JSON to Bicep, a best effort that you review

Build → Bicep to JSON

Export → existing resources to a template

exercise: ex-g-22

The export of a resource group describes the present state. The deployment history keeps the exact template and inputs of an earlier deployment.

> **Exam trap:** an exported template has fixed names and can miss some settings. It is a start and not a finished file.

exercise: ex-iac-04

Docs: [Decompile to Bicep](https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/decompile)

## Check yourself

1. Which section of a template returns values after the deployment?
   - [ ] resources
   - [ ] parameters
   - [x] outputs
   - [ ] variables
2. What does Bicep use in place of the JSON element copy?
   - [ ] The keyword existing
   - [x] A for loop
   - [ ] A second module
   - [ ] A longer parameter file
3. A template in Complete mode leaves out a VM that is in the group. What happens?
   - [ ] The deployment always fails
   - [x] The VM is deleted
   - [ ] The VM stays as it is
   - [ ] The VM is deallocated
4. You want to see the changes before a deployment. What do you run?
   - [x] What-if
   - [ ] Export
   - [ ] Decompile
   - [ ] Validate the resource group's tags
5. A value is in the parameter file and in defaultValue. Which one is used?
   - [ ] The longer of the two
   - [ ] The one in defaultValue
   - [ ] Neither, because it is a conflict
   - [x] The one in the parameter file
6. Two resources depend on each other in order, and Bicep code refers to the symbolic name. What else do you need?
   - [x] Nothing
   - [ ] An output for each one
   - [ ] Complete mode
   - [ ] A second deployment
7. A deployment fails with RequestDisallowedByPolicy. What is the cause?
   - [ ] A missing template bracket
   - [x] A policy with the Deny effect
   - [ ] A full resource group
   - [ ] A stopped VM
8. At which scope do you deploy a file that creates a resource group?
   - [ ] Resource group
   - [ ] Resource
   - [x] Subscription
   - [ ] Region
9. How do you keep a password out of the deployment history?
   - [ ] A comment
   - [ ] A variable
   - [x] A secure parameter
   - [ ] An output
10. Which command turns JSON into Bicep?
   - [ ] Build
   - [ ] Publish
   - [ ] What-if
   - [x] Decompile
11. You deploy the same template twice to one group, with a name from uniqueString(resourceGroup().id). How many storage accounts exist?
   - [ ] Two
   - [ ] None, because the second one fails
   - [ ] One for each region
   - [x] One
12. Where do you find the inputs of last month's deployment?
   - [x] In the deployment history of the group
   - [ ] In Cost analysis
   - [ ] In the exported template
   - [ ] In the tags of the group
