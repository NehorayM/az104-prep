---
title: NSGs, Bastion & endpoints
emoji: 🧱
summary: Network security groups and application security groups, how rules are evaluated, Azure Bastion, and service endpoints versus private endpoints.
sections: NSG & Bastion, Endpoints
---

## Network security groups

An NSG is a list of rules that allow or deny traffic. It is **stateful**: if a flow is allowed in one direction, its replies are allowed automatically. You associate an NSG with a **subnet**, a **network interface**, or both.

Each rule has a priority, source, source port, destination, destination port, protocol and action. Custom rules use priorities **100 to 4096**; the lowest number that matches wins and processing stops.

| Default rule | Direction | Priority | Action |
|---|---|---|---|
| AllowVNetInBound | Inbound | 65000 | Allow traffic from the VNet (and peered, connected networks) |
| AllowAzureLoadBalancerInBound | Inbound | 65001 | Allow load balancer health probes |
| DenyAllInBound | Inbound | 65500 | Deny |
| AllowVnetOutBound | Outbound | 65000 | Allow to the VNet |
| AllowInternetOutBound | Outbound | 65001 | Allow to the internet |
| DenyAllOutBound | Outbound | 65500 | Deny |

Sources and destinations can be IP addresses or ranges, **service tags** (named groups of Microsoft addresses such as Internet, VirtualNetwork, AzureLoadBalancer, Storage, Sql) or **application security groups**.

> **Must know:** default rules cannot be deleted, but custom rules with lower numbers override them.

> **Exam trap:** a broad custom deny with a low number also blocks load balancer health probes; allow the AzureLoadBalancer tag above it.

## Evaluating effective rules

When both a subnet NSG and a NIC NSG exist, traffic must be allowed by both.

| Direction | Order |
|---|---|
| Inbound | Subnet NSG first, then NIC NSG |
| Outbound | NIC NSG first, then subnet NSG |

A subnet NSG filters traffic between VMs in the same subnet too. A NIC NSG with only default rules denies internet traffic even when the subnet NSG allows it.

Internet → Subnet NSG (must allow) → NIC NSG (must allow) → VM

To see the combined result, open **Effective security rules** on the NIC, or use Network Watcher **IP flow verify** to test one packet and see the deciding rule.

? Subnet allows RDP, NIC NSG has only defaults → denied
? NIC denies 443 outbound, subnet allows all → denied (NIC first outbound)
? Two allow rules and a deny, which wins → the lowest priority number that matches

> **Must know:** both NSGs must allow; inbound checks the subnet first, outbound checks the NIC first.

> **Exam trap:** "more specific" does not matter in NSGs; only the priority number does.

## Application security groups

An **application security group (ASG)** groups NICs by role (web, app, database). NSG rules then use ASGs as sources and destinations, so rules keep working as VMs are added or removed, with no IP addresses to maintain. All NICs in an ASG must be in the same VNet, and an ASG is used inside NSG rules, not on its own.

| Rule | Source | Destination | Port |
|---|---|---|---|
| Web from internet | Internet | AsgWeb | 443 |
| App from web | AsgWeb | AsgApp | 8080 |
| Database from app | AsgApp | AsgDb | 1433 |

> **Must know:** ASGs replace IP addresses in NSG rules with workload roles.

> **Exam trap:** NICs from two different VNets cannot join the same ASG.

## Azure Bastion

Bastion gives RDP and SSH to VMs over TLS from the Azure portal (or a native client), reaching VMs on their private IPs. VMs need no public IP and no open management ports.

| SKU | Highlights |
|---|---|
| Developer | Free, shared; one connection at a time; no dedicated subnet; basic portal connectivity |
| Basic | Dedicated deployment in AzureBastionSubnet; connects to VMs in the VNet and peered VNets |
| Standard | Adds native client support, shareable links, IP-based connection, custom ports, scaling |
| Premium | Adds session recording and private-only deployment |

Dedicated SKUs need a subnet named **AzureBastionSubnet** of at least **/26** and a Standard public IP (except private-only Premium). One Bastion in a hub can serve VMs in peered spokes.

> **Must know:** native client and shareable links need Standard or higher.

> **Exam trap:** a public IP on each VM with a tight NSG is still not "no public IP"; the answer is Bastion.

## Service endpoints

A **service endpoint** is a subnet setting, per service (Microsoft.Storage, Microsoft.Sql, Microsoft.KeyVault and others). Traffic from the subnet to that service travels the Azure backbone and arrives with the subnet's identity, so the PaaS resource can allow the subnet with a **virtual network rule**. The resource keeps its **public endpoint**.

| Fact | Detail |
|---|---|
| Configured on | The subnet, per service |
| Source seen by the service | The VM's private address and VNet identity |
| Cost | No extra charge |
| On-premises clients | Not supported |
| Limit to specific storage accounts | Service endpoint policy |

When you enable a service endpoint, the source address changes from the public one to the private one, so firewall rules based on your public IP stop matching for that traffic; add the virtual network rule first.

> **Must know:** service endpoints are free and keep the public endpoint; they work only for Azure subnets.

> **Exam trap:** a service endpoint does not give the PaaS resource a private IP.

## Private endpoints

A **private endpoint** is a network interface with a **private IP from your subnet**, connected to one PaaS resource through **Private Link**. Clients in the VNet, in peered VNets and on premises (over VPN or ExpressRoute) reach the resource privately, and you can disable its public network access completely.

DNS is the part that breaks. The resource name must resolve to the private IP, which needs a **private DNS zone** such as privatelink.blob.core.windows.net linked to each VNet that resolves it, or DNS forwarding (for example to an inbound endpoint of Azure DNS Private Resolver) for on-premises clients.

| | Service endpoint | Private endpoint |
|---|---|---|
| Address of the service | Public | Private IP in your subnet |
| Public access can be disabled | No | Yes |
| Works from on-premises | No | Yes |
| Works from peered VNets | No (per subnet) | Yes |
| DNS changes | None | Private DNS zone or forwarding |
| Cost | Free | Hourly plus per GB |
| Granularity | Whole service type in the region | One resource and sub-resource (blob, file, …) |

? Private IP, on-premises access, public access off → private endpoint + private DNS
? Limit a database to one subnet at no cost, public endpoint OK → service endpoint + VNet rule
? Name still resolves to a public IP → link the private DNS zone to that VNet

> **Must know:** one private endpoint per sub-resource; blob and file need two.

> **Exam trap:** a private endpoint without the matching private DNS zone link still resolves to the public address.

## Azure Firewall, NVAs and the web application firewall

NSGs filter by address, port and protocol at each subnet or NIC. Central inspection and filtering by name need a firewall that traffic is routed through.

| Service | Layer | Use it for |
|---|---|---|
| NSG | 3–4 | Allow/deny by IP, port, protocol, service tag, ASG; free |
| Azure Firewall | 3–7 | Managed, stateful central firewall: network rules, application rules by FQDN, DNAT, threat intelligence |
| Network virtual appliance (NVA) | Any | A third-party firewall VM; needs UDRs, IP forwarding, and an internal load balancer with HA ports for high availability |
| Web application firewall (WAF) | 7 | Protects HTTP apps from attacks such as SQL injection; runs on Application Gateway or Front Door |

Azure Firewall lives in a subnet named **AzureFirewallSubnet**. Spoke route tables send 0.0.0.0/0 and the other spokes' prefixes to the firewall's private IP (next hop virtual appliance).

> **Must know:** allow outbound traffic only to specific domain names (FQDNs) → Azure Firewall application rules, not NSGs.

> **Exam trap:** an NSG cannot inspect HTTP or block SQL injection; that is a WAF.

## Check yourself

1. The subnet NSG allows inbound TCP 3389 from the internet, and the NIC NSG has only default rules. What happens to an RDP attempt from home?
   - [x] It is blocked by the NIC NSG
   - [ ] It succeeds because the subnet is evaluated first
   - [ ] It succeeds because of AllowVNetInBound
   - [ ] It is blocked by the subnet NSG
2. On-premises servers must reach a storage account over a private IP, and public access must be disabled. What do you deploy?
   - [ ] A service endpoint
   - [x] A private endpoint with private DNS for on-premises resolution
   - [ ] A storage account firewall rule that lists the public IP ranges of your on-premises network
   - [ ] A NAT gateway
3. Admins want to use the native RDP client through Bastion. What is the minimum SKU?
   - [ ] Developer
   - [ ] Basic
   - [x] Standard
   - [ ] Any SKU
4. Two NSG rules match the same traffic. Which one applies?
   - [ ] The newest rule
   - [ ] The deny rule
   - [ ] The rule with the highest number
   - [x] The rule with the lowest priority number
5. A new NSG has no custom rules. What happens to inbound traffic from the internet?
   - [x] It is denied by the default DenyAllInBound rule
   - [ ] It is allowed
   - [ ] Only port 443 is allowed
   - [ ] Only port 22 is allowed, so that an administrator can sign in
6. A subnet NSG allows port 80, but the NIC NSG has no rule for it. Does inbound port 80 reach the VM?
   - [ ] Yes, the subnet NSG wins
   - [x] No, both NSGs must allow it
   - [ ] Yes, NIC NSGs are ignored
   - [ ] Only from the same VNet
7. You want NSG rules that say web servers can reach database servers, without listing IPs. What do you use?
   - [ ] Service tags only
   - [ ] Route tables
   - [x] Application security groups
   - [ ] Resource locks
8. What must the subnet for Azure Bastion be called?
   - [ ] BastionSubnet
   - [ ] GatewaySubnet
   - [ ] AzureFirewallSubnet
   - [x] AzureBastionSubnet
9. What does a private endpoint give a storage account that a service endpoint does not?
   - [x] A private IP address in your virtual network
   - [ ] Faster disks
   - [ ] Free outbound data transfer for all traffic to the account
   - [ ] A public IP
10. After you add a private endpoint for a blob account, which DNS zone should resolve it to the private IP?
   - [ ] blob.core.windows.net in a public zone
   - [x] privatelink.blob.core.windows.net in a private DNS zone
   - [ ] azurewebsites.net
   - [ ] A public DNS zone named blob.core.windows.net that holds the private address
11. Where can you run a web application firewall?
   - [ ] On an NSG
   - [ ] On a route table that sends web traffic to the internet
   - [x] On Application Gateway or Azure Front Door
   - [ ] On a NAT gateway
12. Which tool tells you which NSG rule allows or denies a packet to a VM?
   - [ ] Connection monitor
   - [ ] Azure Advisor
   - [ ] Next hop
   - [x] IP flow verify
