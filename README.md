# Mini Town

A small life in **Pebble End**. Walk the isometric town, take jobs, earn money, and decide what to do about two neighbors who want the place for themselves.

- **Edwin Parch** owns Parch & Co. He is polite, patient, and buying the town one deed at a time. His loans pay $100 and cost $160. Miss enough mornings and a brass plaque appears on your house.
- **Juno Flick** got rich overnight on the **Snibbit**, a pocket clicker that does nothing except click. Flick Works is editing Wick Grove into stumps and pouring glitter into East Creek.

You can work for either of them, or push back: contest a deed, file a stay at the station, pick glitter out of the creek, or pay to bolt a filter onto the stack. Military drill at Fort Bramble pays better as you rank up from Recruit to Sergeant.

## How to play

| | |
|---|---|
| Move | WASD or arrow keys. Click the ground to walk there. |
| Use | `E`, or the button that appears when you are close to a door or a person. |
| Jobs | Step into a workplace and choose **Work a shift**. |
| Save | The game writes to this browser's `localStorage` on its own. |
| Sound | `SND` / `MUT` in the corner. |

You start at Lamp Lane with $12. The diner, the bank drawer, the clinic, the school, the station, the factory line, creek cleanup, and fort drill all pay. Spend it at Kip's Goods (hats and clothes), on dyes and a taller house at home, on Parch's paperwork, or on Juno's filter.

Parch buys another building on even-numbered mornings unless a stay is filed. The factory dirties the creek unless the filter is in. The town board in the plaza says how it is going.

## Play together

Solo play needs no account and no network. On the map, **Room** opens a small panel.

**Make a room** hands you a five letter code (no I, L, or O). **Join** takes a code you type. A link with `?room=CODE` joins after you step into town. **Copy** puts that link on the clipboard. **Leave** returns you to solo. **Enter** or **Say** sends a short line that hangs over your head for a moment.

Other people show up as the characters they made, with a name. Their walk is smoothed in. Money, jobs, and the save stay in this browser. If the connection fails, a paper note says the wire is down and the town keeps running.

The client speaks only on Realtime channel `mini-town:<code>`, using the publishable key. There is no shared table.

## Run it locally

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://127.0.0.1:5173/`).

```bash
npm run build
npm run preview
```

`npm run build` writes a static site to `dist/`. `npm run check` rebuilds the character and building sprites in Node and checks that doors are not walled in.

## GitHub Pages

`.github/workflows/pages.yml` builds `dist/` and deploys it with GitHub Actions when `main` changes. In the repo settings, set **Pages → Build and deployment → Source** to **GitHub Actions** once. This project does not change that setting itself. The site is built with relative asset paths, so it works as a project page (`https://<user>.github.io/mini-town/`).

## Palette

**Bramble Ink.** One set of colors for the town, the clothes, the hair, and the panels. No gradients. Pixels are drawn 1:1 and the canvas is scaled by whole numbers, so edges stay crisp.

Eight hues, each with a couple of shades. Stone and the fort green are earth and grass, not extra colors. The Snibbit is the one berry.

| | | | |
|---|---|---|---|
| ink `#2c241c` | ink shade `#4a3b2e` | paper `#f6edd8` | cream `#e7d4b0` |
| cream shade `#cbb892` | grass dark `#3e5630` | grass `#6a8a48` | grass light `#8eaf62` |
| path `#d2b48a` | path shade `#a68458` | path dark `#6e4e34` | bark `#4a3024` |
| wood `#a56b3c` | brick dark `#7a342c` | brick `#c45c3e` | brick light `#e08968` |
| creek dark `#2c5560` | creek `#4e8490` | creek light `#b7d4ce` | night `#241c16` |
| dawn `#f0d0a8` | dusk `#e08a5a` | gold `#e6b143` | gold dark `#a87428` |
| lamp `#f6e2a8` | berry `#7a3e58` | berry dark `#4e2a38` | berry light `#c45d6a` |

Skin is a separate ramp of twelve hand-picked shades (light, base, and shadow for porcelain, peach, tan, amber, brown, and deep), in `src/palette.js`. Hair and cloth are recolors from the town colors above, so a cocoa head is bark and wood, and a uniform is the same green as the fort.

## Credits

Everything in the game is original and made for this project.

- Pixel art is hand-authored sprite grids and a small isometric builder that only uses Bramble Ink. Characters are layered parts (body, hair, face, clothes, hat) with walk frames for south, north, and east; west is the east sheet mirrored.
- **Pebble**, the pixel font, was drawn for Mini Town. It is not a third-party face.
- Sounds are a few square-wave blips from the Web Audio API. No audio files.
- No copied sprites, no downloaded tilesets, no external font files.

## This version

The first playable build: title, a full character creator, a walkable town, eight ways to earn money, shops and a house that take money back, both villains, and a rank ladder at the fort. Rooms are one screen each, not a second map. There is one save slot in this browser.
