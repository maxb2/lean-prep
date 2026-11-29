# LEAN-PREP session

A client-side, installable web app that leads you through a session of the home resistance program in the [LEAN-PREP trial protocol](https://pmc.ncbi.nlm.nih.gov/articles/PMC13110620/) (Alawadhi et al., BMJ Open 2026). Independent and not affiliated with the authors. Not medical advice.

- Choose the program week and exercises. Rest timers run between sets.
- Works offline once loaded. Data stays in the browser.
- The program is adapted from the paper under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). The About page lists what was added.

## Develop

No build step or dependencies. Serve the folder with any static server, then:

```sh
node --test
```

`VERSION` in `sw.js` is a hash of the cached files. After changing one, run the tests and copy the expected value from the failure into `sw.js`.
