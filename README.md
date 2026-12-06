<div align="center">

<img src="public/favicon.svg" width="72" alt="" />

# Edison's Bright Idea

A tiny touch-friendly platformer about **Thomas Alva Edison**, made for A2 English classes.
Run through his life, hit the idea blocks to discover five inventions, light up the town and finish with a quick quiz.

![Gameplay](docs/screenshots/gameplay.jpg)

| Title | Invention card | Finale |
| :---: | :---: | :---: |
| ![Title screen](docs/screenshots/title.jpg) | ![Invention card](docs/screenshots/invention-card.jpg) | ![Town lights up](docs/screenshots/finale.jpg) |

</div>

## Features

- About 3 minutes from start to quiz
- Multi-touch controls sized for whiteboards, tablets and phones
- Original pixel art and chiptune music, all generated in code
- Simple A2 English: timeline signs, invention cards and a 3-question quiz
- Builds to a single offline HTML file

## Controls

| Action | Touch | Keyboard |
| --- | --- | --- |
| Move | ◀ ▶ | ← → or A D |
| Jump (hold to jump higher) | JUMP | Space, ↑ or W |

## Getting started

```bash
npm install
npm run dev
```

```bash
npm run build   # dist/index.html
```

## Deploy

Import the repository in [Vercel](https://vercel.com/new). `vercel.json` already sets the build, no environment variables needed.

The build is also one self-contained `dist/index.html`, so it can run from a USB drive without internet.

## Classroom material

[`docs/edison-script.pdf`](docs/edison-script.pdf) is a 2-minute A2 presentation script with a timeline, vocabulary and pronunciation tips. Source: `docs/edison-script.tex` (`tectonic docs/edison-script.tex`).

## Project structure

```
src/content   texts, quiz and level layout
src/art       pixel art and pixel font
src/game      physics, rendering, audio and input
src/ui        screens and HUD
```

Built with TypeScript, Vite, Canvas 2D and Web Audio. No game engine.

## License

[MIT](LICENSE)
