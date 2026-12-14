# Playable Resume

Thomas McDonald's resume as a side-scrolling platformer. You play through five career stages, collect the skills and coursework behind each one, read the impact logs on in-world terminals, and fight two bosses: **The 14-Hour Build** and **The External Scan**. A **Resume** button is always on screen for anyone who just wants the plain resume.

| Stage | Setting | Unlocks |
|---|---|---|
| 1 · UCCS | Campus under Pikes Peak · 13 courses · OhSillyScope | Double jump |
| 2 · Samtec | Factory floor at dusk, conveyors | Charge swing |
| 3 · NASA KSC | Launch coast at sunset, ends in a rocket launch | Dash |
| 4 · Jacobs @ KSC | Legacy build hall at night · boss: The 14-Hour Build | Faster swings |
| 5 · Gluwa | The cloud, with an AI-agent crew · boss: The External Scan | — |

## Running it

There is no build step. The site in `docs/` is plain ES modules with a vendored copy of Phaser 3.90, so GitHub Pages serves that folder as-is.

```sh
npm start          # zero-dependency static server → http://localhost:8080
npm run check      # validate level maps against the resume content
npm run levels     # same, and print every map with a column ruler
```

Any static server pointed at `docs/` also works.

## Editing content

- **Resume text** lives in [`docs/js/data/resume.js`](docs/js/data/resume.js). The skill tree, terminals, pickups, and the plain recruiter view all render from it.
- **Levels** are ASCII maps in [`docs/js/data/stages.js`](docs/js/data/stages.js). A legend at the top of the file lists every character. Skill pickups (`s`), terminals (`T`), NPCs (`N`) and signs (`i`) are filled left-to-right from each stage's lists, so run `npm run check` after editing to confirm the counts still match.

## Layout

```
docs/
  index.html, css/style.css     page shell and HTML UI (HUD, dialog, menus, resume view)
  js/main.js                    Phaser config and scene list
  js/scenes/                    Boot, Title, Stage (level builder and game loop), End
  js/entities/                  Player, enemies, bosses
  js/gfx/                       procedural pixel art: tiles, sprites, parallax backdrops, FX
  js/audio.js                   Web Audio synth: SFX and a chiptune sequencer
  js/ui.js                      DOM overlay: HUD, dialog, terminals, skill tree, resume
  assets/player/                hand-drawn character sprite sheets
  vendor/phaser.min.js          Phaser 3.90.0
art/                            Aseprite source for the character
scripts/                        dev server and level checker
```

### Debug URL flags

`?stage=4` jumps to a stage · `&x=120` spawns at a column · `&boss=1` spawns at the boss arena · `&god` makes you invulnerable · `&debug=1` shows physics bodies · `&shot` skips cards and intro dialogs · `?end` opens the ending screen.

## Controls

← → or A/D to move · Space/Z to jump · X/J to swing (hold to charge once unlocked) · Shift/C to dash · E to read or talk · ↓ + Jump drops through platforms · Esc to pause · K for the skill tree · R for the resume · M to mute. Gamepads work, and touch devices get on-screen buttons.
