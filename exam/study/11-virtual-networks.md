---
title: Virtual networks, peering, IPs & routing
emoji: 🕸️
summary: Address spaces and subnets, peering, public IPs and outbound access, system and user-defined routes, and a method for troubleshooting connectivity.
sections: VNets & peering, Routing (UDR)
---

## Virtual networks and subnets

A virtual network (VNet) is a private network in one region, with one or more **address ranges** in CIDR notation, usually from the private ranges 10.0.0.0/8, 172.16.0.0/12 and 192.168.0.0/16. Subnets divide it. A subnet spans every availability zone in the region.

Azure reserves **five addresses** in every subnet: the network address, the first three host addresses (gateway and Azure DNS) and the broadcast address.

| Prefix | Addresses | Usable in Azure |
|---|---|---|
| /29 | 8 | 3 (the smallest subnet) |
| /28 | 16 | 11 |
| /27 | 32 | 27 |
| /26 | 64 | 59 |
| /25 | 128 | 123 |
| /24 | 256 | 251 |

You can add another address range to an existing VNet when it fills up; you cannot resize a subnet that has resources in it. **Subnet delegation** dedicates a subnet to one PaaS service that injects resources into it (for example App Service VNet integration or Container Instances). Some services need a subnet with a fixed name: GatewaySubnet for VPN or ExpressRoute gateways, AzureBastionSubnet for Bastion.

> **Must know:** usable addresses = block size minus 5. A /26 is the smallest subnet for 50 VMs.

> **Exam trap:** new subnets must not overlap existing ones in the same VNet, and the address range of a peered VNet must not overlap either.

## Virtual network peering

Peering connects two VNets over the Microsoft backbone with private IPs, in the same region or across regions (global peering). It is **not transitive**: if A peers with B and B with C, A cannot reach C through B unless you add a direct peering, or an appliance in B with routes.

| Peering setting | Purpose |
|---|---|
| Allow access to the remote network | The basic connection (on by default) |
| Allow forwarded traffic | Accept traffic that did not start in the peered VNet (from an NVA in a hub) |
| Allow gateway transit | Let the peer use this VNet's VPN or ExpressRoute gateway |
| Use remote gateways | Use the peer's gateway instead of your own |

Rules to remember: address spaces must not overlap; peering is created in both directions; after adding an address range to a peered VNet, **sync** the peering; a peering in the **Disconnected** state must be deleted on both sides and re-created.

Spoke1 → Hub firewall (IP forwarding) → Spoke2

? A must reach C, simplest → peer A and C directly
? Spokes talk through a firewall in the hub → UDRs to the firewall + IP forwarding + Allow forwarded traffic
? Spokes share the hub's VPN gateway → gateway transit on the hub side, use remote gateways on the spoke side

> **Must know:** peering is non-transitive; overlapping address spaces cannot be peered.

> **Exam trap:** gateway transit shares a VPN gateway; it does not make peering transitive between spokes.

## Public IP addresses

| | Standard SKU | Basic SKU |
|---|---|---|
| Status | Current | Retired (September 30, 2025) |
| Allocation | Static | Static or dynamic |
| Inbound by default | Blocked until an NSG allows it | Open |
| Zones | Zonal or zone-redundant | No |
| Load balancer | Standard | Basic only |

A **public IP prefix** reserves a contiguous block of public addresses, useful when partners allow-list your range. A **DNS name label** gives a public IP a name in the form label.region.cloudapp.azure.com. A public IP is its own resource, so it can be dissociated from one NIC and associated with another, keeping the address.

> **Must know:** Standard public IPs are static, zone-aware and closed until an NSG opens them.

> **Exam trap:** deleting a public IP releases the address forever; to move it, dissociate and re-associate it.

## Outbound connectivity

Azure retired **default outbound access** (the implicit internet address VMs used to get) on March 31, 2026 for new networks: virtual networks created with newer API versions, and subnets created in the portal, are **private subnets** by default, where VMs without an explicit method have no internet access. Existing networks keep their old behaviour. Explicit methods:

| Method | Scope | Notes |
|---|---|---|
| NAT gateway | Whole subnet | Fixed public IP or prefix, many SNAT ports; recommended |
| Public IP on the NIC | One VM | Also allows inbound if the NSG permits |
| Load balancer outbound rules | Backend pool of a Standard public LB | You control SNAT port allocation |

When several apply, the NAT gateway takes precedence for outbound traffic from its subnet.

> **Must know:** VMs running out of SNAT ports or needing a fixed outbound address → NAT gateway on the subnet.

> **Exam trap:** a service endpoint reaches Azure PaaS services only, not the internet.

## Routing: system routes and user-defined routes

Every subnet gets **system routes**: within the VNet, to peered VNets, to the internet (0.0.0.0/0), and to None for some reserved ranges. A **route table** with **user-defined routes (UDRs)** overrides them. Each subnet can have one route table; one table can serve many subnets.

| Next hop type | Sends traffic to |
|---|---|
| Virtual appliance | An IP address, such as a firewall VM or Azure Firewall |
| Virtual network gateway | The VPN gateway |
| Virtual network | The VNet's own routing |
| Internet | Azure's internet edge |
| None | Nowhere: the traffic is dropped |

Route selection: the **longest prefix match** wins first. If prefixes are equal, a UDR beats a BGP route, which beats a system route. So a 0.0.0.0/0 UDR does not catch traffic to another subnet of the same VNet, because the system route for the VNet's range is more specific.

To force traffic through an appliance VM: a UDR with next hop virtual appliance, **IP forwarding** enabled on the appliance's NIC (and in its OS), and Allow forwarded traffic on any peerings involved. Do not associate the "everything to the appliance" table with the appliance's own subnet, or its traffic loops back to itself.

> **Must know:** longest prefix first; on a tie, UDR > BGP > system.

> **Exam trap:** routes are set up but the firewall VM drops traffic → IP forwarding is off on its NIC.

## Troubleshooting connectivity

Work from the network up:

| Step | Tool | Answers |
|---|---|---|
| 1 | Effective routes (NIC) or Next hop (Network Watcher) | Where is the traffic sent, and by which route? |
| 2 | IP flow verify or Effective security rules | Is it allowed by the NSGs, and which rule decides? |
| 3 | Connection troubleshoot | Does an end-to-end connection to an address and port work, and where does it fail? |
| 4 | Guest OS | Is the OS firewall open and the service listening? |
| 5 | Name resolution | Does the name resolve to the right address? |

Azure-provided DNS resolves VM names only within one VNet. Across VNets, use a private DNS zone linked to each VNet.

? Wrong path suspected → Next hop / effective routes
? Which NSG rule blocks port 443 → IP flow verify
? NSGs and routes fine, still no connection → guest firewall or the application
? Names do not resolve across peered VNets → private DNS zone linked to both

> **Must know:** NSG and routing checks come first; if both pass, look inside the VM.

> **Exam trap:** Connection monitor is for continuous monitoring over time; one-off checks use connection troubleshoot.

## Hybrid connectivity: VPN Gateway and ExpressRoute

The April 2026 outline no longer lists VPN Gateway, but study guides still report questions on it, and it appears in peering and routing scenarios (gateway transit, BGP routes). Know the pieces by name.

| Component | What it is |
|---|---|
| Virtual network gateway (VPN type) | The Azure end of the tunnel; lives in a subnet that must be named GatewaySubnet (/27 or larger recommended) |
| Local network gateway | Represents the on-premises side: its public IP and its address prefixes |
| Connection | Joins the two, with a shared key (site-to-site) |
| Site-to-site (S2S) | IPsec tunnel between an on-premises VPN device and Azure |
| Point-to-site (P2S) | Individual computers connect to the VNet (certificate, Entra ID or RADIUS authentication) |
| VNet-to-VNet | A VPN connection between two VNets (peering is usually simpler and faster) |
| ExpressRoute | A private circuit through a connectivity provider, not over the internet |

? Branch office to Azure over the internet, encrypted → site-to-site VPN
? A few laptops to the VNet → point-to-site VPN
? Private, predictable connection that avoids the internet → ExpressRoute
? Spokes use the hub's VPN gateway → gateway transit on the hub, use remote gateways on the spokes

> **Must know:** a VPN gateway needs the subnet named GatewaySubnet, plus a local network gateway describing the on-premises network.

> **Exam trap:** peering is Azure-to-Azure only; on-premises always needs a VPN gateway or ExpressRoute.

## Check yourself

1. How many VMs can you place in a /28 subnet?
   - [x] 11
   - [ ] 14
   - [ ] 16
   - [ ] 8
2. A route table sends 0.0.0.0/0 to a firewall VM, yet traffic between two subnets of the same VNet does not pass through it. Why?
   - [x] The system route for the VNet's range is more specific, so it wins
   - [ ] UDRs never apply between subnets
   - [ ] The firewall NIC is missing IP forwarding and the subnet needs a public IP address
   - [ ] The route table must be on the firewall's subnet
3. VNet A peers with B, and B with C. What is the simplest way for A to reach C?
   - [ ] Enable gateway transit on B
   - [x] Peer A and C directly
   - [ ] Add a public IP to the VM in C
   - [ ] Enable forwarded traffic on B only
4. How many IP addresses does Azure reserve in every subnet?
   - [ ] 2
   - [ ] 3
   - [x] 5
   - [ ] None
5. VNet A is peered with B, and B with C. Can VMs in A reach C through B by default?
   - [ ] Yes, peering is transitive
   - [ ] Yes, if all are in one region
   - [ ] Only over IPv6
   - [x] No, peering is not transitive
6. Spoke VNets must use the hub's VPN gateway. What do you set on the peerings?
   - [x] Allow gateway transit on the hub, use remote gateways on the spoke
   - [ ] Use remote gateways on the hub
   - [ ] Allow forwarded traffic on both peerings and leave the gateway settings at their default values
   - [ ] A NAT gateway on each spoke
7. Which is true of a Standard SKU public IP address?
   - [ ] It is open to all inbound traffic by default
   - [x] It is static and closed to inbound traffic unless an NSG allows it
   - [ ] It can be dynamic
   - [ ] It can only be created as a regional address and cannot be made zone-redundant in any region
8. VMs without public IPs need outbound internet access from one fixed IP. What do you use?
   - [ ] A public load balancer with no rules
   - [ ] A VPN gateway
   - [x] A NAT gateway
   - [ ] A private endpoint
9. A route sends traffic to a firewall VM, but the VM drops it. What must be enabled on the VM's NIC?
   - [ ] Accelerated networking
   - [ ] A public IP
   - [ ] A second NIC
   - [x] IP forwarding
10. What must the subnet for a VPN gateway be called?
   - [x] GatewaySubnet
   - [ ] VpnSubnet
   - [ ] AzureGatewaySubnet
   - [ ] Any name
11. Where do you see the routes actually applied to a VM?
   - [ ] The VNet's Overview page
   - [x] Effective routes on the VM's network interface
   - [ ] The activity log
   - [ ] The tags and overview page of the route table that is linked to the subnet
12. You need a private connection from your datacenter to Azure that does not cross the public internet. What do you use?
   - [ ] Site-to-site VPN
   - [ ] Point-to-site VPN
   - [x] ExpressRoute
   - [ ] Virtual network peering
