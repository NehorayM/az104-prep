---
title: Azure Monitor, alerts & Network Watcher
emoji: 📈
summary: Metrics and logs, diagnostic settings and data collection rules, KQL by name, alert rules, action groups and alert processing rules, Insights, and Network Watcher tools.
sections: Metrics & logs, Alerts, Network Watcher
---

## Metrics and logs

Azure Monitor collects two kinds of data.

| | Metrics | Logs |
|---|---|---|
| Shape | Numbers over time | Records with many fields |
| Examples | Percentage CPU, Http5xx, Availability | Activity log, resource logs, Windows events, Syslog |
| Collected | Platform metrics automatically | Activity log automatically; resource and guest logs only when you configure them |
| Retention | Platform metrics 93 days | Activity log 90 days; Log Analytics workspace 30 days by default, configurable |
| Explore with | Metrics explorer | Log Analytics with KQL |
| Alert type | Metric alert | Log search alert, activity log alert |

**Metrics explorer** charts metrics with an **aggregation** (Avg, Min, Max, Sum, Count), a time granularity, filters and **splitting** by a dimension (one line per instance, per API, per response code). Short spikes hide in averages: use Max and a fine granularity. Guest OS counters, such as free disk space inside Windows, are not platform metrics; collect them with the Azure Monitor Agent.

> **Must know:** platform metrics are kept 93 days; to keep them longer, export them with a diagnostic setting.

> **Exam trap:** an average over an hour can show 40% CPU while the VM hits 100% for a few minutes; switch to Max.

## Collecting data: diagnostic settings, agents and DCRs

| Data | How it is collected | Where it can go |
|---|---|---|
| Activity log (control-plane operations) | Automatically, 90 days | Diagnostic setting to a workspace, storage or Event Hubs for longer |
| Resource logs (inside a resource) | Not collected until you create a diagnostic setting | Log Analytics workspace, storage account, Event Hubs, partner solutions |
| Platform metrics | Automatically | Also exportable through a diagnostic setting |
| Guest OS logs and counters | Azure Monitor Agent + data collection rule (DCR) | Log Analytics workspace (and Azure Monitor metrics for counters) |

A **data collection rule** says what to collect (Windows events, Syslog, performance counters) and where to send it. A VM sends data only after it has the **Azure Monitor Agent** and is **associated** with the DCR; a VM created after the rule must be associated too.

| Destination | Pick it for |
|---|---|
| Log Analytics workspace | Querying with KQL, log alerts, Insights, workbooks |
| Storage account | Cheap long-term archive |
| Event Hubs | Streaming to an external SIEM or tool in near real time |

> **Must know:** resource logs need a diagnostic setting; guest logs need the Azure Monitor Agent and a DCR.

> **Exam trap:** "keep the activity log for two years" is done with a diagnostic setting, not a retention setting on the activity log.

## Querying logs with KQL

Log Analytics uses the Kusto Query Language. A query starts from a **table** and pipes rows through operators from left to right. You should recognise these operators by name and purpose:

| Operator | Does |
|---|---|
| where | Filters rows by a condition (time, level, name) |
| summarize | Groups and aggregates: count(), avg(), max() by a column |
| bin | Groups times into windows, for example 5-minute buckets inside summarize |
| project | Keeps only the named columns |
| extend | Adds a calculated column |
| sort / order by | Sorts rows |
| take | Returns any N rows, with no sorting |
| top | Returns the first N rows by a column (sort + take) |
| join | Combines rows of two tables on a shared column |
| union | Stacks rows of several tables |
| render | Draws the result as a chart, such as a time chart |
| ago | A time relative to now, used as where TimeGenerated > ago(24h) |

| Table | Holds |
|---|---|
| Heartbeat | One record per minute from each connected agent: find machines that stopped reporting |
| Perf | Performance counters |
| Event | Windows event logs |
| Syslog | Linux logs |
| AzureActivity | The activity log, when sent to the workspace |

Filter early with where, before summarize, because after summarize only the grouped columns remain. When a query has no time filter, the portal's **time range picker** limits the results.

> **Must know:** take returns arbitrary rows; top N by a column returns the highest N.

> **Exam trap:** a query that suddenly shows only the last hour is usually limited by the time range picker, not by retention.

## Alert rules, action groups and alert processing rules

An **alert rule** watches a signal on a scope and fires when its condition is met. An **action group** says who is notified and what runs. An **alert processing rule** changes what happens to fired alerts at scale.

| Alert type | Signal | Example |
|---|---|---|
| Metric alert | A metric crosses a threshold (static or dynamic) | CPU above 80% for 5 minutes; more than 50 Http5xx in 5 minutes |
| Log search alert | A KQL query returns results | An error string in application logs |
| Activity log alert | A control-plane event | Someone deleted a VM |
| Service health alert | Azure service issues or maintenance in your regions | A planned maintenance event |
| Resource health alert | A resource becomes unavailable | A VM is degraded |

| Action group | Can do |
|---|---|
| Notifications | Email, SMS, voice call, Azure mobile app push |
| Actions | Automation runbook, Azure Function, Logic App, webhook, ITSM, Event Hubs |

| Alert processing rule | Use |
|---|---|
| Suppression | Silence notifications during a maintenance window, without deleting rules |
| Add action groups | Send every alert in a scope (for example a subscription) to the on-call group |

? Notify when CPU > 80% → metric alert + action group
? Email when a VM is deleted → activity log alert + action group
? Silence alerts every Saturday night → alert processing rule (suppression, recurring)
? 40 rules must also page the on-call engineer → alert processing rule that adds an action group
? Open a ticket automatically → action group with a Logic App or webhook

> **Must know:** alert rules detect, action groups act, alert processing rules route or suppress at scale.

> **Exam trap:** a diagnostic setting or workbook alone never notifies anyone.

## Insights

Insights are ready-made monitoring experiences built on metrics and logs.

| Insight | Shows | Needs |
|---|---|---|
| VM insights | Performance trends across VMs (Performance view); processes and connections (Map, being retired) | Azure Monitor Agent + DCR + Log Analytics workspace |
| Storage insights | Capacity, availability, transactions and latency across storage accounts | Nothing extra (uses metrics) |
| Network insights | Health, metrics and topology of network resources across subscriptions | Nothing extra |
| Container insights | AKS and container performance | Monitoring add-on |

> **Must know:** enabling VM insights installs the Azure Monitor Agent and creates a data collection rule to a workspace.

> **Exam trap:** the VM insights Map and Dependency agent are deprecated; Performance is the view that remains.

## Network Watcher and Connection monitor

**Network Watcher** is enabled per region automatically when you create a VNet. Its tools answer specific questions:

| Tool | Question it answers |
|---|---|
| IP flow verify | Is a packet to or from a VM allowed, and which NSG rule decides? |
| NSG diagnostics / Effective security rules | Which rules from both NSGs apply? |
| Next hop | Where does traffic go, and which route decides? |
| Connection troubleshoot | Can a VM connect to an address and port right now, with hop-by-hop latency? |
| Connection monitor | Continuous reachability and latency tests over time, with alerts |
| Packet capture | Record the packets on a VM for deep analysis |
| VNet flow logs | Record every flow continuously (NSG flow logs cannot be created since June 30, 2025 and retire on September 30, 2027) |
| Traffic analytics | Visualize flow logs in a Log Analytics workspace |
| Topology | Diagram of resources in a VNet |
| VPN troubleshoot | Diagnose a VPN gateway or connection |

Packet capture and connection tests from a VM need the **Network Watcher agent** VM extension. Connection monitor tests from Azure VMs (with the agent) or on-premises machines (with the Azure Monitor Agent) to destinations, in test groups.

> **Must know:** one-off test → connection troubleshoot; continuous latency with alerts → Connection monitor.

> **Exam trap:** for new flow logging, choose VNet flow logs, not NSG flow logs.

## Check yourself

1. You must keep the activity log for two years. What do you do?
   - [x] Send it with a diagnostic setting to a Log Analytics workspace or storage account
   - [ ] Change the activity log retention setting to two years in the portal
   - [ ] Change the activity log retention
   - [ ] Lock the subscription
2. Every Saturday night you want to silence alerts without deleting them. What do you use?
   - [ ] Delete the action group
   - [x] An alert processing rule
   - [ ] Stop the agent
   - [ ] A ReadOnly lock
3. Which KQL operator keeps only the Computer and TimeGenerated columns?
   - [x] project
   - [ ] summarize
   - [ ] extend
   - [ ] where
4. How long does Azure Monitor keep platform metrics?
   - [ ] 30 days
   - [x] 93 days
   - [ ] 1 year
   - [ ] Forever
5. The activity log keeps 90 days. How do you keep it for two years and query it?
   - [ ] Turn on soft delete
   - [ ] Export the activity log to a CSV file every week and keep the files in a shared folder
   - [x] Send it to a Log Analytics workspace with a diagnostic setting
   - [ ] Add a lock
6. Resource logs for a key vault are not showing anywhere. Why?
   - [ ] Key vaults have no logs
   - [ ] The vault needs a premium tier
   - [ ] A budget must exist on the subscription before any resource logs are collected
   - [x] They are not collected until you create a diagnostic setting
7. You need guest OS event logs and performance counters from VMs in a workspace. What do you use?
   - [x] The Azure Monitor Agent with a data collection rule
   - [ ] Platform metrics only
   - [ ] The activity log
   - [ ] Network Watcher with a connection monitor that targets each machine
8. Which KQL operator keeps only the rows that match a condition?
   - [ ] project
   - [x] where
   - [ ] summarize
   - [ ] render
9. What does an action group define?
   - [ ] Which resources to monitor
   - [ ] How long the collected logs are kept in the Log Analytics workspace
   - [x] Who is notified and what runs when an alert fires
   - [ ] The alert's condition
10. Alerts must not notify anyone during a planned maintenance window. What do you use?
   - [ ] Delete the alert rules
   - [ ] Lower the alert severity
   - [ ] A resource lock
   - [x] An alert processing rule
11. You want a map of a VM's processes and its connections to other servers. Which feature?
   - [x] VM insights
   - [ ] Activity log
   - [ ] Cost analysis
   - [ ] Azure Advisor
12. You need to track latency and packet loss between a VM and an endpoint over time. Which tool?
   - [ ] IP flow verify
   - [x] Connection monitor
   - [ ] Next hop
   - [ ] Effective security rules
