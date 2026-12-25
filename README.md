# Overlap Atlas

Find a time that works for a group. Overlap Atlas is a responsive, local-first scheduling board with a time-zone-aware availability map and ranked meeting windows.

## Use it

1. Open the site and select **New poll**. Choose consecutive days, hours in your local time zone, and 30- or 60-minute slots.
2. Select **Share poll** and send the participant link to your group.
3. Each participant opens the link, selects **Add availability**, and sends you the resulting response code.
4. Select **Import response** on your original poll and paste each code. Select a map cell or shortlist entry to see who is available.
5. Export a JSON backup whenever you need one. Import a backup to restore a poll on another device.

The initial board is an example. Create a new poll for a real meeting.

## Privacy and limitations

There is no server, account, analytics, or automatic synchronization. Saved polls live in your browser’s local storage. Clearing browser data removes them. Links contain the poll title, dates, time zone and slots, and response codes contain the participant’s name and choices. Share them with people you trust. Codes can be edited by their sender and are not authenticated. The organizer imports responses manually. A repeated import of the same code replaces the matching response.

The map uses the creator’s time zone. Participants see their own local times when selecting availability. Daylight-saving gaps are skipped. Ambiguous times during a clock change use the browser’s default interpretation.

## Run locally

Open `index.html` in a modern browser, or serve the directory for full clipboard support:

```powershell
python -m http.server 8080
```

Visit `http://localhost:8080`. No build step or dependencies are required.

## Tests

With Node.js 18 or newer:

```powershell
node --test tests/core.test.js
```

## Publish

In the repository’s **Settings → Pages**, select **Deploy from a branch**, then **main / (root)**. GitHub Pages serves the static files directly.

## License

MIT. See [LICENSE](LICENSE).
