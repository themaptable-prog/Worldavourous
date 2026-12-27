# Worldavourous · v2026.12.28.2

A local-first campaign notebook, atlas, world workshop and live handout service. This is a first runnable release for a private playtest. Source, artwork and launchers are included. No Cloudflare account credentials or pre-existing campaign files are included.

## Start on Windows

1. Extract the entire ZIP to a folder you can write to. Keep the files together. Open **Start-Worldavourous.cmd** or open PowerShell in the extracted folder and run `./Setup-Worldavourous.ps1`.
2. Choose **1** for local use. Node.js 24 LTS is recommended. The launcher can offer to install it with winget if missing. No npm downloads are needed to use the local app once Node is installed. The browser opens at [127.0.0.1:8799](http://127.0.0.1:8799/). Keep the terminal open during first use. Ctrl+C stops the launcher.
3. Choose **Open sample world** for the populated Salt Coast, or **Create universe** for a blank universe. Use **Universes & backups** to switch, branch or restore. Use a regular browser profile with site storage enabled.
4. For online registration and multiplayer, read [CLOUDFLARE.md](CLOUDFLARE.md) and choose **3**. Use the deployed HTTPS site for live sessions. Never expose the local launcher to the internet.

On other platforms with Node installed, run `node setup/local.mjs` in this folder. Opening public/index.html directly from a file manager will not work. If PowerShell policy restricts scripts, use an approved PowerShell environment. On a personal Windows computer, review the downloaded files and use Properties → Unblock on the trusted ZIP before extracting it if applicable. The launcher does not change machine execution policy.

**Local and deployed sites have separate storage.** To move a universe, export an encrypted backup on the original site and restore it on the other site. Sign-in does not synchronise worlds. Make a backup before switching hostname, computer, browser or browser profile. Use the same scheme, address and port when returning locally.

## At the writing desk

- **Build** keeps the current entry between the universe list and reference desk. Use **New record** for towns, people, regions, nations, families, faiths, items, rules, magic, services and more. Answer selected prompts in **Develop** or choose free writing. Unanswered prompts create no blocks.
- Hover words to see up to three references. Click or tap to inspect the full list, including plain words. Search with / outside an input. Record names and aliases of several words are also indexed. Select a category or tag, switch to repeated mentions, or adjust title, common tag and frequency weights. The editor previews matches as you type. Saving a block refreshes the affected record. The index records first use and word positions. Archiving the original record removes its first-use pointer. A rebuild after that can move first use to the earliest surviving record.
- **Connect** adds directional relationships. **Claims** separates what is believed from the DM’s assessment and evidence. **Timeline** uses numeric days and distinguishes plans from committed outcomes. **Archive** removes a record from active data. There are eight content undo steps, not a permanent bin. Undo does not reverse grants. Restore or update them separately.
- **Atlas** accepts local map images. Tap to place a pin and write a private note. The linked entry can hold text, images, sound and video. Removing the pin leaves its written note. To release a map, attach an independently safe image. Do not share a master image with secret labels.
- **Workshop** includes population, travel, supply pressure, a linked settlement outline, a goods and services ledger, a recurring supply route and a session poll. Model one active recurring route at a time. Check the preview before posting. Closing stock carries into the next period. The entries are planning estimates. Descriptive relationships and the individual ledger do not automatically simulate the whole economy. The DM writes consequences and history.
- **Appearance** pairs Dark with Tideglass, Light with Willowreach, Parchment with Sunroad and Celestial with Nightfall. All use the enhanced Moonbook icon.
- **Connected tools** reserves space for TableVeil and D&D Beyond / Wizards. These controls are informational. There is no external authorisation, import or sync.

## At the table

1. Open the deployed site, sign in on the creator device, open a universe, then select **Run → Start hosting**. Keep the source device online and awake. You can host without an atlas or encounter loaded.
2. Choose **Invite**. A blank email gives a reusable application link for players. An email gives an account-bound invitation for one seat, with the selected role. Invitations expire in four hours at most and stop working when the room closes. Send copied links only to appropriate people.
3. Each guest opens the link, signs in and requests admission. Compare their displayed device code through a separate trusted conversation, especially for public links. Admit only the intended participant. A link alone does not grant a handout. Revoke pending invitations and remove active seats separately.
4. Choose **Prepare reveal** from the source record. Select recipients and blocks. Edit the handout headings and excerpts to remove spoilers. Attachments are excluded unless explicitly selected, including when amending. Selected originals include all embedded metadata. Use a separately edited copy when needed. The user who clicks reveal is responsible for what the selected text or image discloses.
5. Select **Prepare only** or **Reveal now**. A delegated DM sees a prepared title and can trigger the release only when the owner checks that permission. **Player** is the owner’s preview, with local preview seats for practising. Local preview seats never map automatically to real users. For live recipients, admit the intended account and use its seat.
6. **Run** shows acknowledgements for the latest transfer. Amendments and withdrawals issue a new view. If another grant covers the same passage, that passage remains available. Released snapshots do not follow later source edits. Use **Use current source text** during amendment to replace an earlier excerpt. Withdraw prior releases before granting different material to the same returning account.
7. **Copy path** in Build is a private author bookmark and may contain a search term. Keep it private. A newly created public player invitation enables **Copy player invitation to this page** in Run. It opens the approved handout first if available. The link still requires a live host, sign-in, admission and an active release.
8. Guests can search their received material, vote on sent slots, keep a personal journal and submit notes. Co-DMs can propose content for the owner to save. DMs can also trigger delegated releases. An invited Host can end the room. The source owner retains final control over admission, the master universe and edits. There is no remote master editor or automatic host migration.

## Storage and privacy

The app caches its static files for offline startup. Each browser stores its local database encrypted with a non-exportable AES-GCM key in IndexedDB. This transparently unlocks when the browser opens the app. Someone with access to that unlocked browser can open the local worlds, even after online sign-out. Use separate OS or browser profiles on shared devices. Do not give players the author’s browser as a guest display.

Universe backups use a fresh salt, PBKDF2-SHA256 with 600,000 iterations, and AES-256-GCM. Use a unique passphrase of 12 or more characters and save it separately. Test restoration. Backups include private content and release history. Restore creates an independent copy with earlier releases archived and no active audience. Personal journals and profile names are local to the device and outside universe backups. Online account deletion removes service membership, pending login challenges, devices, and that account’s local profile and journal here. It does not erase other devices, offline universes or other people's copies.

The service receives a destination email while sending. It retains a keyed lookup for matching, random account identifiers, device session digests, limited rate counters and expiry times. Email delivery, network and Cloudflare operational metadata are outside end-to-end encryption. The app stores no provider passwords. The local display name and journal are kept in the encrypted browser store. Hosted handouts and guest responses use TweetNaCl authenticated public-key boxes with fresh connection keys. The Worker relays ciphertext. The client code, delivery channel and verified key comparison are trusted. This build has not had an independent security audit.

**Limits.** One small-group Durable Object coordinates account operations and in-memory live rooms. Up to 24 concurrent guest connections per room. The source device sends a full replacement view for each change. Keep portfolios small. Each file is limited to 8 MiB, with a roughly 30 MiB serialised live view limit per seat. Base64 encoding, undo and media consume memory. Static files and delivered bytes cannot be recalled from screenshots or recordings. A dropped connection removes the guest view when detected, normally at once or after a heartbeat timeout of about 30–42 seconds. A suspended tab rechecks on return. Closing, sleeping, updating or losing the host can end a session. Reopen hosting and issue new invitations as needed. Backend services do not keep offline handouts. Keep regular independent backups.

## Development

- The public directory is the complete browser client. It needs no front-end build step. The Worker entry point is worker.js.
- Run `npm ci` then `npm test` for local regression tests. Run `npm run dev` for the Cloudflare emulator without a mail sender. The Windows launcher uses a static loopback server for offline writing.
- For app updates, change the version constant and the service worker cache name. Keep the same dedicated Worker name, Durable Object class, migration history, domain and manifest ID. Close previous app tabs to activate a waiting service worker.
- TweetNaCl is bundled locally. See LICENSE-nacl.txt and package-lock.json. No third-party campaign materials are included.
