# Publishing Worldavourous

Run `.\Install-Worldavourous.ps1` in a writable folder. Choose menu 2 for both services, 3 for Cloudflare alone or 4 for GitHub alone. The same actions can be selected with `-Mode Both`, `-Mode Deploy` and `-Mode GitHub`. Other modes are Local, Extract, Check and Doctor. Check accepts -Offline if the necessary npm packages are cached. It requires Node 22.13 or later. Node 24 LTS is recommended. The setup menu can offer winget installations for missing tools. These external installers may ask for additional approvals.

## GitHub

1. Git and GitHub CLI are needed for sync. Confirm the active account shown. If it is wrong, stop and use `gh auth switch`. Use the owning account or an organisation where you can create repositories. Select a dedicated repository, suggested name **Worldavourous**. Use an empty repository or one previously created by this installer. If inaccessible, check the spelling and account before creating a new repository. Choose public or private deliberately.
2. Choose Pages for a branded setup, app and download site from the default branch and /docs. Treat downloads and Pages as public even if the repository is private. Private repository Pages can require a paid plan. Cloudflare also serves the downloads. Pages is optional and has no account or multiplayer backend.
3. Approve sync. In combined mode the installer prepares the choices, then deploys Cloudflare before pushing to GitHub. If Cloudflare succeeded and the GitHub stage failed, use option 4. If a repository creation succeeded and a later step failed, select that existing repo again. Check GitHub Settings → Pages and Actions for deployment status.
4. On later releases the installer replaces the managed docs/ and source/ trees after confirmation. Do development in a separate checkout. The script clones a temporary working copy and pushes a regular commit. It refuses unmanaged nonempty repositories and never force pushes. It does not sync local campaign content. It uses public client assets and bundled source. The live Worker configuration, reports, auth caches and local databases are excluded.
5. Save installers side by side in the same writable parent folder. Settings and previous extracted sources are in Worldavourous/.setup. Extract uses a versioned working folder. Repeated extraction keeps prior source copies under before-*. Archive your changes and clear old copies when no longer needed.

## Cloudflare

1. **Account number.** Wrangler opens its browser login if needed. Use the Cloudflare account that controls themaptable.com. The script lists the accounts available to that login and asks for the matching number. Verify the displayed email and account. If the CLI already uses another account, stop and run `node ./node_modules/wrangler/bin/wrangler.js logout` and then `node ./node_modules/wrangler/bin/wrangler.js login`. Check whether your terminal has an API token configured before changing logins. Do not paste credentials into the script or chat.
2. **DNS zone.** Default is themaptable.com. Enter only the root domain. On Windows the script checks public nameservers when Resolve-DnsName is available. Confirm the dashboard shows Active. If the zone is missing, add it in Cloudflare and review the imported records. If GoDaddy is still the registrar, set its nameservers to exactly those assigned to the zone and wait for activation. Keep existing MX and other services. This installer does not delete zones or change the registrar.
3. **Public site.** Default is worldavourous.themaptable.com. This leaves the root available. Use a dedicated free hostname or your existing Worldavourous hostname for updates. Existing CNAME records can block a Worker custom domain. Choose another hostname if there is any doubt. Cloudflare creates the custom-domain route and manages its certificate on deployment.
4. **Worker name.** Default is worldavourous. Choose a unique dedicated name and keep it for updates. Reusing another application’s Worker could replace its code and routes. The service provisions its SQLite-backed Durable Object through the bundled migration. There is no separate D1, KV, R2 or external email key to create.
5. **Email sending.** Open Cloudflare → Compute → Email Service → Email Sending. Choose Onboard Domain for themaptable.com if needed. Review the proposed DNS records, complete verification and check that sending is enabled. Choose Yes for email readiness after verification. Outbound sending does not require changing inbound routing. The free plan limits delivery to verified destination addresses. For unrestricted invitations, check the current Workers Paid offering. The installer cannot accept billing changes for you.
6. **From address.** Default is hello@themaptable.com. Enter an address on your enabled domain. The script restricts the Worker email binding to that sender. Choose a monitored address if you want to receive replies. The Cloudflare account login is separate.
7. **Save your settings.** Keep wrangler.live.json private. It contains the chosen account ID, site and sender. It is ignored by Git, along with local reports and environment files. Wrangler maintains its own authentication outside the application. For an update in a fresh extracted folder, copy your previous wrangler.live.json to Worldavourous/.setup/target.json under the installer folder and rerun Deploy. The script regenerates the deployment configuration from the current release.
8. **Publication.** Check the complete summary. Choose Yes to publish only when those destinations are correct. Press Enter to stop before publishing. Publishing exposes the app shell to visitors. Registration is open to addresses the mail service can deliver to. Campaigns stay on the source device. The owner still approves live connections.
9. **Verify.** The installer checks the HTTPS page, release number, Durable Object database response and sender binding. Those checks cannot prove message delivery. Request sign-in from the hosted app and keep it open. Check the reference in the email against the one in the app. Open the matching link in any browser within ten minutes and return to the requesting session. Only that session can complete sign-in. Start a room and test an invitation with a second account before your first game.

## Troubleshooting

On a failure copy only the block between WORLDAVOUROUS SUPPORT START and END, also in Worldavourous/.setup/support.txt. The script offers to put that block on the clipboard. It deliberately omits raw logs, email addresses, account numbers, URLs, filesystem paths and tokens. Include the menu choice and what you expected. Do not paste sign-in or invitation links.

| Result | First action |
|---|---|
| EXTRACT or LOCAL | Verify the release checksum, close an older server and use a writable folder on x64 Windows. |
| GIT or SYNC | Check GitHub identity, CLI access, rights on the default branch and that the repository is dedicated to this release. |
| PAGES | Check Pages permissions and plan. Select the default branch and /docs in repository settings. |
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
