# Contributing

Thank you for wanting to help. A mirror of a flow that has caused you trouble is as welcome here as code, and so is a sentence in the documentation that finally makes something clear.

## Getting started

Install [Blood 0.0.26](https://github.com/anomalyco/blood#get-started), and then run everything we check with a single command:

```sh
./tools/check.sh
```

The automated checks run the same script on macOS and Linux, so if it passes for you it should pass there as well. If your change affects the star map, run `./tools/draw.sh` and commit the new pictures with it. If you edit the observatory in `pkg/observatory/page`, run `./tools/bind.sh` and commit what it writes.

## How we work

- **Start with a test.** Write the sentence that should be true, watch it fail, and then make it pass. The names of our tests are meant to be read as a description of the program.
- **Keep the outside world at the edge.** Only packages in `app/` may use files, the terminal or the network. Everything in `pkg/` declares `caps: []`.
- **Use one word for one idea.** The [lexicon](docs/lexicon.md) lists the words we use. If you need a new one, add it there.
- **Make mistakes easy to recover from.** Every error says where the problem is and what to do about it.
- **Choose the simpler version.** Add a setting or a layer when something needs it today, and leave it out until then.

## Writing

The program and its documentation should sound like a thoughtful colleague explaining something. Use full sentences and ordinary words, and read what you wrote aloud before you send it. A comment in the code should give a reason the code cannot show by itself.

## Commits and pull requests

A commit title says what the change does, begins with a verb and stays under 72 characters, as in `Report the line of an unfinished rule`. Use the body for the reason, if there is one worth telling. Try to keep a pull request to one idea, and explain what changes for the person using E-Mary.

By taking part you agree to follow our [code of conduct](CODE_OF_CONDUCT.md).
