# Change the portfolio default

1. Sign in as the repository owner and open [Change portfolio theme](https://github.com/sujay-patni/sujay-patni.github.io/actions/workflows/theme.yml).
2. Click **Run workflow**, leave the branch on **main**, and select **Terminal**, **Terminal 2.0**, **Neo Terminal** or **Personal**.
3. Click **Run workflow** again. After the run succeeds, refresh in a private window. Allow about a minute for GitHub caching.

The workflow updates only [theme.txt](https://github.com/sujay-patni/sujay-patni.github.io/blob/portfolio-settings/theme.txt) on the separate `portfolio-settings` branch. For a direct edit, commit one word to that branch, either `classic` (Terminal), `terminal2` (Terminal 2.0), `terminal` (Neo Terminal) or `personal`. The file is public. Only give repository write access to people you trust to change it. Keep the branch separate from `main`. No Pages rebuild is needed.

To open Appearance, hold the name for one second, triple-tap it, press Alt+Shift+D or enter `design` in any terminal theme. A visitor's selection takes priority until they choose **Use site default**. The management link opens GitHub, which checks permissions. The website only reads the file and never stores GitHub credentials.

Each build reads this setting and uses it for the static page, falling back to Neo Terminal if GitHub is unreachable. The browser applies the saved preference or last known default while fetching the current setting. After a change, first-time visitors briefly see the previous layout until the next deploy, which the daily sync triggers. A failed read or invalid value leaves the last valid default in place.
