---
title: KQL step by step
emoji: 🔎
summary: Query logs in Log Analytics with the operators the exam uses.
objs: 5.1.3
minutes: 7
---

## How a query reads

A query starts with a table and passes rows through a chain of operators, each after a pipe. It is close to CloudWatch Logs Insights. Names are case-sensitive.

Table → where → summarize → sort → render

| Operator | What it does |
|---|---|
| where | keeps matching rows |
| project | chooses columns |
| extend | adds a calculated column |
| summarize | aggregates, usually with by |
| count | counts rows |
| sort by | orders rows |
| take | returns a few rows |
| join | combines two tables on a column |
| render | draws a chart |

## Time and buckets

`where TimeGenerated > ago(1h)` keeps the last hour. `summarize avg(CounterValue) by bin(TimeGenerated, 5m)` groups rows into five-minute buckets.

## Tables to recognize

| Table | Holds |
|---|---|
| Heartbeat | agent check-ins |
| Perf | guest performance counters |
| AzureActivity | control-plane operations |
| StorageBlobLogs | blob requests |

> **Must know:** find a silent computer with `summarize max(TimeGenerated) by Computer`, then filter with `ago()`.

> **Exam trap:** `=` assigns a name. Compare with `==`.

Practise these under Hands-on exercises.

## Check yourself

1. Which operator keeps only matching rows?
   - [ ] project
   - [x] where
   - [ ] extend
   - [ ] render
2. Which operator chooses the columns to show?
   - [x] project
   - [ ] where
   - [ ] summarize
   - [ ] bin
3. What does ago(1h) mean?
   - [ ] One hour after now
   - [ ] The start of the hour
   - [ ] A one-hour bucket
   - [x] One hour before now
4. Which expression groups time into 5-minute buckets?
   - [ ] ago(TimeGenerated, 5m)
   - [ ] sort(TimeGenerated, 5m)
   - [x] bin(TimeGenerated, 5m)
   - [ ] take(TimeGenerated, 5m)
5. Which table holds agent check-ins?
   - [ ] Perf
   - [x] Heartbeat
   - [ ] AzureActivity
   - [ ] StorageBlobLogs
6. Which table records who deleted a resource?
   - [x] AzureActivity
   - [ ] Heartbeat
   - [ ] Perf
   - [ ] StorageBlobLogs
7. How do you compare a column with a value?
   - [ ] =
   - [ ] :=
   - [ ] ->
   - [x] ==
8. Which operator adds a calculated column?
   - [ ] project-away
   - [ ] count
   - [x] extend
   - [ ] take
9. Which operator draws a chart?
   - [ ] sort
   - [x] render
   - [ ] join
   - [ ] summarize
10. Which function gives the average in summarize?
   - [x] avg()
   - [ ] bin()
   - [ ] ago()
   - [ ] now()
11. What separates two operators?
   - [ ] A comma
   - [ ] A semicolon
   - [ ] A colon
   - [x] A pipe
12. Which operator combines two tables on a column?
   - [ ] union
   - [ ] extend
   - [x] join
   - [ ] distinct
