# THE LOOP

A short 3D interactive story about thinking for yourself.

You are Colette. Atros lives in your head, writes your stories, and knows what is best. The thread at the top of the screen is the last measure of independent thought you have left.

- **Obey** and the thread frays. If it reaches zero, Atros takes over.
- **Resist** and the thread grows. If it stretches too far, it gets cut.
- Find the balance, or find a way out.

## Play

Double-click **`run.command`**.

It starts a tiny local web server and opens the game in your browser. Keep the Terminal window open while you play. Press `Ctrl+C` or close the window to stop it.

If macOS blocks the file the first time, right-click `run.command`, choose **Open**, and confirm.

You can also start it manually from this folder:

```sh
ruby -run -e httpd -- --bind-address=127.0.0.1 --port=8765 .
```

Then open <http://localhost:8765>.

If Ruby is unavailable, any local static server works, including:

```sh
python3 -m http.server 8765
```

## Controls

- **Click / Space / Enter** — advance dialogue, confirm a choice
- **1–4** — select a choice
- **Arrow keys** — move between choices
- **M** — mute / unmute
- **F** — fullscreen

## Endings

There are two endings to find. The title screen remembers which ones you have seen.

- **Ending 1 — Stuck in the Loop**
- **Ending 2 — Break the Cycle**

Failure loops return you to 6:30 a.m. with the introduction skipped, so you can try another path quickly.

## Technical notes

- Built with Three.js (vendored locally in `vendor/`).
- No build step, no Node, no external network requests. Everything runs from this folder.
- Progress (endings and mute preference) is stored in `localStorage` under `the-loop.save.v1`.

## Files

- `index.html` — UI shell
- `css/style.css` — visual system
- `js/main.js` — boot, input, audio, title flow
- `js/game/director.js` — scenes, choices, string balance
- `js/game/script.js` — dialogue, choices, ending/fail copy
- `js/world/` — city, brain, apartment, imagination, finale environments
- `js/ui/` — dialogue, choices, thread HUD, computer, cards
