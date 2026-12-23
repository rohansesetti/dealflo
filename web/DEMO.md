# Dealflo preview

This runs the real app with sample data, so you can click through every role without deploying anywhere.

## Open it
1. On GitHub, open the repo, click **Code → Codespaces → Create codespace on main**.
2. Wait a couple of minutes the first time while it installs. A browser tab opens with Dealflo. If it doesn't, open the **Ports** tab and click the globe next to port 3000.
3. Go to **Log in**, click **Load the demo data**, then pick any account to log in as it in one click.

Every demo account also works with its email and the password `dealflo-demo-1`.

## Live updates
While the codespace is open it checks GitHub every minute and pulls new commits for the branch it's on; the page reloads by itself. To preview a branch before it's merged, run `git checkout <branch-name>` in the terminal.

## Good to know
- Everything is sample data, stored only in this codespace. **Reset the demo data** on the login page starts over.
- Emails aren't sent: they're printed in the terminal, so password reset and confirm links can be clicked from there.
- To show someone else, in the **Ports** tab right-click port 3000 → **Port visibility → Public** and send them the address. Switch it back to Private afterwards.
- Codespaces stop after 30 minutes without use and restart from the same place. Personal GitHub accounts get free hours each month.
- Two-step login for the team is switched off in the preview so demo logins are one click. It's on for the live site.

## On your own computer instead
With Node.js 20 or newer: `cd web`, `npm install`, `cp .env.demo .env.local`, `npm run dev`, then open http://localhost:3000.
