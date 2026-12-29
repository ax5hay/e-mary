# Architecture

E-Mary is a set of small packages that each do one job. Only the outermost one can touch files or the terminal. The others are given values and return values, and Blood enforces this, because each of them declares that it needs no access to the outside world.

```mermaid
flowchart LR
  text([.mirror file]) --> mirror
  recording([.echo file]) --> echo
  mirror --> atlas --> portrait --> svg([star map])
  atlas --> observatory --> page([web page])
  portrait --> observatory
  mirror --> echo
  atlas --> mary
  echo --> mary
  portrait --> mary
  observatory --> mary
  mary --> answer([answer and exit code])
```

| Package | Its one job | Access |
|---|---|---|
| [`pkg/mirror`](../pkg/mirror) | Reads the language and knows what each move does | none |
| [`pkg/atlas`](../pkg/atlas) | Finds every reachable state and the shortest path to each | none |
| [`pkg/portrait`](../pkg/portrait) | Draws an atlas as SVG | none |
| [`pkg/observatory`](../pkg/observatory) | Builds the web page where you can walk through an atlas | none |
| [`pkg/echo`](../pkg/echo) | Plays a recording against a mirror | none |
| [`app/mary`](../app/mary) | The command line | files, terminal, environment |

Arrows only ever point from left to right. A package never knows who is using it, which is what allows new ones to be added at the edges without disturbing the middle.

## Decisions worth knowing about

**A state is a single number.** Each dial owns one digit of it, much as hours and minutes share a clock. States are therefore quick to copy and compare, and an atlas stays small in memory. A mirror with 177,147 states and about 1.3 million moves takes 0.4 seconds and 110 MB on an Apple M1.

**The walk goes breadth first.** The first time E-Mary reaches a state, she has reached it by a shortest path, so the answer she gives is never longer than it needs to be.

**A second opinion is built into the tests.** Blood comes with a model checker of its own. Our tests invent hundreds of random mirrors, give each one to both, and require the same verdict, the same number of states and a path of the same length.

**An unfinished walk is never reported as success.** If the limit is reached, the verdict is `unfinished` and the exit code is 2, so an automated check cannot mistake it for good news.

**Drawings do not vary.** The same mirror gives the same SVG every time. Our checks redraw the art in the README and compare it with the published files, which means the pictures can never fall behind the program.

**The observatory is one file.** The page carries its own data, style and script, and its security policy forbids it from contacting the network, so you can attach it to an issue or open it years from now. Its sources are the ordinary web files in `pkg/observatory/page`. Blood cannot embed files yet, so `tools/bind.sh` copies them into Blood source and our checks make sure the copy is current.

## Where it can grow

These are the places designed to be extended, and what each one asks of you.

| To add | Where it goes | What stays as it is |
|---|---|---|
| Another kind of picture | A new package that takes an `atlas.Atlas` | Everything before the atlas |
| A desktop app or an editor extension | A new folder in `app/`, using the same packages | All of `pkg/` |
| Another way to record a program | A new reader that returns `Vec<echo.Sound>` | `echo.play` and its outcomes |
| A new word in the language | `pkg/mirror/reader.blood`, with `docs/language.md` | Existing mirrors, which must keep their meaning |
| Rules about what must eventually happen | `pkg/atlas`, which already keeps every move | The mirror format, apart from the new word |

Three things are treated as promises to the outside world: the mirror language, the exit codes, and the JSON printed by `--json`. The JSON carries a `schema` number that grows if a field ever changes its meaning. Everything else is free to change while the version starts with 0.
