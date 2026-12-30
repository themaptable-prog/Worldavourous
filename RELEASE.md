# Worldavourous 2026.12.30.1

## Getting started

The main site has one starting action. Installation, online play and a local copy are independent options. Open the sliders button or add ?setup to revisit the page. The ?setup=install, ?setup=play and ?setup=server links open the relevant option. Source files and publishing tools are in the footer. Existing libraries, invitations and sign-in approvals are preserved.

## Sign-in from any email browser

Keep the requesting session open. Check that the reference in the email matches before opening the one-use link. No code entry is required. The standalone page approves the request without launching the application or signing in the email viewer. Switch back to the requesting app if it was paused. Approval expires after ten minutes. Existing signed-in devices remain authorised. Request fresh links after upgrading.

## Upgrade the existing service

1. Export a password-protected universe backup from each site or local address in use. Export personal journals separately. End live sessions before deploying. A Worker update can close rooms.
2. Put the private Worldavourous-Setup-v2026.12.30.1.ps1 beside the previous owner installer. The script looks for Worldavourous\.setup\target.json in that folder. Use a writable location outside a repository. Review the file and run it in PowerShell 7.2 or newer with `.\Worldavourous-Setup-v2026.12.30.1.ps1`. Use browser sign-in for GitHub CLI and Wrangler if asked. No account password or API key belongs in the script.
3. The fixed targets are themaptable-prog/Worldavourous on main, Pages from /docs and worldavourous.themaptable.com. The script compares managed paths with the previous release, refuses unexpected edits and pushes without force. It uses a temporary working directory. If the saved target is missing, confirm the existing Worker and sender before proceeding. For other projects use the general Install-Worldavourous.ps1.
4. After publication checks, enter a recipient address you control for one real test message. Press Enter to skip. The test has no sign-in link. The temporary permission expires after 30 minutes. Test failure leaves deployed files in place. Use `-VerifyOnly` for a read-only check, `-SkipMail` to omit the prompt, or `-MailTest` for another test. That last option republishes the Worker with a fresh temporary permission even when the version is current.
5. Share only the support block from Worldavourous\.setup\support.txt if something fails. Keep the local settings, sign-in links and vault private. If the app looks old, close all windows for that origin and reopen the app. Preserve browser site data.

## Mail troubleshooting

The health endpoint checks that the binding exists. The send operation reports a separate result. Acceptance by the service does not confirm inbox delivery. Check Cloudflare Email Sending activity and spam filtering if a message is missing.

| Result | Next check |
|---|---|
| E_SENDER_DOMAIN_NOT_AVAILABLE or E_SENDER_DOMAIN_NOT_CONFIGURED | Check that the sending domain is onboarded in the correct Cloudflare account. Review the proposed sender records and verification status. |
| E_EMAIL_SENDING_NOT_READY | Wait for verification and check the records in Email Sending settings. |
| E_RECIPIENT_PLAN_RESTRICTED | Use a verified destination for the test. Check plan eligibility for other recipients. |
| E_RECIPIENT_NOT_ALLOWED or E_SENDER_NOT_VERIFIED | Compare the binding restrictions with the addresses. Confirm sending domain onboarding. |
| E_RECIPIENT_SUPPRESSED or E_DELIVERY_FAILED | Check the activity and suppression details for that destination. |
| MAIL_UNKNOWN | Check the Cloudflare log for the UTC time in the support block. |

The installer leaves billing, recipient verification and sender DNS decisions with the owner. [Cloudflare error reference](https://developers.cloudflare.com/email-service/api/send-emails/workers-api/) and [troubleshooting](https://developers.cloudflare.com/email-service/reference/troubleshooting/).

## A first campaign session

1. Open the Salt Coast sample. In Build, select **Salt Road**, pin the term and expand View matches. Each excerpt opens the occurrence in context. **Resolve & rank** selects preferred meanings and the universe rules. Use the separate sliders for exact matches, shared tags and frequency. Existing worlds retain recorded first uses. Where previous versions discarded history, surviving order starts from migration.
2. In Studio, open **Connections** to follow a possible relationship or confirm a named link. Add an Evidence detail to Mara Vale and link the road and Highmere. Put the rumour and private correction in separate fields. Dossiers are private. Write the outward-facing text as its own Build block. Use the timeline to record the result after play. Calendar months have a uniform length.
3. In Economy, add salt inventory at Greyhaven and a route to Highmere via Salt Road with Mara as carrier. Preview a closure, change alternatives and check demand before posting. Orders run in list order and compete for the same stock. Production runs in inventory order. There is one input per recipe. The DM chooses when to post a period and advance the calendar. Workshop estimates and its original ledger remain independent.
4. In Atlas, add an image, set width in kilometres and choose a parent map. Draw paths, regions or fog. Use **Player edition** to render a separate snapshot on a blank chart or a safe matching background. Check selected marks and enter public labels. Save the snapshot, then enable its attachment in Prepare reveal. Check the page title and preview before sharing. Snapshot changes require a new release or amendment.
5. Use **Run → Prepare** for session focus and agenda. Save a private recap after play. For loopback hosting, sign in on the Cloudflare site in the same browser and approve the local host popup. Keep both windows open. Close either to end hosting. This relay targets the existing Worldavourous service. Public links still require sign-in, admission and grants.
6. The owner can change an admitted role for this connection. Player and Co-DM submissions go to the owner. DMs can trigger designated prepared items. A Host can end the room. Removing a device leaves its account grants intact. Remove an account from releases to withdraw future access. Revoke unneeded invitations separately. A recipient may retain previously received copies.

## Limits and acceptance

This is a playtest release. Check real inbox delivery and invitation links on the intended account, Windows startup registration and uninstall, Android suspension and updates, and the cross-origin hosting popup before relying on them. Test a large campaign on actual devices. The app encrypts the local vault and uses encrypted guest messages. Email addressing and operational metadata remain visible to the service. The local lock is optional and has no password reset. Links to private material contain local navigation context. Share only player invitation links. Media presentation displays the selected asset on the current screen. Screen sharing a private editor can expose other material.

The general limits in README.md apply. TableVeil, Wizards and D&D Beyond remain placeholders.

