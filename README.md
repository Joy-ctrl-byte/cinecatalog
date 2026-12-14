# CineCatalog

A public, read-only showcase of a personal movie & TV series catalog — 1,743 titles
(1,257 movies + 486 TV series) in English and Bangla, organized by genre with posters,
ratings, and popularity.

**Live site:** https://joy-ctrl-byte.github.io/cinecatalog/

## What's here

- `index.html`, `styles.css`, `app.js` — the static site (plain HTML/CSS/JS, no build step)
- `data.json` — the catalog snapshot the site renders (public fields only)
- `data.js` — the same snapshot as a script, so the site also works opened from a local file

Visitors can browse genre rows, open a genre-only page, search in English or Bangla,
filter by type / genre / decade / language / watched status, and sort by popularity,
alphabetical, rating, or year. Clicking a title shows its full poster and details.

This is a **read-only showcase**. The catalog itself is maintained in the CineCatalog
app; titles can't be added or edited here.

## Updating

The catalog snapshot is regenerated from the CineCatalog app and republished by
committing a fresh `data.json` / `data.js` to this repository. GitHub Pages serves
the update automatically.

## Credits

Poster artwork and metadata come from [Wikipedia](https://en.wikipedia.org) /
[Wikidata](https://www.wikidata.org) and [TVMaze](https://www.tvmaze.com), and remain
the property of their respective owners. Each title's detail view links back to its source.
