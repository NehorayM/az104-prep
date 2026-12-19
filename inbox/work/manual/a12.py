from authlib import Batch
B = Batch(12)
B.q(17, '4.3.1', 2, "VNet1 is linked to the private DNS zone corp.contoso.com with auto-registration enabled. You try to link VNet1 to a second private zone, lab.contoso.com, also with auto-registration, and the setting is refused. Why?",
 ["A virtual network can have auto-registration enabled for only one private DNS zone", "A private DNS zone can be linked to only one virtual network", "Auto-registration requires a public DNS zone", "The second zone must be in a different region"], 0,
 "Each virtual network can be a registration network for only one private DNS zone; links to other zones must be resolution-only (#0). A zone can be linked to many virtual networks (#1). Auto-registration is a feature of private zones, not public ones (#2). Private DNS zones are global resources (#3), so region is not the issue.",
 "One auto-registration zone per VNet; any number of resolution links.")
B.q(17, '4.3.1', 2, "The public zone contoso.com is hosted in Azure DNS. The development team must manage dev.contoso.com in its own Azure DNS zone, in another resource group. What should you do?",
 ["Create the dev.contoso.com zone and add an NS record set named dev in contoso.com that points to its name servers", "Create a CNAME record named dev in contoso.com that points to the new zone", "Create a private DNS zone named dev.contoso.com and link it to the team's network", "Add the team as Contributor on contoso.com and let them add records there"], 0,
 "Delegating a subdomain means creating the child zone and adding NS records for it in the parent zone (#0). A CNAME (#1) aliases one name to another and does not delegate a zone. A private zone (#2) is not resolvable from the internet. Giving the team Contributor on the parent (#3) lets them change every record, and they would not have their own zone.",
 "Delegate a subdomain → child zone + NS records in the parent.")
B.q(18, '4.3.2', 1, "You create an internal load balancer for a tier of database VMs. What does its frontend use?",
 ["A private IP address from a subnet in the virtual network", "A Standard public IP address", "A public IP prefix", "The private IP of the first VM in the backend pool"], 0,
 "An internal load balancer's frontend is a private IP address from a subnet (#0), reachable only from the network and connected networks. A public IP (#1) makes it a public load balancer. A public IP prefix (#2) is a block of public addresses. The frontend has its own address (#3), separate from the backend VMs' addresses.",
 "Internal LB = private frontend IP; public LB = public frontend IP.")
B.q(18, '4.3.2', 2, "A legacy web application stores session state on each web server, so every request from a given client must reach the same backend VM behind a Standard load balancer. What should you configure on the load-balancing rule?",
 ["Session persistence set to Client IP", "Floating IP", "An inbound NAT rule for each VM", "A TCP health probe"], 0,
 "Session persistence by client IP (#0) sends requests from the same client address to the same backend VM. Floating IP (#1) changes how the frontend IP is mapped, which some SQL Always On setups need, not session stickiness. Inbound NAT rules (#2) map a port to one VM for direct access, not load-balanced traffic. A health probe (#3) checks backend health and does not control stickiness.",
 "Sticky sessions on Load Balancer → session persistence (Client IP or Client IP and protocol).")
B.q(18, '4.3.2', 2, "Backend VMs of a Standard public load balancer have no public IP addresses. They must reach the internet for updates through the load balancer's frontend IP, with control over how many SNAT ports each VM gets. What should you configure?",
 ["An outbound rule on the load balancer", "An inbound NAT rule on the load balancer", "A load-balancing rule with HA ports", "Session persistence on the load-balancing rule"], 0,
 "Outbound rules (#0) define SNAT for the backend pool through the frontend IP, including the number of ports per VM. Inbound NAT rules (#1) forward traffic into a specific VM. HA ports (#2) apply to internal load balancers for all inbound ports. Session persistence (#3) affects inbound distribution.",
 "Explicit outbound through a Standard public LB → outbound rules (or use a NAT gateway).")
B.q(18, '4.3.2', 2, "Which three components does a load-balancing rule on an Azure Load Balancer reference?",
 ["A frontend IP configuration", "A backend pool", "A health probe", "A route table", "An application security group"], [0, 1, 2],
 "A load-balancing rule maps traffic arriving at a frontend IP configuration (#0) to a backend pool (#1), and uses a health probe (#2) to decide which instances get traffic. Route tables (#3) control subnet routing and are not part of a rule. Application security groups (#4) are used in NSG rules, not load balancer rules.",
 "Rule = frontend + backend pool + probe + protocol/ports.")
B.q(18, '4.3.3', 2, "A Standard public load balancer forwards TCP 443 to two VMs. The health probe shows both VMs as healthy, but clients cannot connect on 443. The VMs' subnet has an NSG with only the default rules. What should you do?",
 ["Add an inbound NSG rule that allows TCP 443 from the internet", "Change the health probe to HTTP", "Add an inbound NAT rule for each VM", "Upgrade the load balancer to the Basic SKU"], 0,
 "The default rule AllowAzureLoadBalancerInBound lets the probe through, but client traffic from the internet is denied by DenyAllInBound until a rule allows port 443 (#0). Changing the probe (#1) does not open the data port. Inbound NAT rules (#2) still need the NSG to allow traffic. The Basic SKU (#3) is retired.",
 "Healthy probes but no client traffic → NSG must allow the data port.")
B.q(18, '4.3.3', 1, "Which Azure Load Balancer metric shows how many backend instances are passing their health probes?",
 ["Health Probe Status", "Data Path Availability", "SNAT Connection Count", "Byte Count"], 0,
 "Health Probe Status (#0), also called DIP availability, reports probe success for the backend instances. Data Path Availability (#1) reports whether the frontend is reachable. SNAT Connection Count (#2) tracks outbound connections. Byte Count (#3) measures traffic volume.",
 "Backend health → Health Probe Status; frontend reachability → Data Path Availability.")
B.q(18, '4.3.3', 2, "Users report that a load-balanced application is unreachable. You must check whether the load balancer's frontend itself is available in the region, apart from the health of the VMs. Which metric should you check?",
 ["Data Path Availability", "Health Probe Status", "Packet Count", "SYN Count"], 0,
 "Data Path Availability (#0), also called VIP availability, shows whether the frontend and its data path inside the region are working. Health Probe Status (#1) shows backend instance health, not the frontend. Packet Count (#2) and SYN Count (#3) measure traffic, not availability.",
 "Is the LB frontend up? → Data Path Availability.")
B.q(18, '4.3.3', 3, "An internal load balancer distributes TCP 8080 to VM1 and VM2. Clients in other subnets connect fine. When VM1 connects to the load balancer's frontend IP, its connections sometimes fail. What is the most likely reason?",
 ["A backend VM cannot reliably reach the frontend of an internal load balancer that may send the flow back to itself", "VM1 needs a public IP to reach an internal load balancer", "The health probe must use HTTP instead of TCP", "Internal load balancers accept connections only from other virtual networks"], 0,
 "Azure Load Balancer does not support a backend instance connecting to its own load balancer's frontend when the flow is sent back to that same instance, so those flows fail (#0). An internal load balancer is reached over private addresses (#1). The probe type (#2) does not cause this pattern. Internal load balancers accept clients from the same virtual network too (#3), as the other subnets show.",
 "Backend VM → own ILB frontend (hairpin) is not supported; call the service directly or use a separate LB.")
B.q(18, '4.3.3', 2, "A load balancer's HTTP health probe checks port 80 on path /health. The application on the backend VMs listens only on port 8080, and the probe marks every VM unhealthy. What should you do?",
 ["Change the health probe to use port 8080", "Add an inbound NAT rule for port 80", "Enable session persistence", "Change the load-balancing rule's backend port to 80"], 0,
 "The probe must test a port the application answers on, so pointing it at 8080 (#0) lets healthy VMs pass. A NAT rule (#1) does not make anything listen on port 80. Session persistence (#2) does not affect probes. Changing the backend port to 80 (#3) sends client traffic to a port with no listener.",
 "All backends unhealthy → check probe port/path first.")
B.q(19, '5.1.1', 1, "How long does Azure Monitor keep platform metrics by default?",
 ["93 days", "30 days", "1 year", "7 days"], 0,
 "Platform metrics are kept for 93 days (#0). Thirty days (#1) is the default retention of a Log Analytics workspace, not of metrics. One year (#2) is longer than metrics are kept. Seven days (#3) is too short.",
 "Metrics: 93 days. Activity log: 90 days. Log Analytics default: 30 days.")
B.q(19, '5.1.1', 2, "In Metrics explorer, you need one chart that shows the CPU percentage of each instance of a Virtual Machine Scale Set as a separate line, and the peak value in each time interval. Which two settings should you use?",
 ["Apply splitting by the instance (VMName) dimension", "Set the aggregation to Max", "Write a KQL query with the render operator", "Create a diagnostic setting to a storage account"], [0, 1],
 "Splitting by a dimension (#0) draws one line per value, here per instance, and the Max aggregation (#1) shows the peak in each interval. A KQL query (#2) is used in Log Analytics, not in Metrics explorer. A diagnostic setting (#3) exports data but draws no chart.",
 "Metrics explorer: aggregation (Avg/Min/Max/Sum/Count), filtering and splitting by dimensions.")
B.q(19, '5.1.1', 2, "You must chart the free space on the C: drive of 20 Windows VMs. The value is not in the VMs' platform metrics. What should you do?",
 ["Install the Azure Monitor Agent and create a data collection rule that collects the guest performance counter", "Enable boot diagnostics on the VMs", "Create an activity log alert on the VMs", "Increase the platform metrics retention"], 0,
 "Free disk space inside Windows is a guest OS performance counter, so the Azure Monitor Agent with a data collection rule (#0) must collect it. Boot diagnostics (#1) captures the console and screenshots. Activity log alerts (#2) react to control-plane operations. Retention (#3) does not add metrics that are not collected.",
 "Guest OS counters (disk free, processes) need the Azure Monitor Agent + DCR.")
B.q(19, '5.1.1', 2, "Compliance requires keeping a VM's CPU metric history for two years. What should you do?",
 ["Send the platform metrics with a diagnostic setting to a Log Analytics workspace or storage account with the required retention", "Increase the metric retention in Metrics explorer to two years", "Pin the chart to a dashboard", "Create a metric alert with a two-year evaluation window"], 0,
 "Platform metrics are kept 93 days, so a diagnostic setting (#0) must export them to a destination whose retention you control. Metrics explorer has no retention setting (#1). Pinning a chart (#2) only displays the same 93 days of data. Alert rules (#3) evaluate recent data and store nothing long term.",
 "Keep metrics longer than 93 days → diagnostic setting to Log Analytics or storage.")
B.q(19, '5.1.1', 2, "A VM's Percentage CPU chart in Metrics explorer, with the Avg aggregation and 1-hour granularity, stays near 40 percent. Users report short slowdowns when the CPU hits 100 percent for a minute or two. How should you change the chart to reveal those spikes?",
 ["Use the Max aggregation with a smaller time granularity, such as 1 minute", "Use the Count aggregation", "Use the Sum aggregation with 1-day granularity", "Use the Min aggregation"], 0,
 "Averages over an hour hide short peaks, so the Max aggregation at 1-minute granularity (#0) shows the highest value in each minute. Count (#1) is the number of samples, not their value. Sum over a day (#2) adds up percentages, which has no meaning here, and hides timing. Min (#3) shows the lowest value, the opposite of a spike.",
 "Short spikes hide in averages: use Max and a fine time granularity.")
B.q(20, '5.1.5', 2, "You enable VM insights on 30 VMs from the Azure portal. What does the onboarding set up?",
 ["The Azure Monitor Agent and a data collection rule that sends data to a Log Analytics workspace", "Boot diagnostics and a storage account", "An action group and an alert processing rule", "Network Watcher and a connection monitor"], 0,
 "VM insights collects performance data through the Azure Monitor Agent and a data collection rule that sends it to a Log Analytics workspace (#0). Boot diagnostics (#1) is a separate feature for console output. Action groups and alert processing rules (#2) handle notifications. Network Watcher and Connection monitor (#3) test network connectivity.",
 "VM insights = Azure Monitor Agent + DCR + Log Analytics workspace.")
B.q(20, '5.1.5', 1, "You need a single view of the health, topology and metrics of all network resources across several subscriptions, without deploying any agents. What should you open?",
 ["Network insights in Azure Monitor", "VM insights", "The activity log", "Connection monitor"], 0,
 "Network insights (#0) shows the health and metrics of network resources and their topology across subscriptions, with no setup. VM insights (#1) is for virtual machines. The activity log (#2) lists control-plane operations. Connection monitor (#3) runs connectivity tests that you must configure.",
 "Network-wide health/topology view → Network insights.")
B.q(20, '5.1.5', 1, "An administrator wants trend charts of CPU, available memory and disk use for many VMs at once, with the top VMs for each counter. VM insights is enabled. Which view should they open?",
 ["The Performance view of VM insights", "The Map view of VM insights", "The activity log of the subscription", "The VM's boot diagnostics"], 0,
 "The Performance view (#0) charts key counters across many VMs and lists the top VMs for each. The Map view (#1) shows processes and connections, not performance trends, and is being retired. The activity log (#2) shows operations, not performance. Boot diagnostics (#3) shows one VM's console.",
 "VM insights: Performance (counters across VMs) and Map (dependencies, retiring).")
B.q(21, '5.1.6', 2, "You start a packet capture on VM1 from Network Watcher, and it fails. VM1 is running and its NSG allows the traffic. What is the most likely missing item?",
 ["The Network Watcher agent VM extension on VM1", "An Azure Bastion host in the virtual network", "A public IP address on VM1", "A Log Analytics workspace linked to VM1"], 0,
 "Packet capture runs through the Network Watcher agent extension on the VM (#0). Bastion (#1) provides remote access and is not used by packet capture. A public IP (#2) is not needed to capture packets. Packet capture writes to a storage account or a local file (#3), not a Log Analytics workspace.",
 "Packet capture and connection troubleshoot from a VM need the Network Watcher agent extension.")
B.q(22, '5.2.3', 1, "VMs must have daily backups kept for 30 days, weekly backups kept for 12 weeks, monthly backups kept for 12 months and yearly backups kept for 7 years. What should you do?",
 ["Configure daily, weekly, monthly and yearly retention ranges in one backup policy", "Create four backup policies and assign all four to each VM", "Create four Recovery Services vaults, one per retention", "Use one daily policy with 7-year retention"], 0,
 "One VM backup policy can hold daily, weekly, monthly and yearly retention ranges together (#0). A VM can be protected by only one policy at a time (#1). Separate vaults (#2) are unnecessary and a VM can be protected in only one vault. Keeping every daily point for 7 years (#3) stores far more recovery points and costs much more.",
 "One policy, several retention ranges (daily/weekly/monthly/yearly).")
B.q(22, '5.2.3', 3, "You shorten the daily retention in a VM backup policy from 60 days to 30 days. The policy protects 15 VMs. What happens to their existing recovery points?",
 ["The new retention also applies to existing recovery points, so points older than 30 days are removed", "Only recovery points created after the change use 30 days", "Nothing changes until you re-register each VM with the policy", "Existing points move to a different vault"], 0,
 "Changes to a policy's retention apply to all recovery points of the items it protects, including existing ones, so older points are cleaned up (#0). The change is not limited to new points (#1). No re-registration is needed (#2); every item with the policy follows it. Recovery points never move between vaults (#3).",
 "Retention changes in a backup policy apply retroactively to existing recovery points.")
B.q(22, '5.2.7', 2, "Azure Backup's built-in Azure Monitor alerts fire when backup jobs fail, but nobody receives an email. You must notify the backup team for failures in all vaults of the subscription. What should you create?",
 ["An alert processing rule at the subscription scope that adds an action group with the team's email", "A diagnostic setting on each vault", "A new Recovery Services vault with notifications enabled", "A budget alert on the subscription"], 0,
 "Built-in backup alerts are raised without notifications, and an alert processing rule (#0) routes them to an action group, here across the whole subscription. A diagnostic setting (#1) sends data for reports but notifies no one. A new vault (#2) does not affect alerts in existing vaults. A budget alert (#3) is about spending.",
 "Built-in Backup alerts → route with an alert processing rule + action group.")
B.q(22, '5.2.7', 1, "You must see backup jobs, protected items and alerts across vaults in several subscriptions and regions from one place in the portal. What should you use?",
 ["Azure Business Continuity Center (formerly Backup center)", "The activity log of each subscription", "Azure Advisor", "Cost analysis"], 0,
 "Azure Business Continuity Center (#0), which replaces Backup center, gives one view of backup and Site Recovery across vaults, subscriptions and regions. The activity log (#1) lists operations per subscription, not protection status. Advisor (#2) gives recommendations. Cost analysis (#3) shows spending.",
 "At-scale backup view → Azure Business Continuity Center (formerly Backup center).")
B.save()
