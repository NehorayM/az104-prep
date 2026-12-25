---
title: Network problems, step by step
emoji: 🩺
summary: A fixed order for finding why a connection fails, with the tool for each step.
objs: 4.1.2, 4.1.4, 4.1.5, 4.2.2, 4.2.5, 4.3.3
minutes: 14
---

## One order for every problem

Most network questions describe a symptom and ask for the cause or for the next step. Work in the same order each time, from the name to the application.

Name → Route → Security rule → Peering or gateway → Load balancer → Application

| Step | Question | Tool |
|---|---|---|
| 1. Name | Does the name give the right address? | nslookup on the VM, private DNS zone links |
| 2. Route | Where does the next hop lead? | Next hop, effective routes |
| 3. Security rule | Does an NSG block the packet? | IP flow verify, effective security rules |
| 4. Path | Are the networks connected? | Peering state, gateway settings |
| 5. Balancer | Is the backend healthy? | Health probe status metric |
| 6. Application | Does it listen on the port? | Connection troubleshoot, a test inside the VM |

> **Must know:** Connection troubleshoot tests the whole path once. Connection monitor tests it all the time.

> **AWS bridge:** IP flow verify and Next hop together do what Reachability Analyzer does. An NSG can deny, and a Security Group cannot.

## Read the symptom

| Symptom | Likely cause | Check |
|---|---|---|
| Timeout | A rule or a route drops the packet | IP flow verify, then Next hop |
| Connection refused | The packet arrived, but nothing listens on the port | The service in the VM |
| The name gives a public address, and a private one is expected | The private zone is not linked to the VNet | Virtual network links |
| It works from one network and not from another | Peering is missing, or it is not transitive | Peerings on both sides |
| It works by address and not by name | DNS | The VNet's DNS servers and the zone |
| The site is down only through the balancer | The probe fails | The probe's port and path |

> **Exam trap:** "refused" is good news about the network. NSGs drop packets without an answer, so a blocked port gives a timeout.

## Routes

Azure picks the route with the longest matching prefix. If two routes have the same prefix, the order is: user-defined, then BGP, then system.

- A route table works only after you associate it with a subnet.
- A next hop of the type Virtual appliance needs IP forwarding on the appliance's network interface, and also inside its operating system.
- The next hop None drops the traffic.
- Traffic can go one way through a firewall and come back another way. A stateful firewall then drops it, so both subnets need a route.

exercise: ex-net-04

exercise: ex-g-43

## Peering

Both sides must show Connected. Peering is not transitive, so two spokes do not see each other through a hub. They need their own peering, or routes through an appliance with forwarded traffic allowed.

| Setting | Side | What it does |
|---|---|---|
| Allow gateway transit | Hub | Shares the hub's VPN gateway |
| Use remote gateways | Spoke | Uses the gateway of the hub |
| Allow forwarded traffic | The receiving side | Accepts packets that did not start in the peered network |

exercise: ex-net-01

Docs: [Virtual network peering](https://learn.microsoft.com/en-us/azure/virtual-network/virtual-network-peering-overview)

## Security rules on two levels

Inbound traffic passes the NSG of the subnet, and then the NSG of the network interface. Outbound traffic goes the other way. Both must allow it. In each NSG the lowest priority number is checked first, and the first match decides.

exercise: ex-net-02

exercise: ex-g-45

> **Exam trap:** the default rules allow all traffic inside the virtual network. If the task says "only the web tier", you must add a deny rule below your allow rule.

## Private endpoints and DNS

Most private endpoint problems are DNS problems. The public name of the service becomes an alias for a name in a privatelink zone. That zone must be linked to the network from which you ask.

- From on-premises, your DNS server must forward the question to Azure, for example to an Azure DNS Private Resolver.
- Each sub-resource, such as blob or file, has its own endpoint and its own zone.
- Public access stays open until you turn it off.

exercise: ex-g-48

Docs: [Private endpoint DNS](https://learn.microsoft.com/en-us/azure/private-link/private-endpoint-dns)

## Load balancer

When all backends are down, look at the probe first. It comes from 168.63.129.16, and the service tag AzureLoadBalancer covers it.

- An HTTP probe accepts only status 200. A redirect or a sign-in page counts as a failure.
- A Standard load balancer is closed until an NSG allows the client traffic.
- VMs behind an internal Standard load balancer have no outbound internet access without a NAT gateway or another explicit method.

exercise: ex-g-51

Docs: [Health probes](https://learn.microsoft.com/en-us/azure/load-balancer/load-balancer-custom-probe-overview)

> **Must know:** the exam often gives two correct tools. Choose the one that answers the exact question: rules, route, whole path, or packets.

## Check yourself

1. A client gets "connection refused" from a VM. What does this tell you?
   - [ ] An NSG dropped the packet on the subnet
   - [x] The packet reached the VM
   - [ ] The private DNS zone is not linked
   - [ ] The route table has no route for it
2. Which tool names the security rule that blocks a packet?
   - [ ] Packet capture
   - [ ] Next hop
   - [ ] Connection monitor
   - [x] IP flow verify
3. A route table was created with the right route, but nothing changed. What was forgotten?
   - [ ] Creating a private DNS zone
   - [ ] Restarting all the VMs in the network
   - [x] Associating it with the subnet
   - [ ] Adding a tag with the network name
4. Two routes have the same prefix. Which one is used?
   - [x] The user-defined one
   - [ ] The system one, because Azure made it
   - [ ] The BGP one, because it is dynamic
   - [ ] Both, with the traffic shared
5. A spoke must use the VPN gateway of the hub. What is set on the spoke side of the peering?
   - [ ] A NAT gateway on every subnet
   - [ ] A second VPN gateway
   - [x] Use remote gateways
   - [ ] Allow gateway transit
6. A VM resolves a storage account to a public address, and a private endpoint exists. What do you check?
   - [ ] The region of the resource group
   - [x] The link between the private zone and the VNet
   - [ ] The access tier of the storage account
   - [ ] The size of the VM and its disks
7. An HTTP probe gets a redirect with status 302. How is the VM marked?
   - [x] Down
   - [ ] Unknown, until the next hour
   - [ ] Up, but with a lower share of traffic
   - [ ] Up, because the VM gave an answer
8. Traffic goes to a firewall VM by a route and disappears. Which Azure setting on its network interface is missing?
   - [x] IP forwarding
   - [ ] A public IP address
   - [ ] Accelerated networking
   - [ ] A second private address
9. Inbound traffic meets two NSGs. In which order?
   - [ ] Only the one that was created last
   - [ ] Network interface, then subnet
   - [x] Subnet, then network interface
   - [ ] Only the one with the lower priority number
10. You must know every minute whether a branch can reach a VM. Which tool fits?
   - [ ] Next hop
   - [ ] IP flow verify
   - [ ] Effective routes
   - [x] Connection monitor
11. Which service tag must be allowed for the health probe of a load balancer?
   - [ ] VirtualNetwork, with a public address
   - [x] AzureLoadBalancer
   - [ ] Internet
   - [ ] AzureTrafficManager
12. Spoke A and spoke B are both peered with the hub. Can they talk to each other with no other setting?
   - [ ] Yes, the hub forwards everything
   - [ ] Yes, if they are in one region
   - [ ] No, because spokes cannot have peerings
   - [x] No, peering is not transitive
