# Torchlight Depths

A dark isometric dungeon that plays itself, in one HTML file. Press any key or touch the screen to take over; stop for four seconds and it plays on.

**Based on the prompt shared by [@loktar00 on X](https://x.com/loktar00).** Built with the [ANVIL](https://github.com/arananet/anvil-factory) workflow.

![The Bone Warden in its crypt](screenshots/warden.webp)

## Play
Open `public/index.html`. Nothing to install, nothing is downloaded.

| | Keys | Gamepad |
|---|---|---|
| Move | WASD or arrows | left stick |
| Attack | Space | A or X |
| Dodge | Shift | B |
| Potion | Q | Y |

On phones the controls are on screen. `?seed=7` repeats a dungeon. `?low` draws fewer, larger pixels.

## Work on it
```
npm ci
npm run build   # src/ into public/index.html
npm test        # rules without a screen, then the page in Chromium (needs Playwright)
```

- `src/level.js` makes floors, `src/sim.js` holds every rule, `src/pilot.js` plays by pressing the same inputs as a person.
- `src/art.js` models, `src/view.js` draws, `src/sound.js` synthesises, `src/main.js` joins them.
- `window.__game.state()` and `window.__game.act(name, args)` drive it from a script.

The spec is in `.openspec/specs/torchlight-depths/spec.md`. The four review panels are in `reviews/`; all six reviewers approved the last one. The tests gained three checks after that, the game did not change.

Not verified: nobody has judged the sound, and the frame rate was only seen on a software renderer.

Known and left: with many hearts on a small phone the sound button can touch the death card, and on a phone held sideways a notice can cover the invitation to play.

Libraries: [three.js](https://threejs.org) (MIT), [Silkscreen](https://fonts.google.com/specimen/Silkscreen) (OFL).
