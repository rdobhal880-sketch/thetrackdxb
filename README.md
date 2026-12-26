# Kartdrome Trainer

A 3D rental-kart simulator of the Dubai Kartdrome outdoor circuit. All rights reserved.

`npm install && npm run build` writes the site to `dist/`, the only folder Vercel serves. Edit the files in `js/`, `css/` and `index.html`.

- `js/hotlap.js` holds the measured line and speeds of a real 1:12.722 lap.
- `js/physics.js` is the kart, `js/world.js` and `js/venue.js` the circuit, `js/ui.js` the pages, `js/intro.js` the player for the opening film in `film/`.
- `studio/` holds what makes the film: `music.py` the score, `people.py` and `people.js` the drivers, `film.js` the shots.
- Laps and settings are saved in each visitor's own browser. There is no server, no account and no key.

Unofficial fan project, not connected to Dubai Autodrome or Sodi. Licences: `LICENCES.txt`.
