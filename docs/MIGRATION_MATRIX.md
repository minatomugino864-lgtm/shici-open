# Private-to-open migration matrix

The private Shici application remains the personal production deployment. This
table describes the independent open-source product, not a promise to expose the
private site.

| Capability | Private version | Shici Open 0.1.0 | Note |
| --- | --- | --- | --- |
| Core study and review | Complete | Complete | Default intervals equivalent |
| Original visual language | Complete | Reimplemented with public assets | No private screenshots or Oxford CSS |
| Review slider | 6 fixed plans | 6 plans, five intervals editable | Additional control |
| Favorites and notes | Complete | Complete | Local IndexedDB |
| Search | Complete | Complete | Word/sense/phonetic |
| Rich dictionary | Oxford private pack | User JSON/CSV/TSV provider | No commercial content |
| Recorded audio | Private shards | System speech | User audio provider not in 0.1.0 |
| CET6 word list | Private | User import | No private database redistribution |
| Cloud sync | D1 + ChatGPT auth | Not in 0.1.0 | No backend by design |
| Local offline learning | Yes | Yes | PWA + IndexedDB |
| Complete backup | v1 | v2 + legacy v1 import | Self-contained by default |
| Account required | Yes | No | Local-first |
| Public deployment | No | GitHub Pages | Owner’s public repository |
| Native iOS | Complete private app | Experimental shell | Requires Xcode/signing |
| MDX/MDD | N/A | Not implemented | Clear future path documented |
