# Notes for coding agents

Read [CONTRIBUTING.md](CONTRIBUTING.md) before changing anything, and [docs/lexicon.md](docs/lexicon.md) before naming anything. If you were asked to write a mirror for another project, [docs/agents.md](docs/agents.md) is the page you want.

- Run `blood guide` for the language, and `blood map --sig 'std.*word*'` before writing a helper that may already exist. Blood is new, so check its syntax and do not rely on memory.
- Run `./tools/check.sh` before saying that something works. After changing how a map looks, run `./tools/draw.sh` first and look at the result in a browser. The observatory is written in `pkg/observatory/page` and bound by `./tools/bind.sh`, so never edit `bound.blood` by hand.
- Packages in `pkg/` keep `caps: []`. File and terminal access belongs in `app/`.
- Write prose in full, natural sentences, both in the documentation and in what the program prints.
- This repository is public. Never commit secrets, personal details, local paths or links to private conversations.
