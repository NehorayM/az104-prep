from authlib import Batch
B = Batch(10)
B.q(13, '4.1.1', 2, "Virtual network VNet1 has the address space 10.0.0.0/24, and all of it is used by subnets. You need two more subnets without re-creating VNet1 or moving its VMs. What should you do?",
 ["Add a second address range, such as 10.1.0.0/24, to VNet1 and create the subnets in it", "Create a new virtual network and move the VMs into it", "Resize an existing subnet that has VMs in it to a larger prefix", "Create the subnets in VNet1 with overlapping addresses"], 0,
 "A virtual network's address space can hold several ranges, so adding 10.1.0.0/24 (#0) gives room for new subnets with no disruption. A new network (#1) means re-creating the VMs' network configuration, which the requirement rules out. A subnet that contains resources (#2) cannot be resized, and the address space is full anyway. Subnets in a network cannot overlap (#3).",
 "Out of space → add another address range to the VNet's address space.")
B.q(13, '4.1.1', 2, "A PaaS service that you deploy into your virtual network requires a dedicated subnet that only that service can use to create its resources. What should you configure on the subnet?",
 ["Subnet delegation to the service", "A service endpoint for the service", "A route table with a default route", "A NAT gateway"], 0,
 "Delegating a subnet (#0) dedicates it to one service, which can then create its resources there. A service endpoint (#1) gives the subnet a direct route to a PaaS service's public endpoint, not a place for the service's resources. A route table (#2) controls traffic paths. A NAT gateway (#3) provides outbound internet access.",
 "A service injects resources into your subnet → subnet delegation.")
B.q(13, '4.1.2', 2, "The peering between VNet1 and VNet2 shows the status Disconnected after someone deleted the peering link on the VNet2 side. What should you do?",
 ["Delete the remaining peering link on VNet1 and create the peering again on both sides", "Sync the peering on VNet1", "Enable Allow gateway transit on VNet1", "Restart the VMs in both networks"], 0,
 "A Disconnected peering cannot be repaired from one side, so you delete the remaining link and create the peering again in both directions (#0). Sync (#1) updates a connected peering after an address space change. Gateway transit (#2) shares a VPN gateway and does not reconnect a peering. Restarting VMs (#3) has no effect on peering state.",
 "Peering Disconnected → delete both links and re-create; Connected but address changed → sync.")
B.q(13, '4.1.3', 1, "Which two statements about Standard SKU public IP addresses are true?",
 ["They use static allocation only", "They are secure by default, so inbound traffic is blocked unless an NSG allows it", "They support dynamic allocation", "They cannot be zone-redundant"], [0, 1],
 "Standard public IPs are always statically allocated (#0) and closed to inbound traffic until an NSG allows it (#1). Dynamic allocation (#2) was a Basic SKU option. Standard public IPs can be zonal or zone-redundant (#3).",
 "Standard public IP: static, secure by default, zone-aware. Basic is retired.")
B.q(13, '4.1.3', 2, "A partner will allow traffic only from a list of your public IP addresses, and wants the list to be a single contiguous range that does not change as you add services. What should you create?",
 ["A public IP address prefix, and create the public IPs from it", "Several Standard public IPs created one by one", "A NAT gateway with one public IP", "A private endpoint"], 0,
 "A public IP prefix (#0) reserves a contiguous block of static public addresses, and the public IPs you create from it all fall inside that known range. Separate public IPs (#1) can come from anywhere in Azure's address pool. A single NAT gateway IP (#2) covers only outbound traffic from its subnets. A private endpoint (#3) uses a private address and is not reachable by the partner.",
 "Contiguous, predictable public addresses → public IP prefix.")
B.q(13, '4.1.3', 2, "A public load balancer's frontend IP must keep working if one availability zone in the region fails. How should you create its public IP address?",
 ["As a Standard public IP that is zone-redundant", "As a Standard public IP pinned to zone 1", "As a Basic public IP with dynamic allocation", "As a public IP with a DNS name label"], 0,
 "A zone-redundant Standard public IP (#0) is served from all zones, so it survives the loss of one. A zonal IP pinned to zone 1 (#1) fails with that zone. The Basic SKU (#2) has no zone support and is retired. A DNS name label (#3) adds a host name and does nothing for zone resilience.",
 "Survive a zone outage → zone-redundant Standard public IP.")
B.q(13, '4.1.3', 2, "VM1 is being retired and replaced by VM2. VM1's static public IP address is on a partner's allow list and must move to VM2. What should you do?",
 ["Dissociate the public IP from VM1's network interface and associate it with VM2's network interface", "Delete the public IP and create a new one with the same address on VM2", "Create a new public IP for VM2 and ask the partner to update the list", "Move VM1's public IP to another resource group"], 0,
 "A public IP is a separate resource, so you can dissociate it from VM1's IP configuration and associate it with VM2's, keeping the address (#0). Deleting it (#1) releases the address, and you cannot ask for it back. A new public IP (#2) means the partner must change its list, which the requirement avoids. Changing resource group (#3) does not attach the IP to VM2.",
 "A public IP is its own resource: dissociate and re-associate to keep the address.")
B.q(13, '4.1.3', 1, "A VM's public IP must have a stable host name instead of users typing the IP address, without creating a DNS zone. What should you configure?",
 ["A DNS name label on the public IP address", "An alias record in a private DNS zone", "A reverse DNS zone in Azure DNS", "A CNAME record in the VM's hosts file"], 0,
 "A DNS name label (#0) gives the public IP a name in the form label.region.cloudapp.azure.com with no zone to manage. A private DNS zone (#1) is not resolvable from the internet. A reverse DNS zone (#2) maps addresses to names, not names to addresses, and needs a zone. A hosts file entry (#3) works only on that one computer.",
 "Quick public host name → DNS name label on the public IP.")
B.q(14, '4.1.4', 1, "Which statement about route tables and subnets is true?",
 ["A subnet can have only one route table, and one route table can be associated with many subnets", "A subnet can have several route tables, and their routes are merged", "A route table can be associated with only one subnet", "A route table can be associated only with a network interface"], 0,
 "Each subnet can be associated with at most one route table, while one route table can serve many subnets (#0). Several route tables per subnet (#1) are not supported. Limiting a table to one subnet (#2) is not a rule. Route tables are associated with subnets, not with network interfaces (#3).",
 "Route table ↔ subnet: one table per subnet, many subnets per table.")
B.q(14, '4.1.5', 1, "A VM's traffic to 10.20.0.0/16 is not going where you expect. You must see every route that applies to the VM's network interface, including system routes, user-defined routes and routes learned through BGP. What should you check?",
 ["The network interface's Effective routes", "The route table's Routes blade only", "The NSG's Effective security rules", "The VM's boot diagnostics"], 0,
 "Effective routes (#0) shows the combined set of system, user-defined and BGP routes that apply to a network interface, and which one is active. The route table blade (#1) shows only user-defined routes. Effective security rules (#2) show NSG rules, not routes. Boot diagnostics (#3) shows the VM's console output.",
 "Which route really applies → Effective routes on the NIC (or Network Watcher next hop).")
B.q(14, '4.1.5', 3, "You add a route table with the route 0.0.0.0/0, next hop virtual appliance 10.0.9.4, and associate it with every subnet in VNet1, including the subnet of the appliance VM itself. Since then no VM in VNet1 can reach the internet. What is the most likely cause?",
 ["The appliance's own outbound traffic is sent back to itself, creating a loop", "User-defined routes cannot use 0.0.0.0/0", "The route table must be associated with the gateway subnet", "IP forwarding must be disabled on the appliance"], 0,
 "With the default route also applied to the appliance's subnet, the appliance's internet-bound traffic is routed back to the appliance, so nothing leaves (#0); its subnet should not use that table. A 0.0.0.0/0 user-defined route (#1) is the normal way to force traffic through an appliance. No gateway subnet (#2) is involved. IP forwarding must be enabled (#3), not disabled, for the appliance to forward traffic.",
 "Do not apply the 'everything to the NVA' route to the NVA's own subnet.")
B.q(14, '4.1.5', 3, "VM1 cannot connect to VM2 on TCP 8080. Network Watcher IP flow verify says the traffic is allowed by both NSGs, and effective routes are correct. What should you check next?",
 ["The firewall inside VM2's operating system, and whether the application listens on port 8080", "The Azure subscription's resource locks", "The storage account's firewall", "The public IP address SKU of VM1"], 0,
 "When the NSGs and routes are fine, the problem is usually inside VM2: the guest OS firewall or an application that is not listening on 8080 (#0). Resource locks (#1) block management operations, not network traffic. A storage firewall (#2) protects storage accounts, not VM ports. The public IP SKU (#3) does not matter for traffic between VMs on private addresses.",
 "NSG and routes OK but no connection → guest OS firewall or the service itself.")
B.q(14, '4.1.5', 2, "VMs in VNet1 and VNet2 are peered and use Azure-provided DNS. VMs in VNet1 can reach VMs in VNet2 by IP address but cannot resolve their host names. What should you do?",
 ["Create a private DNS zone, link it to both virtual networks with auto-registration on, and use names in that zone", "Enable Allow forwarded traffic on both peerings", "Add a route table with a route to 168.63.129.16", "Create a public DNS zone with A records for the VMs"], 0,
 "Azure-provided name resolution works only within one virtual network, so a private DNS zone linked to both networks (#0) lets each VM register and resolve names across them. Forwarded traffic (#1) is about routing traffic from an appliance, not name resolution. A route to the Azure DNS address (#2) does not extend name resolution across networks. A public zone (#3) would publish private names to the internet.",
 "Azure-provided DNS = one VNet only; across VNets → private DNS zone linked to each.")
B.q(14, '4.1.5', 2, "Subnet1 is configured as a private subnet, so default outbound access is disabled. A VM in Subnet1 has no public IP and cannot reach the internet to download updates. You must give all VMs in Subnet1 outbound internet access with a fixed address. What should you do?",
 ["Associate a NAT gateway with a public IP to Subnet1", "Add a service endpoint for Microsoft.Storage to Subnet1", "Create a private endpoint for each update server", "Add an inbound NSG rule that allows the Internet service tag"], 0,
 "A NAT gateway (#0) provides explicit outbound internet access for every VM in the subnet, using its fixed public IP. A service endpoint (#1) reaches only Azure PaaS services, not general internet sites. Private endpoints (#2) work only for services that support Private Link, not arbitrary update servers. An inbound rule (#3) does not create an outbound path.",
 "Private subnet (no default outbound) → NAT gateway, public IP or load balancer outbound rules.")
B.save()
