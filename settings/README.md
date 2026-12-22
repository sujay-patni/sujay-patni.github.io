# Portfolio default

The static portfolio defaults to Terminal. The other options are Classic Terminal and Personal. In Classic Terminal, the `themes` command also changes the colour palette. Hold the name for one second, triple-tap it, press Alt+Shift+D or enter `design` in Terminal. A choice in this menu affects only that browser. Use site default removes the override.

## Optional one-time setup

1. Create a Cloudflare D1 database and run `schema.sql`. Bind the database to a dedicated Worker as `DB`. Use `worker.mjs` as the Worker module.
2. Register a dedicated GitHub OAuth app with callback `https://<worker-host>/callback`. Set the Worker variables `GITHUB_CLIENT_ID` and `OWNER_ID` (the owner's numeric GitHub user ID as a string). Set `GITHUB_CLIENT_SECRET` as a Worker secret. Keep it out of GitHub Pages and all NEXT_PUBLIC variables.
3. Set the portfolio repository variable `NEXT_PUBLIC_PORTFOLIO_SETTINGS_URL` to the HTTPS Worker origin and build the site once. For local tests put the origin in .env.local.

The hidden Appearance menu links to /admin on the Worker. Sign in with the owner's GitHub account, then choose a default. The public /design endpoint reads the saved setting on each new load without caching. A change needs no site rebuild. The Worker stores only a digest of a short-lived session and the design. The GitHub token stays on the Worker for the sign-in request. If the endpoint fails the portfolio remains usable with Terminal or the visitor's stored choice.
