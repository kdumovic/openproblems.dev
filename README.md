# openproblems.dev

Static site for **Open Problems** — inference grants for the public good. Hosted on GitHub Pages. No build step.

## Pages
- `index.html` — home: problems we fund, leaderboard preview, how funding works, criteria, apply
- `problem.html?id=<problem-id>` — profile page for one problem, with its funded grants
- `leaderboard.html` — full funding leaderboard (chart, filters, sortable table)
- `approach.html` — our criteria, exclusions, grant process, data policy and open questions, published in full
- `faq.html` — applicant FAQ
- `404.html`

## Editing content
- **Problems:** `data/problems.json` has two lists. `categories` (id, title, color) groups problems and sets their color; the four fields with grants (Cybersecurity, Science & Medicine, Physics, Mathematics) use colors checked to stay distinguishable in both themes, including for colorblind readers, so check with the dataviz palette validator before changing or adding one. `problems` entries have `id`, `category`, `priority` (true = featured example card on the home page; one per field), `title`, `short`, `summary`, `why_compute`, `directions[]`, `test` (the outside check that settles it) and `measures[]`. A new problem's profile appears automatically at `problem.html?id=<id>`.
- **Grants / leaderboard:** `data/grants.json`. Each grant has `problem` (a problem `id`), `received_usd`, `stage` (initial, expanded or scaled), `started` (YYYY-MM), `summary` and `milestones` (`{"t": "...", "done": true|false}`). Progress = milestones done ÷ milestones planned. Update `as_of` whenever you edit.
- **Example data:** every current grant is marked `"example": true` and the site shows an "Example data" banner. Delete the examples (or remove the flag from real grants) before announcing.
- **Accent color:** `--accent` at the top of `assets/site.css`.

## Local preview
The pages load JSON, so open them through a server, not by double-clicking:

    python3 -m http.server 8000   # then visit http://localhost:8000

## Versions (temporary)
A small "version" dropdown at the top right of every page switches between site versions. `/` is the live version; older ones are archived in folders (`v1/` to `v4/`). The list lives in `versions.js`.
To add v6: copy the current root site files (pages except `404.html`, `assets/`, `data/`, `favicon.svg`) into `v5/`, put the new site at the root, add a `<script src="/versions.js" defer></script>` line to each new page, and add an entry to `VERSIONS` in `versions.js`.
To remove the switcher: delete `versions.js` and those script lines.
