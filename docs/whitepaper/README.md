# Layered Records: the white paper

`whitepaper.md` is the text; `build.mjs` and `paper.css` make the PDF. This is version 0.3, published on 31 December 2026 as [10.5281/zenodo.25826952](https://doi.org/10.5281/zenodo.25826952). [10.5281/zenodo.25826951](https://doi.org/10.5281/zenodo.25826951) always leads to the latest version. A new version needs a DOI of its own on the cover (`doi:` in `whitepaper.md`), reserved on Zenodo before the PDF is built.

From the repository root:

```sh
npm ci
node build.mjs                          # the book, whose layers the checks read
node docs/whitepaper/laws.mjs           # section 6.2: the model's propositions, on the book and on random stacks
node docs/whitepaper/classes.mjs        # section 6.3: whether the layers' claims of identity survive the axioms
npx playwright install chromium-headless-shell
node docs/whitepaper/build.mjs          # writes dist/whitepaper.pdf
```

Set `PLAYWRIGHT_CHROMIUM` to use a browser that is already installed.

- `axioms.json` holds the published axioms that `classes.mjs` reads, with each source's address, version and hash.
  `uv run docs/whitepaper/axioms.py` writes it again; do that when the book takes up a new term.
- `alignments.json` holds four alignments of our own. No domain expert has reviewed them.
- In the text, `[@key]` cites a line of the references; the build numbers them, and stops at a key with no line.

After any change to the book's data, run both checks again before quoting their numbers in the paper.

The paper is under CC BY 4.0. The scripts are under the repository's licence, AGPL-3.0-or-later.
