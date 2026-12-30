# Worldavourous · v2026.12.30.1

A local-first campaign notebook, atlas, world workshop and live handout service. This is a first runnable release for a private playtest. Source, artwork and launchers are included. No Cloudflare account credentials or pre-existing campaign files are included.

See [the upgrade and campaign guide](RELEASE.md) for this version. The fixed-destination owner upgrade is distributed separately.

## Start here

Open the [main site](https://worldavourous.themaptable.com/?setup) and choose **Start in browser**. Choose **Create universe** or **Open sample world**. No installer or email is needed. Return to setup with the sliders button.

| Goal | What to use |
|---|---|
| Write, plan, draw maps or preview what players see | The browser includes the full editor. Wait for **Ready for offline writing** before disconnecting. |
| Launch from the desktop or home screen | Install the Chrome app from the same address and Chrome profile to keep using your library. |
| Invite players, host a room or join live | Sign in on the main site. Keep the host connected and reveal only what you choose. Signing in does not sync worlds. |
| Open the site without internet even in a fresh browser | Run the optional Windows or Android server. This serves the site to your own device and uses a separate browser library. |

**Switching addresses** — Back up in the original library first. A new browser profile, the GitHub Pages copy and a local address each have their own worlds. New visitors to the GitHub setup page are offered the main site. Returning users keep their existing library.

## Optional downloads and publishing

**For a separate deployment or bundled downloads, use Install-Worldavourous.ps1.** Save the single file in its own writable folder on Windows. Verify its SHA-256 against the release list from a trusted copy. Open PowerShell there and run `.\Install-Worldavourous.ps1`. For an internet-marked file, review it before using Properties → Unblock if your computer allows it. The installer leaves execution policy unchanged. Use a normal account. PowerShell 7 is recommended.

| Main menu | What happens |
|---|---|
| 1. Windows server | Opens the bundled x64 program. Choose 1 in the server window to run once, 2 to install or update browser launch, 3 for IP and port, 4 to remove browser launch. |
| 2. Cloudflare and GitHub | Select the repository and visibility, then approve Cloudflare. A successful deployment and health check lead to GitHub sync and optional Pages. |
| 3. Cloudflare | Deploy or update the full online service. |
| 4. GitHub | Sync source, static client and downloads. Enable Pages if you want a public setup page without the account service. |
| 5. Extract | Unpack the release into a versioned folder, including public/downloads. |
| 6. Check | Install locked development dependencies, run tests and compile the Worker without publishing. |
| 7. Doctor | Check HTTPS and service bindings for a published deployment. |
| 8. Exit | Close setup. |

Use arrow keys and Enter or select a number. Approvals default to No. Where a value is needed, the installer offers a suggested value and a custom option. Browser authentication, DNS, verified email and operating system approvals stay under your control. Read [CLOUDFLARE.md](CLOUDFLARE.md) before publishing.

## Server and Chrome app

- Windows can also run **Worldavourous-Server-x64.exe** alone. No Node, Git, Python or Linux installation is required for local use. This build is unsigned. The single EXE embeds the client. Run from the PowerShell menu to include the full set of local downloads. An isolated EXE links to the default published site for downloads.
- The default [local address](http://127.0.0.1:8799/) opens the getting started page on a first visit. Use **Continue locally**, then create a universe or open the populated Salt Coast sample. Returning users go to their last world or home. The sliders button reopens setup. Append `?setup` to the site root to force the setup view, or `?home` for home.
- **Install the Chrome app** offers a button that invokes Chrome's install offer when available and otherwise opens instructions. Run from HTTPS or the local server. Let the app finish loading online before relying on offline access. The installed app can display the cached editor even if the underlying server is stopped. Use **Check this device** for current server status.
- Windows option 2 installs for the current user under `%APPDATA%\Worldavourous` and registers `worldavourous://start` under the current user's Software\Classes. After registration, use **Start installed server** on the setup page. The browser may request approval. Close the server console to stop. To update, close the old instance and run option 2 from the new release. To uninstall, use option 4 and then remove the application folder after backing up.
- On a hosted site allow local network access only if you want the status probe. A blocked probe and an offline server look alike. The page remembers a successful check and can open a running server on return if you enable that preference. The probe checks the specified app port and the next port for a phone manager. For reliable hosted checks choose 127.0.0.1. There is no LAN listener, remote desktop, port forwarding or remote shell.

## Android and Debian

1. The simplest phone setup is the hosted Chrome app. For a phone that also runs its own local server, install [Termux](https://f-droid.org/packages/com.termux/) and open **Run a local server → Install, start or update the server → Android** on the setup page. Configure the loopback IP and port under **Advanced server settings**. Keep 127.0.0.1 and 8799 unless there is a conflict. Check that 8800 is free for the browser manager. The server binds only to this device.
2. Review and paste the page's command in Termux. The browser checks the local service. The script checks Termux, proot-distro and the default Debian container. It offers to install missing components. It needs the normal Termux environment or a Debian account with Python 3, curl and CA certificates. Installing Debian packages requires apt privileges. If a customised Debian already runs, execute the installer there directly.
3. For a file-service transfer, copy **install-phone.sh** to the Debian home directory and run `bash "$HOME/install-phone.sh"`. From Termux itself use the same command with the correct downloaded path. To supply an update source, append a trusted HTTPS project root ending in a slash, e.g. `https://worldavourous.themaptable.com/` after deployment. Without that argument, re-run an updated file to upgrade. Keep the script in LF format.
4. Use `wv` in Termux, or `wv-world` if the first name was taken. The commands are `start`, `status`, `stop`, `restart`, `configure`, `update` and `exit`. On plain Debian use `~/.local/bin/worldavourous` instead. A direct Debian start runs in the foreground. Keep that session open. Android may stop background work. Use `wv start` after reboot or process termination.
5. The [phone manager](http://127.0.0.1:8800/) starts, stops and restarts the app while the manager is running. The manager stays reachable after **Stop server**. Use `wv exit` to stop both. Phone management is for the server on that phone. It cannot remotely administer a Windows machine.
6. Updates check the saved site's release list, compare versions, verify the downloaded installer against its SHA-256 and retain the previous release under `~/.local/share/worldavourous/previous`. This checks transfer integrity. Only trust a site you control, as it also supplies the checksums. For troubleshooting check `~/.worldavourous.log` in Termux or `~/.local/share/worldavourous/service.log` on direct Debian. The file service only needs to reach the installer. Keep manager.key and browser data private.

**Each browser profile and server address has its own local vault.** World data lives in the browser. A file share, GitHub sync and online sign-in do not transfer worlds. Export an encrypted backup before changing a hostname, port, profile or device. Restore it from **Universes & backups**. Cloudflare provides the account and live handout service. GitHub Pages and the Windows and Debian servers run the local editor.

## At the writing desk

- **Build** keeps the current entry between the universe list and reference desk. Use **New record** for towns, people, regions, nations, families, faiths, items, rules, magic, services and more. Answer selected prompts in **Develop** or choose free writing. Unanswered prompts create no blocks.
- Hover words to see up to three references. Click or tap to inspect the full list, including plain words. Search with / outside an input. Record names and aliases of several words are also indexed. Select a category or tag, switch to repeated mentions, or adjust title, common tag and frequency weights. The editor previews matches as you type. Saving a block refreshes the affected record. The index records first use and word positions. Archiving the original record removes its first-use pointer. A rebuild after that can move first use to the earliest surviving record.
- **Connect** adds directional relationships. **Claims** separates what is believed from the DM’s assessment and evidence. **Timeline** uses numeric days and distinguishes plans from committed outcomes. **Archive** removes a record from active data. There are eight content undo steps, not a permanent bin. Undo does not reverse grants. Restore or update them separately.
- **Atlas** accepts local map images. Tap to place a pin and write a private note. The linked entry can hold text, images, sound and video. Removing the pin leaves its written note. Use Player edition to generate a separate chart from approved labels and drawings. Do not share a master image with secret labels.
- **Workshop** includes population, travel, supply pressure, a linked settlement outline, a goods and services ledger, a recurring supply route and a session poll. For multiple routes use Studio → Economy. Check the preview before posting. Closing stock carries into the next period. The entries are planning estimates. Descriptive relationships and the individual ledger do not automatically simulate the whole economy. The DM writes consequences and history.
- **Appearance** pairs Dark with Tideglass, Light with Willowreach, Parchment with Sunroad and Celestial with Nightfall. All use the enhanced Moonbook icon.
- **Connected tools** reserves space for TableVeil and D&D Beyond / Wizards. These controls are informational. There is no external authorisation, import or sync.

## At the table

**Email approval** — Keep the original tab or app open. Check the eight-character reference against your email before opening the link. Opening it in any JavaScript-enabled browser immediately approves that request. The original session signs in automatically when connected. Return to the app if your phone paused it. No code entry or confirmation button is needed. If you close the requesting tab, request a new email. Ignore unsolicited links and never forward one.

A plain mail preview fetch cannot approve a session. A scanner that runs JavaScript in a visible browser can approve a request. This is a limitation of automatic approval. The email viewer never receives the requesting session secret or a new account cookie.

1. Open the deployed site, sign in on the creator device, open a universe, then select **Run → Start hosting**. Keep the source device online and awake. You can host without an atlas or encounter loaded.
2. Choose **Invite**. A blank email gives a reusable application link for players. An email gives an account-bound invitation for one seat, with the selected role. Invitations expire in four hours at most and stop working when the room closes. Send copied links only to appropriate people.
3. Each guest opens the link, signs in and requests admission. Compare their displayed device code through a separate trusted conversation, especially for public links. Admit only the intended participant. A link alone does not grant a handout. Revoke pending invitations and remove active seats separately.
4. Choose **Prepare reveal** from the source record. Select recipients and blocks. Edit the handout headings and excerpts to remove spoilers. Attachments are excluded unless explicitly selected, including when amending. Selected originals include all embedded metadata. Use a separately edited copy when needed. The user who clicks reveal is responsible for what the selected text or image discloses.
5. Select **Prepare only** or **Reveal now**. A delegated DM sees a prepared title and can trigger the release only when the owner checks that permission. **Player** is the owner’s preview, with local preview seats for practising. Local preview seats never map automatically to real users. For live recipients, admit the intended account and use its seat.
6. **Run** shows acknowledgements for the latest transfer. Amendments and withdrawals issue a new view. If another grant covers the same passage, that passage remains available. Released snapshots do not follow later source edits. Use **Use current source text** during amendment to replace an earlier excerpt. Withdraw prior releases before granting different material to the same returning account.
7. **Copy path** in Build is a private author bookmark and may contain a search term. Keep it private. A newly created public player invitation enables **Copy player invitation to this page** in Run. It opens the approved handout first if available. The link still requires a live host, sign-in, admission and an active release.
8. Guests can search their received material, vote on sent slots, keep a personal journal and submit notes. Co-DMs can propose content for the owner to save. DMs can also trigger delegated releases. An invited Host can end the room. The source owner retains final control over admission, the master universe and edits. There is no remote master editor or automatic host migration.

## Storage and privacy

The app caches its static files for offline startup. Each browser stores its local database encrypted with a non-exportable AES-GCM key in IndexedDB. Enable the optional library passphrase to require an unlock when the app opens. Someone with access to that unlocked browser can open the local worlds, even after online sign-out. Use separate OS or browser profiles on shared devices. Do not give players the author’s browser as a guest display.

Universe backups use a fresh salt, PBKDF2-SHA256 with 600,000 iterations, and AES-256-GCM. Use a unique passphrase of 12 or more characters and save it separately. Test restoration. Backups include private content and release history. Restore creates an independent copy with earlier releases archived and no active audience. Personal journals and profile names are local to the device and outside universe backups. Online account deletion removes service membership, pending login challenges, devices, and that account’s local profile and journal here. It does not erase other devices, offline universes or other people's copies.

The service receives a destination email while sending. It retains a keyed lookup for matching, random account identifiers, device session digests, limited rate counters and expiry times. Email delivery, network and Cloudflare operational metadata are outside end-to-end encryption. The app stores no provider passwords. The local display name and journal are kept in the encrypted browser store. Hosted handouts and guest responses use TweetNaCl authenticated public-key boxes with fresh connection keys. The Worker relays ciphertext. The client code, delivery channel and verified key comparison are trusted. This build has not had an independent security audit.

**Limits.** One small-group Durable Object coordinates account operations and in-memory live rooms. Up to 24 concurrent guest connections per room. The source device sends a full replacement view for each change. Keep portfolios small. Each file is limited to 8 MiB, with a roughly 30 MiB serialised live view limit per seat. Base64 encoding, undo and media consume memory. Static files and delivered bytes cannot be recalled from screenshots or recordings. A dropped connection removes the guest view when detected, normally at once or after a heartbeat timeout of about 30–42 seconds. A suspended tab rechecks on return. Closing, sleeping, updating or losing the host can end a session. Reopen hosting and issue new invitations as needed. Backend services do not keep offline handouts. Keep regular independent backups.

## Development

- From the source directory use Go 1.23 or later and Python 3.10 or later. Run `go test ./...` and `python setup/package.py` to build the Windows x64 executable, Debian installer, source ZIP, one-file PowerShell installer and checksum list in `dist/`. The template in setup has no payload until packaging. Run the new installer to publish your changes. The prebuilt installer publishes only its bundled release.
- To try a source-only build, run `go run . --headless` and open the local address. For a static site copy the generated downloads from the installer's Extract action alongside the public client. The source-only directory has no release downloads.

- The public directory is the complete browser client. It needs no front-end build step. The Worker entry point is worker.js.
- Run `npm ci` then `npm test` for local regression tests. Run `npm run dev` for the Cloudflare emulator without a mail sender. The Windows launcher uses a static loopback server for offline writing.
- For app updates, change the version constant and the service worker cache name. Keep the same dedicated Worker name, Durable Object class, migration history, domain and manifest ID. Close previous app tabs to activate a waiting service worker.
- TweetNaCl is bundled locally. See LICENSE-nacl.txt and package-lock.json. No third-party campaign materials are included.
