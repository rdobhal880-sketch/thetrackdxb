# Kartdrome Trainer

A 3D rental-kart simulator of the Dubai Kartdrome outdoor circuit. All rights reserved.

`npm install && npm run build` writes the site to `dist/`, the only folder Vercel serves. Edit the files in `js/`, `css/` and `index.html`.

- `js/hotlap.js`: the line, speeds and pedal zones of a real 1:12.722 lap. The time and the landmarks are measured from the video; the rest is solved from them.
- `js/kart4.js`: the four-wheel kart. Every value is marked measured, fitted or estimated. `js/physics.js` puts it on the circuit with three levels of help: Learner (brakes for you, slowly), Some (default) and Real.
- `js/world.js` and `js/venue.js`: the circuit. `js/fx.js`: dust, smoke, tyre marks. `js/quality.js`: picture quality that goes down and up. `js/audio.js`: engine and race music. `js/ui.js`: the pages. `js/intro.js`: the player for the film in `film/`.
- `studio/`: what makes the film and the music. `film.js` the shots, `mirror_visor.js` the visors, `band.py` the instruments, `score51.py` the opening score, `race.py` the race loop.
- Laps and settings are saved in each visitor's own browser. There is no server, no account and no key.

Unofficial fan project, not connected to Dubai Autodrome or Sodi. Licences: `LICENCES.txt`.

## Rules of the road
- `getEdge()` in `js/track.js` is how far a kart may get from the centreline on each side of every metre; `Kart.bound()` enforces it. `ground()` is the one height function for drawing and physics.
- `Session.guard()` in `js/sim.js` puts a kart back: wrong way or a long reverse +2 s, stuck or lost in the sand +1 s. The seconds go on the lap clock and on the race time.
- `Session.bump()` handles contact between any two karts: equal and opposite push, bumper friction, and a turn when the hit is off centre.
- A quality change empties the canvas, so `ql.frame()` must run before `step()` in the loop, never after it.
- `getTips()` in `js/track.js` is the one list of tyre rows inside the corners: it is drawn from there and hit from there. Never draw a tyre that is not in `getTips()` or `WALLS`. Four wheels over the inside of a corner costs +1 s.
