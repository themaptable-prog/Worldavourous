# Cloudflare installation and updates

Start in the extracted directory. **Start-Worldavourous.cmd** opens the same menu as **Setup-Worldavourous.ps1**. On Windows use PowerShell 5.1 or newer. PowerShell 7 and Node 24 LTS are recommended. Node must be at least 22.13.0. Use a normal user terminal.

| Menu | PowerShell command | Effect |
|---|---|---|
| 1 | `./Setup-Worldavourous.ps1 -Mode Local` | Serves only the browser files on the loopback interface. |
| 2 | `./Setup-Worldavourous.ps1 -Mode Check` | Installs the locked npm packages, runs eight checks and compiles a Worker without publication. |
| 3 | `./Setup-Worldavourous.ps1 -Mode Deploy` | Repeats the checks, signs in with Wrangler, collects configuration, compiles the chosen setup, asks for DEPLOY and verifies the live site. |
| 4 | `./Setup-Worldavourous.ps1 -Mode Doctor` | Checks a deployed hostname. No login or site changes. |

Use `-Offline` with Check only when npm already has the packages cached. It applies to package installation. Cloudflare login, deployment and diagnosis still require network access.

## Inputs and decisions

1. **Account number.** Wrangler opens its browser login if needed. Use the Cloudflare account that controls themaptable.com. The script lists the accounts available to that login and asks for the matching number. Verify the displayed email and account. If the CLI already uses another account, stop and run `node ./node_modules/wrangler/bin/wrangler.js logout` and then `node ./node_modules/wrangler/bin/wrangler.js login`. Check whether your terminal has an API token configured before changing logins. Do not paste credentials into the script or chat.
2. **DNS zone.** Default is themaptable.com. Enter only the root domain. On Windows the script checks public nameservers when Resolve-DnsName is available. Confirm the dashboard shows Active. If the zone is missing, add it in Cloudflare and review the imported records. If GoDaddy is still the registrar, set its nameservers to exactly those assigned to the zone and wait for activation. Keep existing MX and other services. This installer does not delete zones or change the registrar.
3. **Public site.** Default is worldavourous.themaptable.com. This leaves the root available. Use a dedicated free hostname or your existing Worldavourous hostname for updates. Existing CNAME records can block a Worker custom domain. Choose another hostname if there is any doubt. Cloudflare creates the custom-domain route and manages its certificate on deployment.
4. **Worker name.** Default is worldavourous. Choose a unique dedicated name and keep it for updates. Reusing another application’s Worker could replace its code and routes. The service provisions its SQLite-backed Durable Object through the bundled migration. There is no separate D1, KV, R2 or external email key to create.
5. **Email sending.** Open Cloudflare → Compute → Email Service → Email Sending. Choose Onboard Domain for themaptable.com if needed. Review the proposed DNS records, complete verification and check that sending is enabled. Type READY in the script only after this is done. Outbound sending does not require changing inbound routing. The free plan limits delivery to verified destination addresses. For unrestricted invitations, check the current Workers Paid offering. The installer cannot accept billing changes for you.
6. **From address.** Default is hello@themaptable.com. Enter an address on your enabled domain. The script restricts the Worker email binding to that sender. Choose a monitored address if you want to receive replies. The Cloudflare account login is separate.
7. **Save your settings.** Keep wrangler.live.json private. It contains the chosen account ID, site and sender. It is ignored by Git, along with local reports and environment files. Wrangler maintains its own authentication outside the application. For an update in a fresh extracted folder, copy only your previous wrangler.live.json beside the new script and rerun Deploy. The script regenerates the deployment configuration from the current release.
8. **Publication.** Check the complete summary. Type DEPLOY only when those destinations are correct. Press Enter to stop before publishing. Publishing exposes the app shell to visitors. Registration is open to addresses the mail service can deliver to. Campaigns stay on the source device. The owner still approves live connections.
9. **Verify.** The installer checks the HTTPS page, release number, Durable Object database response and sender binding. Those checks cannot prove message delivery. Open the site in your browser, request a real email sign-in and follow the link in the requesting browser and profile within 10 minutes. If the mail client opens another browser, use Account → Open invitation or sign-in link in the original one. Start a room and test an invitation with a second account before your first game.

## Troubleshooting

On a failure copy only the block between WORLDAVOUROUS SUPPORT START and END, also in .setup/support.txt. The script offers to put that block on the clipboard. It deliberately omits raw logs, email addresses, account numbers, URLs, filesystem paths and tokens. Include the menu choice and what you expected. Do not paste sign-in or invitation links.

| Result | First action |
|---|---|
| NODE or PACKAGE | Install current Node LTS, reopen the terminal, check npm access and run Check from a clean extraction. |
| BUILD or CHECK | Verify that public, tests, worker.js and the lockfile are present. Re-extract the ZIP. |
| ACCOUNT or LOGIN | Check Wrangler identity, membership and permission to deploy Workers and edit the target routes. |
| DNS | Check zone activation, hostname use, existing CNAME records and nameservers. Leave unrelated DNS untouched. |
| MAIL or MAIL_SEND_FAILED | Confirm Email Sending and sender domain, verified destinations, quota and plan. On the free plan add the test recipient as a verified destination. |
| DEPLOY | Verify target identity and route permissions. Check existing Worker and custom-domain assignments before retrying. |
| HEALTH | The release may be deployed already. Wait for DNS and TLS and run Doctor. Check the Worker bindings and custom domain in the dashboard. |

Rollback applies to Worker code. Save an encrypted backup before updates. Review the previous deployment in Workers & Pages → your Worker → Deployments. Check migration compatibility before selecting a previous version. Avoid deleting the Worker or Durable Object when trying to fix a route. A Worker rollback cannot restore a browser database.

## Official references

- [Worker custom domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
- [Static assets](https://developers.cloudflare.com/workers/static-assets/)
- [Durable Object migrations](https://developers.cloudflare.com/durable-objects/reference/durable-objects-migrations/)
- [Email Service](https://developers.cloudflare.com/email-service/) and [send bindings](https://developers.cloudflare.com/email-service/configuration/send-bindings/)
