# MathJax Extensions for Obsidian

Adds packages to the MathJax that Obsidian uses for formulas, and a preamble for your own macros.

- **siunitx**: `\qty{5}{\micro\volt}`, `\num{3.2e-15}`, `\unit{\joule\per\bit}`, `\qtyrange{1}{10}{\kilo\ohm}`,
  `\ang{12;30;5}`, `\DeclareSIUnit`, `\sisetup`. No tables, and no `\SI` and `\si` from version 2.
- **begingroup**: macros defined between `\begingroup` and `\endgroup` stay there. Use both in the same formula.
- **Preamble**: `preamble.sty` in the vault, or another text file chosen in the settings. It is read
  again when it changes.

```latex
\newcommand{\Vth}{V_\mathrm{th}}
\DeclareSIUnit{\spike}{spike}
\sisetup{per-mode=symbol}
```

## Good to know

- Obsidian has one MathJax for all notes. A macro or `\sisetup` in one note applies to every formula
  rendered after it, so put them in the preamble or between `\begingroup` and `\endgroup` (macros only).
- A macro removed from the preamble, or a package switched off, is gone after Obsidian is reloaded.
- For units without siunitx, type the Greek μ (U+03BC) and not µ (U+00B5, option-m on a Mac keyboard), which
  Obsidian's font has only in italics: `\mathrm{μV}`.
- `physics` comes with Obsidian: put `\require{physics}` in the preamble. `\qty` stays the one of siunitx.
- siunitx's `evaluate-expression` is refused, because it would run code from the note.

## Install

Copy `main.js` and `manifest.json` to `.obsidian/plugins/mathjax-ext/` in the vault, or use BRAT once the
repository is on GitHub and has a release (`npm version patch`, then `git push --follow-tags`).

## Development

`npm install`, then `npm run dev`, `npm run build`, `npm run lint`. The test vault is `../obsidian-gizmo/test-vault`.

The packages are in `vendor`. To add one, put its file there and add an entry to `PACKAGES` in
`src/main.ts`. It must be made for MathJax 4, the version in Obsidian 1.16.

## License

Apache License 2.0, see [LICENSE](LICENSE). The bundled packages and their changes are listed in [NOTICE](NOTICE).
