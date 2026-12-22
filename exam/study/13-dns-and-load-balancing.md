---
title: Azure DNS & load balancing
emoji: 🔀
summary: Public and private DNS zones, delegation and alias records, then Azure Load Balancer components, SKUs, rules and how to troubleshoot it.
sections: Azure DNS, Load Balancer
---

## Public DNS zones

Azure DNS hosts your domain's records on Azure's name servers. You create a **public DNS zone** named after the domain, add **record sets**, and then **delegate** the domain at your registrar by replacing its name servers with the four that Azure assigned to the zone. Azure DNS hosts zones; buying the domain is done at a registrar (or through App Service domains).

| Record | Points a name to |
|---|---|
| A / AAAA | An IPv4 / IPv6 address |
| CNAME | Another name (not allowed at the zone apex) |
| MX | Mail servers |
| TXT | Text, such as domain verification |
| NS | Name servers; delegates a child zone |
| SOA | Zone authority (created automatically) |
| Alias record set | An Azure resource, updated when its address changes |

An **alias record** is an A, AAAA or CNAME record set that points to an Azure resource instead of a fixed value: a public IP, a Traffic Manager profile, a Front Door endpoint or another record set in the same zone. It works at the apex and follows the resource if its IP changes.

To hand a subdomain such as dev.contoso.com to another team, create a zone named dev.contoso.com and add an **NS** record set named dev in the parent zone that lists the child zone's name servers.

> **Must know:** delegation = update the name servers at the registrar to Azure's; subdomain delegation = NS records in the parent zone.

> **Exam trap:** a CNAME cannot be at the apex; for the root domain pointing at an Azure public IP, use an alias A record.

## Private DNS zones

A **private DNS zone** resolves names only inside the virtual networks linked to it. Each **virtual network link** can enable **auto-registration**, which creates and removes A records for VMs in that VNet automatically.

| Rule | Detail |
|---|---|
| Resolution | Only VNets with a link to the zone resolve its names |
| Auto-registration | A VNet can be a registration network for only one private zone |
| Resolution-only links | A VNet can link to many zones |
| Peering | Does not share resolution; link the zone to each VNet |
| Private endpoints | Use zones such as privatelink.blob.core.windows.net |

Azure-provided DNS (the address 168.63.129.16) resolves names within one VNet. For on-premises clients to resolve private zones, forward their queries to an **inbound endpoint** of **Azure DNS Private Resolver** in a linked VNet; for Azure VMs to resolve on-premises names, use its **outbound endpoint** with forwarding rules.

? New VMs automatically get DNS records → VNet link with auto-registration
? Peered VNet cannot resolve the zone's names → add a resolution link for that VNet
? On-premises must resolve a private endpoint → DNS forwarding to a Private Resolver inbound endpoint

> **Must know:** one auto-registration zone per VNet; any number of resolution links.

> **Exam trap:** peering does not make a private zone resolvable in the peered VNet.

## Azure Load Balancer components

Azure Load Balancer works at layer 4 (TCP and UDP). It is **public** (a public frontend IP) or **internal** (a private frontend IP from a subnet).

Frontend IP → Load-balancing rule → Backend pool (healthy instances only, decided by the health probe)

| Component | Role |
|---|---|
| Frontend IP configuration | The address clients connect to |
| Backend pool | The VMs or scale set instances that receive traffic |
| Health probe | TCP, HTTP or HTTPS check; HTTP probes need a 200 response |
| Load-balancing rule | Maps frontend IP and port to backend pool and port, using a probe |
| Inbound NAT rule | Forwards a frontend port to one specific VM (for example RDP on 50001) |
| Outbound rule | SNAT for the backend pool's outbound internet traffic |
| Session persistence | None (5-tuple hash), Client IP, or Client IP and protocol |
| HA ports | An internal LB rule for all ports and protocols, used in front of NVAs |

> **Must know:** a load-balancing rule references a frontend, a backend pool and a health probe.

> **Exam trap:** an HTTP probe that gets a redirect (301/302) marks the instance unhealthy.

## SKUs and choosing a load balancer

| | Standard | Basic |
|---|---|---|
| Status | Current | Retired (September 30, 2025) |
| Security | Closed by default; an NSG must allow traffic | Open by default |
| Availability zones | Zone-redundant or zonal | No |
| Backend pool | Any VMs or scale sets in one VNet | One availability set or scale set |
| HA ports, outbound rules | Yes | No |
| SLA | 99.99% | None |

Azure has several load-balancing services; the exam may ask which one fits.

| Service | Layer | Scope | Typical use |
|---|---|---|---|
| Load Balancer | 4 | Regional | Any TCP/UDP traffic, internal or public, NVAs (HA ports) |
| Application Gateway | 7 | Regional | HTTP routing by path or host, TLS termination, WAF |
| Front Door | 7 | Global | Global HTTP entry point, caching, WAF |
| Traffic Manager | DNS | Global | DNS-based routing between regions or endpoints |

> **Must know:** two third-party firewall VMs in high availability → Standard internal load balancer with HA ports.

> **Exam trap:** Load Balancer does not route by URL path or terminate TLS; that is Application Gateway.

## Troubleshooting load balancing

| Symptom | Likely cause | Fix |
|---|---|---|
| All backends unhealthy | Probe port or path wrong, or app not listening | Point the probe at a port and path the app answers |
| Probes fail after adding an NSG rule | A deny blocks the AzureLoadBalancer source | Allow AzureLoadBalancer with a lower priority number |
| Probes healthy, clients cannot connect (Standard LB) | NSG does not allow the data port | Allow the port from the clients' sources |
| A backend VM cannot use its own internal LB's frontend | Flows sent back to the same instance are not supported | Call the service directly or use another LB |
| Uneven distribution | 5-tuple hash or session persistence | Expected; check persistence settings |

Metrics to read:

| Metric | Tells you |
|---|---|
| Health Probe Status (DIP availability) | How many backend instances pass the probe |
| Data Path Availability (VIP availability) | Whether the frontend and data path in the region work |
| SNAT Connection Count | Outbound connection use and failures |
| Byte / Packet / SYN Count | Traffic volume |

> **Must know:** healthy probes but no client traffic on a Standard LB usually means the NSG blocks the data port.

> **Exam trap:** NSGs do filter health probe traffic; the default rule allows it only until a lower-numbered deny matches.

## Check yourself

1. The root domain contoso.com must point to an Azure public IP and follow it if the address changes. What do you create?
   - [x] An alias A record to the public IP resource
   - [ ] A CNAME at the apex
   - [ ] A TXT record at the apex that stores the current address of the IP resource
   - [ ] An NS record to the resource
2. A private zone is linked with auto-registration to VNet A. VMs in peered VNet B cannot resolve the names. What do you do?
   - [x] Link the zone to VNet B without auto-registration
   - [ ] Wait for peering to share resolution
   - [ ] Create a public DNS zone with the same name and add the same records
   - [ ] Enable gateway transit
3. You need to RDP to one specific VM behind a public load balancer on port 50001. What do you configure?
   - [x] An inbound NAT rule
   - [ ] A load-balancing rule for 50001
   - [ ] A health probe on 50001
   - [ ] An outbound rule
4. You bought contoso.com from another registrar and host the zone in Azure DNS. What do you change at the registrar?
   - [x] The NS records, to the Azure DNS name servers
   - [ ] The A record
   - [ ] The MX record, so that it points to the Azure DNS name servers
   - [ ] Nothing
5. The zone apex must point to a public IP resource and follow it if it changes. Which record?
   - [ ] A CNAME at the apex
   - [x] An alias record
   - [ ] A TXT record
   - [ ] An SRV record
6. VMs in a VNet cannot resolve names in a private DNS zone. What is missing?
   - [ ] A public DNS zone
   - [ ] An NS record
   - [x] A virtual network link
   - [ ] A NAT gateway
7. Backend VMs are running but get no traffic from a load balancer. What do you check first?
   - [ ] The VM size
   - [ ] The OS disk type
   - [ ] The DNS zone
   - [x] The health probe status
8. A Standard load balancer is set up, yet clients cannot reach the backend. What else must allow the traffic?
   - [x] An NSG on the backend subnet or NICs
   - [ ] A resource lock
   - [ ] A budget
   - [ ] A separate inbound NAT rule for each client's public IP address
9. You need layer 7 routing by URL path for one region. Which service?
   - [ ] Azure Load Balancer
   - [x] Application Gateway
   - [ ] Traffic Manager
   - [ ] NAT gateway
10. You need global HTTP routing with a WAF and caching at the edge. Which service?
   - [ ] Azure Load Balancer
   - [ ] Application Gateway in one region
   - [x] Azure Front Door
   - [ ] Private DNS zone
11. Admins must RDP to one specific backend VM through the load balancer's public IP. What do you add?
   - [ ] A load balancing rule
   - [ ] A health probe
   - [ ] An outbound rule
   - [x] An inbound NAT rule
12. A client must keep reaching the same backend VM. Which load balancer setting?
   - [x] Session persistence by client IP
   - [ ] Floating IP
   - [ ] TCP reset
   - [ ] Idle timeout
