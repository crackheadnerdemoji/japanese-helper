# japanese-helper

Japanese number listening practice: https://crackheadnerdemoji.github.io/japanese-helper/

- Hear a random number from 1 to 100,000 spoken in Japanese (browser text-to-speech).
- Type the number (`123`) or the romaji (`hyaku nijuu san`). Spaces, capitals and long vowels (`juu` / `jū` / `ju`) don't matter, but sound changes do (`sanbyaku`, `roppyaku`, `happyaku`, `sanzen`, `hassen`).
- Readings randomly use variants: 4 = yon/shi, 7 = nana/shichi, 9 = kyuu/ku (turn off in Settings).
- Replay, slow replay, hints (digit count, then kana, then kanji), score, streak and best streak (saved in your browser).

If you hear no audio, add a Japanese voice to your device's text-to-speech settings.

## Development

Plain HTML/JS, no build step. Open `index.html` through any static server, e.g. `npx serve .`.

```
npm test   # converter unit tests
```

Pushing to `main` runs the tests and deploys to GitHub Pages.
