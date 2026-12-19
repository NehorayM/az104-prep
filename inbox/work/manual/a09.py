from authlib import Batch
B = Batch(9)
B.q(12, '3.4.1', 1, "You host three small internal web apps that have light, steady traffic. You must minimize hosting cost. What should you do?",
 ["Host all three apps in one App Service plan", "Create a separate App Service plan for each app", "Host each app on its own VM", "Create a Premium plan for each app"], 0,
 "Apps in the same App Service plan share its instances, so one plan for all three (#0) means you pay for one set of compute. A plan per app (#1) triples the cost. VMs (#2) add operating system management and cost. Premium plans (#3) cost more and are not needed for light traffic.",
 "You pay per App Service plan instance; apps in the plan share it.")
B.q(12, '3.4.1', 2, "Your existing App Service plan in West Europe runs Windows. You must deploy a new web app that runs as a Linux container in the same region. What should you do?",
 ["Create a Linux App Service plan and create the app in it", "Add the Linux app to the existing Windows plan", "Change the existing plan's operating system to Linux", "Deploy the container to the Windows plan's deployment slot"], 0,
 "Windows and Linux apps need separate App Service plans, so you create a Linux plan for the container app (#0). A Windows plan (#1) cannot host a Linux container app. A plan's operating system cannot be changed after creation (#2). Deployment slots (#3) run on the same plan, with the same operating system.",
 "An App Service plan is Windows or Linux, fixed at creation.")
SERIES = "Series: App Service scaling. A web app runs on a Standard S1 App Service plan with two instances. Every weekday from 08:00 to 18:00 the load triples. The app must add instances automatically during that time, and return to two instances after it, with the least cost."
B.yn(12, '3.4.2', 2, 'd2-appscale', SERIES, "You enable autoscale on the App Service plan with a recurring profile for weekdays 08:00–18:00 that scales out by CPU, and a default profile of two instances.", True,
 "Yes (#0): Standard supports autoscale, and a recurring profile with a CPU rule adds instances during working hours, while the default profile keeps two at other times. No (#1) would be right only on Basic or lower, where autoscale is not available.",
 "Autoscale profiles: default, recurring (schedule) and fixed date, each with its own rules.")
B.yn(12, '3.4.2', 1, 'd2-appscale', SERIES, "You scale the App Service plan up to Premium P2v3.", False,
 "No (#1): scaling up gives larger instances all day, which costs more and is not automatic scale-out. Yes (#0) confuses scaling up (instance size) with scaling out (instance count).",
 "Scale up = bigger instances (tier/size); scale out = more instances.")
B.yn(12, '3.4.2', 2, 'd2-appscale', SERIES, "You create a deployment slot named peak and swap it into production at 08:00 every weekday.", False,
 "No (#1): a slot runs on the same plan and the same instances, so swapping it adds no capacity. Yes (#0) assumes a slot brings its own compute, which it does not.",
 "Slots share the plan's instances; they never add capacity.")
B.q(12, '3.4.3', 1, "When you create a web app named contoso-orders, the portal says the name is not available, although your subscription has no app with that name. Why?",
 ["The app name forms the default host name under azurewebsites.net, so it must be globally unique", "Names must be unique only within a resource group, so the resource group is the problem", "Web app names cannot contain hyphens", "The App Service plan must be created first with the same name"], 0,
 "The app name becomes the default host name, such as contoso-orders.azurewebsites.net, so it must be unique across all of Azure (#0). Uniqueness is global, not per resource group (#1). Hyphens are allowed in app names (#2). The plan's name is independent of the app's name (#3).",
 "Web app name + .azurewebsites.net = default host name, globally unique.")
B.q(12, '3.4.3', 2, "A web app reads a database password from an app setting. Security requires the password to be stored only in Azure Key Vault, without code changes in the app. What should you do?",
 ["Enable a managed identity on the app, grant it access to the secret, and set the app setting to a Key Vault reference", "Paste the secret value into a connection string instead of an app setting", "Store the password in a deployment slot setting", "Put the password in a file in the app's content and restrict access to it"], 0,
 "A Key Vault reference (#0) lets an app setting resolve the secret from Key Vault at runtime through the app's managed identity, and the app keeps reading the same setting. A connection string (#1) still stores the value in App Service. A slot setting (#2) only controls whether the value moves on swap. A file in the app content (#3) is worse than an app setting and keeps the secret outside Key Vault.",
 "App setting → @Microsoft.KeyVault(...) reference + managed identity.")
B.q(12, '3.4.4', 1, "Users must always reach a web app over an encrypted connection, and clients that offer only TLS 1.0 or 1.1 must be refused. Which two settings should you configure?",
 ["HTTPS Only", "Minimum inbound TLS version set to 1.2", "Incoming client certificates", "Always On"], [0, 1],
 "HTTPS Only (#0) redirects HTTP requests to HTTPS, and a minimum inbound TLS version of 1.2 (#1) refuses older TLS versions. Client certificates (#2) authenticate clients and are not needed to encrypt traffic. Always On (#3) keeps the app loaded and has nothing to do with encryption.",
 "App Service: HTTPS Only + minimum TLS version.")
B.q(12, '3.4.4', 3, "A web app must serve the custom domains shop.contoso.com and api.contoso.com, and any future subdomain, with one certificate for *.contoso.com. Why can't you use an App Service managed certificate?",
 ["Managed certificates do not support wildcard domains", "Managed certificates are available only on the Isolated tier", "Managed certificates must be renewed by hand every 90 days", "Managed certificates cannot be bound to custom domains"], 0,
 "The free App Service managed certificate is issued for a single host name and does not support wildcard certificates, so you import one or use an App Service certificate (#0). It is available on Basic and higher tiers, not only Isolated (#1). It renews automatically (#2). Binding to custom domains (#3) is exactly what it is for.",
 "Managed certificate: free, auto-renewed, single host name, not exportable, no wildcard.")
B.q(12, '3.4.4', 3, "A web app uses a custom domain with an SNI SSL binding. A few legacy clients that do not support Server Name Indication must still connect over HTTPS. What should you do?",
 ["Change the binding to IP based SSL", "Turn off HTTPS Only", "Lower the minimum TLS version to 1.0", "Use an App Service managed certificate"], 0,
 "IP based SSL (#0) binds the certificate to a dedicated IP address, so clients that do not send SNI still receive the right certificate. Turning off HTTPS Only (#1) only allows plain HTTP. The TLS version (#2) is unrelated to SNI. The certificate type (#3) does not change how the binding is matched.",
 "Clients without SNI → IP based SSL binding.")
B.q(12, '3.4.5', 2, "You must map the root domain contoso.com, with no subdomain, to a web app. Which DNS records should you create at your DNS provider?",
 ["An A record that points to the app's IP address and a TXT record named asuid with the domain verification ID", "A CNAME record at the root that points to the app's azurewebsites.net name", "An MX record and a TXT record named asuid", "An NS record that points to the app"], 0,
 "A root domain cannot have a CNAME, so you use an A record for the app's IP address plus an asuid TXT record that proves ownership (#0). A CNAME at the root (#1) is not allowed by DNS. MX records (#2) route mail. NS records (#3) delegate a zone to name servers and cannot point to an app.",
 "Root domain → A record + TXT asuid; subdomain → CNAME + TXT asuid.subdomain.")
B.q(12, '3.4.5', 2, "You are adding a custom domain to a web app and need the value for the asuid TXT record. Where do you find it?",
 ["On the app's Custom domains page, as the custom domain verification ID", "On the App Service plan's Properties page, as the plan ID", "In the subscription's properties, as the subscription ID", "In Microsoft Entra ID, as the tenant ID"], 0,
 "The Custom domains page of the app shows the custom domain verification ID used in the asuid TXT record (#0). The plan ID (#1) is not used for domain verification. The subscription ID (#2) is not the verification value. The tenant ID (#3) identifies your directory, not domain ownership for the app.",
 "asuid TXT value = Custom Domain Verification ID (app's Custom domains page).")
B.q(12, '3.4.5', 1, "A web app runs on the Free (F1) tier. You cannot add a custom domain to it. What should you do?",
 ["Scale the plan up to a tier that supports custom domains, such as Basic", "Add a TXT record named asuid", "Enable HTTPS Only", "Create a deployment slot"], 0,
 "The Free tier does not support custom domains, so you scale up to a tier that does, such as Basic (#0). An asuid record (#1) verifies ownership but does not unlock the feature on Free. HTTPS Only (#2) is unrelated to custom domains. Deployment slots (#3) need Standard or higher and do not add custom domain support.",
 "Custom domains: not on Free; Basic and up (and Shared on Windows).")
B.q(12, '3.4.6', 2, "A web app uses an Azure SQL database through a connection string. You configure a custom backup and must make sure the database is backed up together with the app. What should you do?",
 ["Include the database, selected from the app's connection strings, in the backup configuration", "Nothing, because every App Service backup always includes all databases", "Create a separate Recovery Services vault for the app", "Enable soft delete on the storage account used for backups"], 0,
 "A custom backup can include databases linked through the app's connection strings, if you select them (#0). Backups do not include databases automatically (#1). App Service backups go to a storage account, not a Recovery Services vault (#2). Soft delete (#3) protects backup files from deletion but does not add the database.",
 "App Service custom backup: storage account + optionally linked databases.")
B.q(12, '3.4.6', 1, "You must check that last night's backup of a production web app can be restored, without affecting production. What should you do?",
 ["Restore the backup to a new web app or to a staging slot", "Restore the backup over the production app", "Swap the production slot with an empty slot", "Delete the production app and restore it from the backup"], 0,
 "Restoring to a different app or a slot (#0) lets you test the backup while production keeps running. Restoring over production (#1) replaces the live app. Swapping with an empty slot (#2) takes production down and tests nothing. Deleting production (#3) causes an outage.",
 "Test an App Service backup → restore to another app or slot.")
B.q(12, '3.4.8', 2, "Before a swap completes, you must validate the staging slot while it already uses the production slot's settings, and be able to cancel the swap if something is wrong. What should you use?",
 ["Swap with preview", "Auto swap", "A swap without preview", "Clone the app to a new App Service plan"], 0,
 "Swap with preview (#0) first applies the production settings to the staging slot and pauses, so you can validate and then complete or cancel. Auto swap (#1) swaps automatically after each deployment with no pause. A normal swap (#2) completes without a validation step. Cloning to a new plan (#3) creates a separate app and does not swap anything.",
 "Validate with production settings before swapping → swap with preview.")
B.save()
