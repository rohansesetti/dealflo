# Dealflo preview

This runs the real app with sample data, so you can click through every role without deploying anywhere.

## Open it
1. On GitHub, open the repo, click **Code → Codespaces → Create codespace on main**.
2. Wait a couple of minutes the first time while it installs. A browser tab opens with Dealflo. If it doesn't, open the **Ports** tab and click the globe next to port 3000.
3. Go to **Log in**, click **Load the demo data**, then pick any account to log in as it in one click.

Every demo account also works with its email and the password `dealflo-demo-1`.

## Speed and live updates
- The preview starts at once with the development server, then builds a fast version in the background (about two minutes) and switches to it. After that, pages load near-instantly. The terminal says when it has switched.
- While the codespace is open it checks GitHub every minute for new commits on its branch, rebuilds in the background and swaps over when the new version is ready (refresh the page to see it). If a new version doesn't build, the last good one keeps running.
- To preview a branch before it's merged, run `git checkout <branch-name>` in the terminal.
- If you're editing files in the codespace yourself and want changes to show as you type, stop the preview (Ctrl+C) and run `DEALFLO_PREVIEW_MODE=dev bash .devcontainer/live.sh`.

## Good to know
- Everything is sample data, stored only in this codespace. **Reset the demo data** on the login page starts over.
- Emails aren't sent: they're printed in the terminal, so password reset and confirm links can be clicked from there.
- To show someone else, in the **Ports** tab right-click port 3000 → **Port visibility → Public** and send them the address. Switch it back to Private afterwards.
- Codespaces stop after 30 minutes without use and restart from the same place. Personal GitHub accounts get free hours each month.
- Two-step login for the team is switched off in the preview so demo logins are one click. It's on for the live site.

## On your own computer instead
With Node.js 20 or newer: `cd web`, `npm install`, `cp .env.demo .env.local`, then `npm run preview` (fast) or `npm run dev` (changes show as you edit), and open http://localhost:3000.

## Pitch deck reader
Founders can upload their deck on their deal page and the figures are pulled out for them to check. It needs an Anthropic API key: add `ANTHROPIC_API_KEY=` to `web/.env.local` (and to the live site's settings). Without it, founders type the figures in.
