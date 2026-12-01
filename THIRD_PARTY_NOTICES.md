# Third-party notices

Shici Open's original source code, original annotations, documentation, and
original visual assets are released under the MIT License in [`LICENSE`](./LICENSE).
Third-party material remains under its own license.

## Bundled example data

### ECDICT

- Source: <https://github.com/skywind3000/ECDICT>
- Pinned commit: `39cfb9672c0906b63569e0453c2e6abfb9ab182a`
- Used data: 40 selected headwords, phonetics, English definitions, and
  Chinese translations
- License: MIT
- Copyright notice: Copyright (c) 2025 Linwei
- Full license text: [`data/ECDICT-LICENSE.txt`](./data/ECDICT-LICENSE.txt)

The curated word selection, original English examples, Chinese example
translations, selected phrases, usage notes, and application copy were written
for Shici and are released under the project's MIT License.

## Fonts

### ZCOOL KuaiLe

- Copyright and license: SIL Open Font License 1.1
- License text: [`public/OFL-ZCOOLKuaiLe.txt`](./public/OFL-ZCOOLKuaiLe.txt)

### Mali

- Copyright and license: SIL Open Font License 1.1
- License text: [`public/OFL-Mali.txt`](./public/OFL-Mali.txt)

The fonts are redistributed under the SIL OFL, not relicensed as MIT.

## Original Shici visual material

The Shici application icon, paper textures, hand-drawn card language, and
current screenshots were created for the Shici project. They are distributed
under the project's MIT License. No Oxford, commercial dictionary, commercial
audio, or third-party textbook artwork is included.

## Runtime software

The production Web bundle uses the following packages or components:

- React and React DOM — MIT License — Meta Platforms, Inc. and contributors
- Lucide — ISC License — Lucide contributors
- DOMPurify — Mozilla Public License 2.0 or Apache License 2.0 — Cure53 and
  contributors
- Workbox — MIT License — Google LLC
- Vite-generated runtime code — MIT License — Vite contributors

The complete dependency tree, exact versions, and package metadata are pinned
in `package-lock.json`. Development-only packages are not required to use or
host the generated Web application.

Dictionary providers, word lists, and audio that users import are not covered
by this repository's MIT License. Users are responsible for having permission
to use those resources.
