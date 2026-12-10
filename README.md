# openproblems.dev

Static site for **Open Problems** — inference grants for the public good. Hosted on GitHub Pages. No build step.

## Pages
- `index.html` — home: problems we fund, leaderboard preview, how funding works, criteria, apply
- `problem.html?id=<problem-id>` — profile page for one problem, with its funded grants
- `leaderboard.html` — full funding leaderboard (chart, filters, sortable table)
- `approach.html` — our criteria, exclusions, evaluation and open questions, published in full
- `404.html`

## Editing content
- **Problems:** `data/problems.json`. Add an object to add a problem; its profile page appears automatically at `problem.html?id=<id>`. Fields: `id`, `title`, `short`, `priority`, `color`, `summary`, `why_compute`, `directions[]`, `measures[]`.
  Colors: use one of `#338ced #e76624 #00a888 #d28e05 #e24d8b #9887ef` (checked to stay distinguishable on black, including for colorblind readers). For a 7th problem, ask before adding a new color.
- **Grants / leaderboard:** `data/grants.json`. Each grant has `problem` (a problem `id`), `received_usd`, `stage`, `started` (YYYY-MM), `summary` and `milestones` (`{"t": "...", "done": true|false}`). Progress = milestones done ÷ milestones planned. Update `as_of` whenever you edit.
- **Example data:** every current grant is marked `"example": true` and the site shows an "Example data" banner. Delete the examples (or remove the flag from real grants) before announcing.
- **Accent color:** `--accent` at the top of `assets/site.css`.

## Local preview
The pages load JSON, so open them through a server, not by double-clicking:

    python3 -m http.server 8000   # then visit http://localhost:8000

## Versions (temporary)
A small "version" dropdown at the top right of every page switches between site versions. `/` is the live version; older ones are archived in folders (`v1/`, `v2/`). The list lives in `versions.js`.
To add v4: move the current root site files (pages, `assets/`, `data/`, `favicon.svg`) into `v3/`, put the new site at the root, add a `<script src="/versions.js" defer></script>` line to each new page, and add an entry to `VERSIONS` in `versions.js`.
To remove the switcher: delete `versions.js` and those script lines.
