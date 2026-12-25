---
title: Compute: choose, move and repair
emoji: 🛠️
summary: Decisions and common failures for VMs, scale sets, containers and App Service.
objs: 3.2.1, 3.2.2, 3.2.3, 3.2.4, 3.2.5, 3.2.6, 3.2.7, 3.3.2, 3.3.3, 3.3.4, 3.4.1, 3.4.2, 3.4.7, 3.4.8
minutes: 14
---

## Choose where to run it

? Full control of the operating system? → A virtual machine
? Many identical VMs that grow with load? → A scale set
? One short job in a container? → Azure Container Instances
? Containers that scale to zero or by events? → Azure Container Apps
? A website from code, with slots and no servers to manage? → App Service

> **AWS bridge:** ACI is close to a single Fargate task. Container Apps is close to App Runner with event scaling. App Service is close to Elastic Beanstalk.

## What needs a stop?

| Change to a VM | Running | Must be deallocated |
|---|---|---|
| Add a tag or an NSG rule | Yes | No |
| Attach a data disk | Yes | No |
| Resize to a size in the same hardware cluster | It restarts | No |
| Resize to a size that is not on the list | No | Yes |
| Add a network interface | No | Yes |
| Turn on encryption at host | No | Yes |
| Move to another availability set | Not possible, create the VM again | |

> **Must know:** Stopped inside the operating system still costs money. Deallocated does not, but the disks and a static public address are still billed.

exercise: ex-g-25

exercise: ex-g-23

Docs: [Sizes for virtual machines](https://learn.microsoft.com/en-us/azure/virtual-machines/sizes/overview)

## Choose the availability

| Failure | Protection | SLA for VMs |
|---|---|---|
| A disk or a host | One VM with Premium SSD | 99.9% |
| A rack, or planned maintenance | Availability set, two or more VMs | 99.95% |
| A datacenter | Two or more zones | 99.99% |
| A region | A second region with Site Recovery | Depends on your design |

A VM is in a zone or in an availability set, and never in both.

exercise: ex-g-26

Docs: [Availability options](https://learn.microsoft.com/en-us/azure/virtual-machines/availability)

## Move a VM

Another group → same region, new resource ID

Another subscription → same tenant, move dependent resources together

Another region → Azure Resource Mover or Site Recovery, with a copy

Another virtual network → create the VM again from its disks

exercise: ex-g-24

> **Exam trap:** Redeploy moves the VM to a new host in the same region. It keeps the disks, and the data on the temporary disk is lost.

## The VM does not answer

VM running → Boot diagnostics → NSG and route → Agent and service

| Symptom | First step |
|---|---|
| The VM does not finish starting | Boot diagnostics, screenshot and serial log |
| The password is lost | Reset password in the portal, which needs the VM agent |
| No network, but the system runs | Serial console |
| Allocation failed | Deallocate and start again, or choose another size or zone |
| The new disk is not visible | Initialize it in the operating system |

## Scale sets

Autoscale needs a minimum, a maximum and a default. The default is used when the metrics are missing. Always create a scale-in rule next to each scale-out rule, and keep a distance between the two thresholds, or the number of VMs goes up and down all the time.

exercise: ex-g-27

> **Must know:** with the upgrade policy Manual, a new image reaches old instances only when you upgrade them.

## Containers

| Question | Container Instances | Container Apps |
|---|---|---|
| Scales by itself | No | Yes, also to zero |
| Splits traffic between versions | No | Yes, with revisions |
| Restart policy | Always, OnFailure or Never | Replicas are kept running for you |
| Best for | One simple job | Web APIs and event processing |

exercise: ex-g-29

exercise: ex-g-30

## App Service

| Need | Lowest tier |
|---|---|
| Custom domain with a free managed certificate | Basic |
| Slots, autoscale | Standard |
| More than 10 instances | Premium |
| Full network isolation in your own environment | Isolated |

- Traffic out of the app to private addresses: VNet integration.
- Private traffic into the app: a private endpoint.
- Filter public callers: access restrictions.
- A swap moves the code and the normal settings. Slot settings, domains and scaling stay.

exercise: ex-g-39

exercise: ex-g-38

Docs: [Deployment slots](https://learn.microsoft.com/en-us/azure/app-service/deploy-staging-slots)

## Check yourself

1. Which change needs the VM to be deallocated?
   - [ ] Attaching a data disk
   - [x] Adding a second network interface
   - [ ] Adding a tag
   - [ ] Changing an NSG rule
2. A VM is shut down from inside Windows. What do you still pay for?
   - [ ] Nothing at all
   - [ ] Only the network interface
   - [x] The compute time
   - [ ] Only the resource group
3. Two VMs must survive a datacenter failure. What do you use?
   - [ ] One proximity placement group
   - [x] Two availability zones
   - [ ] One availability set
   - [ ] Two resource groups
4. A container must run once and stop. Which restart policy is wrong?
   - [ ] Never
   - [ ] Both Never and OnFailure
   - [x] Always
   - [ ] OnFailure
5. Which service splits traffic between two revisions?
   - [x] Azure Container Apps
   - [ ] Azure Container Instances
   - [ ] Azure Container Registry
   - [ ] A scale set in Uniform mode
6. A slot setting is on staging. What happens to it in a swap?
   - [x] It stays with staging
   - [ ] It is copied to both
   - [ ] It moves to production
   - [ ] It is deleted
7. A VM must move to another virtual network. What do you do?
   - [x] Create it again from its disks
   - [ ] Change the network in its settings
   - [ ] Redeploy it from the Help menu
   - [ ] Move it to another resource group
8. A resize fails because the size is not available on the cluster. What do you try?
   - [ ] Delete the data disks
   - [x] Deallocate the VM and resize again
   - [ ] Assign the Owner role
   - [ ] Add a public IP address
9. Autoscale adds and removes VMs every few minutes. What is the best fix?
   - [ ] A smaller minimum
   - [ ] A second load balancer
   - [ ] One rule instead of two
   - [x] A larger gap between the thresholds
10. Which feature lets a web app call a VM on its private address?
   - [ ] A custom domain
   - [ ] An access restriction
   - [ ] A private endpoint for the app
   - [x] VNet integration
11. What does Redeploy do to a VM?
   - [ ] It moves the VM to another region
   - [ ] It restores the last backup
   - [x] It moves the VM to a new host
   - [ ] It creates a second VM
12. What is the lowest App Service tier with deployment slots?
   - [ ] Basic
   - [ ] Free
   - [ ] Premium
   - [x] Standard
