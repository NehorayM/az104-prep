#!/usr/bin/env python3
"""Writes exam/kql_data.json: small invented tables for the KQL sandbox. Deterministic."""
import json, random, pathlib
from datetime import datetime, timedelta
R = random.Random(104); NOW = datetime(2026, 12, 1, 12, 0, 0)
ts = lambda m: (NOW - timedelta(minutes=m)).strftime("%Y-%m-%dT%H:%M:%SZ")
VMS = [("vm-web-01", "Linux", "rg-web"), ("vm-web-02", "Linux", "rg-web"), ("vm-sql-01", "Windows", "rg-data"), ("vm-app-01", "Windows", "rg-app")]
hb, perf, act, blob = [], [], [], []
for vm, os_, rg in VMS:
    last = 47 if vm == "vm-app-01" else 1            # vm-app-01 stopped reporting 47 minutes ago
    for m in range(last, 181, 10):
        hb.append([ts(m), vm, os_, rg, "1.33.2" if os_ == "Linux" else "1.30.0"])
    for m in range(last if last > 1 else 5, 181, 15):
        base = {"vm-web-01": 88, "vm-web-02": 35, "vm-sql-01": 62, "vm-app-01": 20}[vm]
        perf.append([ts(m), vm, "Processor", "% Processor Time", "_Total", round(base + R.uniform(-9, 9), 1)])
        free = {"vm-web-01": 41, "vm-web-02": 55, "vm-sql-01": 7, "vm-app-01": 30}[vm]
        perf.append([ts(m), vm, "LogicalDisk", "% Free Space", "C:" if os_ == "Windows" else "/", round(free + R.uniform(-1, 1), 1)])
for m, who, op, st, rg, res in [
    (12, "dana@contoso.com", "MICROSOFT.COMPUTE/VIRTUALMACHINES/DEALLOCATE/ACTION", "Success", "rg-app", "vm-app-01"),
    (50, "dana@contoso.com", "MICROSOFT.COMPUTE/VIRTUALMACHINES/DEALLOCATE/ACTION", "Start", "rg-app", "vm-app-01"),
    (95, "omer@contoso.com", "MICROSOFT.NETWORK/NETWORKSECURITYGROUPS/SECURITYRULES/WRITE", "Success", "rg-web", "nsg-web"),
    (130, "omer@contoso.com", "MICROSOFT.STORAGE/STORAGEACCOUNTS/DELETE", "Failure", "rg-data", "stcontosodata"),
    (131, "omer@contoso.com", "MICROSOFT.STORAGE/STORAGEACCOUNTS/DELETE", "Start", "rg-data", "stcontosodata"),
    (300, "pipeline-sp", "MICROSOFT.RESOURCES/DEPLOYMENTS/WRITE", "Success", "rg-web", "deploy-web"),
    (420, "pipeline-sp", "MICROSOFT.RESOURCES/DEPLOYMENTS/WRITE", "Failure", "rg-app", "deploy-app"),
    (1500, "dana@contoso.com", "MICROSOFT.COMPUTE/VIRTUALMACHINES/WRITE", "Success", "rg-web", "vm-web-02"),
    (1700, "lior@contoso.com", "MICROSOFT.AUTHORIZATION/ROLEASSIGNMENTS/WRITE", "Success", "rg-data", "rg-data"),
    (2900, "lior@contoso.com", "MICROSOFT.AUTHORIZATION/LOCKS/DELETE", "Success", "rg-data", "lock-data")]:
    act.append([ts(m), who, op, st, rg, res])
for k in range(48):
    m = 3 + k * 7
    op = ["GetBlob", "GetBlob", "PutBlob", "ListBlobs", "GetBlob", "DeleteBlob"][k % 6]
    auth, code, ip = [("OAuth", 200, "10.1.0.4"), ("SAS", 200, "10.1.0.5"), ("AccountKey", 200, "10.2.0.4"), ("SAS", 403, "198.51.100.23"), ("OAuth", 200, "10.1.0.4"), ("OAuth", 403, "10.1.0.9")][k % 6]
    if op == "PutBlob": code = 201
    if op == "DeleteBlob" and k % 12 == 5: code = 202
    blob.append([ts(m), "stcontosodata", op, auth, code, ip, round(R.uniform(4, 60) if code < 400 else R.uniform(1, 5), 1)])
new = lambda rows: sorted(rows, key=lambda r: r[0], reverse=True)
out = {"now": NOW.strftime("%Y-%m-%dT%H:%M:%SZ"), "tables": {
    "Heartbeat": {"about": "One row per agent check-in.", "cols": ["TimeGenerated", "Computer", "OSType", "ResourceGroup", "Version"], "rows": new(hb)},
    "Perf": {"about": "Guest performance counters.", "cols": ["TimeGenerated", "Computer", "ObjectName", "CounterName", "InstanceName", "CounterValue"], "rows": new(perf)},
    "AzureActivity": {"about": "Control-plane operations from the activity log.", "cols": ["TimeGenerated", "Caller", "OperationNameValue", "ActivityStatusValue", "ResourceGroup", "Resource"], "rows": new(act)},
    "StorageBlobLogs": {"about": "Requests to the blob service.", "cols": ["TimeGenerated", "AccountName", "OperationName", "AuthenticationType", "StatusCode", "CallerIpAddress", "DurationMs"], "rows": new(blob)}}}
p = pathlib.Path(__file__).resolve().parent.parent / "exam" / "kql_data.json"
p.write_text(json.dumps(out, separators=(",", ":")), encoding="utf-8"); print(p, p.stat().st_size, {k: len(v["rows"]) for k, v in out["tables"].items()})
