---
title: Microsoft Entra ID: users, groups & SSPR
emoji: 🔑
summary: Tenants, users and guests, the two kinds of groups, licenses, external collaboration and self-service password reset.
sections: Entra ID
---

## Tenants, domains and user types

A **tenant** is your organization's dedicated instance of Microsoft Entra ID. It is created with a default domain such as contoso.onmicrosoft.com. You can add your own domain (contoso.com) after proving you own it with a TXT or MX record at your DNS provider. Every subscription trusts exactly one tenant, and one tenant can serve many subscriptions.

Users come in two types. A **member** is an internal user created in the tenant or synchronized from on-premises Active Directory. A **guest** is an external user invited through B2B collaboration; they sign in with their own organization's account, a Microsoft account, or a one-time passcode.

| | Member | Guest |
|---|---|---|
| Created by | An admin, bulk create, or sync from AD DS | Invitation (B2B collaboration) |
| Signs in with | An account in your tenant | Their home account or an email one-time passcode |
| Default directory access | Read most directory objects | Limited to their own objects (configurable) |
| Can be converted | — | Yes, change User type to Member |

> **Must know:** Microsoft Entra ID is not AD DS. It has no organizational units and no Group Policy, and it speaks web protocols (OAuth, SAML, OpenID Connect), not Kerberos and LDAP.

> **Exam trap:** to verify a custom domain you add a TXT (or MX) record at the registrar, not a CNAME, and the domain must be verified before users can get it in their UPN.

## Creating users and groups

You create users one at a time in the Microsoft Entra admin center, or in bulk by uploading a CSV template: **Bulk create** for new members, **Bulk invite** for guests, and on a group's Members page **Import members** to add existing users. No script is needed for any of these. Microsoft Graph PowerShell (for example the New-MgUser cmdlet) replaces the retired AzureAD and MSOnline modules.

There are two group types and three membership types.

| Group type | Used for | Membership types |
|---|---|---|
| Security | Access to resources, Azure roles, licenses | Assigned, Dynamic user, Dynamic device |
| Microsoft 365 | Collaboration: shared mailbox, calendar, SharePoint site, Teams | Assigned, Dynamic user |

Dynamic membership adds and removes members by a rule on their properties, such as user.department equals Sales. A rule targets users or devices, never both, and dynamic groups need **Microsoft Entra ID P1** for the members.

A **role-assignable group** can receive Microsoft Entra roles. The option must be turned on when the group is created and cannot be changed later, membership must be Assigned, and it needs P1.

? Shared mailbox and team site for a team → Microsoft 365 group
? Grant access to Azure resources or licenses → security group
? All Windows devices automatically → security group with dynamic device membership
? Assign an Entra role to a group → a new role-assignable security group

> **Must know:** dynamic device membership exists only for security groups; Microsoft 365 groups can have dynamic user rules only.

> **Exam trap:** changing an existing group from Assigned to Dynamic removes all its current members, then the rule adds whoever matches.

## Managing user and group properties

Most day-to-day work is property changes. **Block sign in** (account enabled = No) stops new sign-ins while keeping the account, its licenses and its group memberships; **Revoke sessions** ends the sessions already open. The **usage location** property is required before a license can be assigned, because services differ by country.

A **group owner** can manage that group's membership without holding any directory role, which is the least-privilege way to let a manager maintain a group. **Administrative units** limit the scope of an Entra role, for example Helpdesk Administrator only for the Paris office's users.

Deleted users and deleted Microsoft 365 groups stay in a deleted state for **30 days**, and restoring them brings back their properties and memberships. After 30 days they are permanently deleted.

| Task | Where | Least privilege |
|---|---|---|
| Stop sign-in but keep the account | User → Edit properties → Block sign in | User Administrator |
| Reset passwords for one office | Administrative unit + scoped role | Helpdesk Administrator on the unit |
| Manage one group's members | Group → Owners | Make the user an owner |
| Undo a deletion | Deleted users / Deleted groups | Within 30 days |

> **Must know:** deleted users and Microsoft 365 groups can be restored for 30 days.

> **Exam trap:** deleting a user to "pause" them for a long leave loses the account after 30 days. Block sign-in instead.

## Licenses

Licenses can be assigned directly to a user or through **group-based licensing**, where every member of a security group (or Microsoft 365 group) gets the license. When you assign a license to a group you can turn off individual service plans, such as Exchange Online, for all members at once. You assign and remove licenses in the **Microsoft 365 admin center**.

Things that go wrong, and why:

| Symptom | Cause | Fix |
|---|---|---|
| Assignment fails for some users | No (or unsupported) usage location | Set the usage location |
| Members of a nested group get nothing | Group-based licensing ignores nested groups | License the inner group directly |
| Cannot remove a license on the user | It is inherited from a group | Remove the user from the group, or change the group's license |
| Not enough licenses | All purchased seats are used | Buy more, or free seats |

Microsoft Entra ID P1 adds Conditional Access, dynamic groups, group-based licensing and hybrid features such as password writeback. P2 adds Privileged Identity Management and ID Protection.

> **Must know:** group-based licensing applies only to direct user members of the group.

> **Exam trap:** an inherited license cannot be edited on the user. Change it at the group.

## External users and B2B collaboration

Guests are invited one by one or with Bulk invite. What they can do, and who can invite them, is set in **External collaboration settings**:

| Setting | What it controls |
|---|---|
| Guest user access | What guests can see in the directory (most restrictive: only their own objects) |
| Guest invite settings | Who can invite: everyone, members and admins, only users in specific admin roles (such as Guest Inviter), or no one |
| Collaboration restrictions | Which domains can be invited: any, all except a deny list, or only an allow list |
| Email one-time passcode | Lets guests without an Entra or Microsoft account sign in with a code |

**Cross-tenant access settings** go further, per partner organization, and control inbound and outbound B2B collaboration and trust of the partner's MFA.

? Only invite people from partner.com → collaboration restrictions, allow only that domain
? Only admins and Guest Inviters may invite → guest invite settings
? Guests must not browse the directory → guest user access, most restrictive
? A guest became an employee → change User type to Member

> **Must know:** collaboration restrictions decide which domains; guest invite settings decide who invites.

> **Exam trap:** Conditional Access controls how users sign in to apps. It is not the tool for limiting which domains can be invited.

## Self-service password reset

SSPR lets users reset a forgotten password themselves. It is enabled per tenant with a scope: **None**, **Selected** (one group) or **All**. Administrators are always enabled for SSPR, with a stricter two-method policy, whatever the scope says.

| Setting | Options |
|---|---|
| Scope | None, Selected (one group), All |
| Number of methods to reset | 1 or 2 |
| Methods | Authenticator notification or code, email, mobile phone, office phone, security questions |
| Registration | Require users to register when signing in; days before reconfirming |
| Notifications | Notify users on resets; notify all admins when another admin resets |
| On-premises integration | Password writeback (Microsoft Entra Connect or Cloud Sync) |

Security questions are not allowed for administrators. For synchronized users, the new password reaches on-premises AD DS only with **password writeback**. Cloud-only SSPR needs licensing such as Microsoft Entra ID P1 or Microsoft 365 Business Standard.

User forgets password → SSPR portal → verify registered methods → new password → writeback to AD DS (hybrid users)

> **Must know:** password writeback is what makes a cloud reset work on premises for hybrid users.

> **Exam trap:** setting the SSPR scope to one group does not take SSPR away from administrators; admin roles always have their own SSPR policy.

## Check yourself

1. Only the support team should be able to use self-service password reset. What do you configure?
   - [ ] A Conditional Access policy that requires MFA for members of the support group
   - [x] SSPR with the Selected scope, set to the support group
   - [ ] An administrative unit for the support team
   - [ ] Password writeback for the support team
2. A license assigned to group Sales does not reach members of group Sales-EU, which is a member of Sales. Why?
   - [x] Group-based licensing does not apply to nested groups
   - [ ] Sales-EU must be a Microsoft 365 group
   - [ ] Every user in Sales-EU must also hold the License Administrator role
   - [ ] Licenses reach nested groups after 24 hours
3. Guests must only be invited from one partner's domain. Where do you set this?
   - [ ] Cross-tenant access settings, outbound
   - [ ] The Guest Inviter role
   - [x] External collaboration settings, collaboration restrictions with an allow list
   - [ ] A dynamic membership group that matches users by the partner's mail domain and grants them access
4. You invite a partner with Microsoft Entra B2B collaboration. What is the user type of the new account?
   - [ ] Member
   - [x] Guest
   - [ ] External
   - [ ] Partner
5. You must license 400 users and have new hires licensed automatically. What do you use?
   - [ ] Conditional Access
   - [ ] An administrative unit
   - [x] Group-based licensing on a group
   - [ ] A custom directory role that includes the license assignment permission
6. Assigning a license to a user fails. Which user property must be set first?
   - [ ] Department
   - [ ] Job title
   - [ ] Manager
   - [x] Usage location
7. Which license does a dynamic membership group need?
   - [x] Microsoft Entra ID P1 or P2
   - [ ] Microsoft Entra ID Free
   - [ ] No license at all
   - [ ] Only an active Azure subscription with an owner
8. A group has a dynamic user membership rule. How do you add one extra user to it?
   - [ ] Add the user on the Members page
   - [x] Change the rule so the user matches it
   - [ ] Assign the user the Owner role on the group
   - [ ] Invite the user as a guest
9. A team needs a group with a shared mailbox, a calendar and a SharePoint site. Which group type?
   - [ ] Security
   - [ ] Mail-enabled security
   - [x] Microsoft 365
   - [ ] Dynamic device
10. You add the custom domain contoso.com to your tenant. Which DNS record proves you own it?
   - [ ] An A record
   - [ ] A CNAME to the tenant
   - [ ] An SRV record that points to the tenant's sign-in endpoint
   - [x] A TXT or MX record with the value Entra gives you
11. Self-service password reset is set to Selected, with one group. Which non-admin users can use it?
   - [x] Only members of that group
   - [ ] Every user in the tenant
   - [ ] Only guest users
   - [ ] Only Global Administrators
12. A user was deleted by mistake. How long can you restore it from Deleted users?
   - [ ] 7 days
   - [x] 30 days
   - [ ] 90 days
   - [ ] 180 days
