# The lexicon

We use the same words everywhere: in the code, in the program's answers, in the documentation and in commit messages. Each idea has one name, and each name has one meaning. When a change needs a new word, it is added here in the same pull request.

| Word | What it means | What we do not call it |
|---|---|---|
| **mirror** | A description of one flow, and the file that holds it | model, spec, diagram |
| **dial** | Something the system remembers, with a short list of values | variable, field |
| **move** | One thing that can happen in a single step | action, event, transition |
| **rule** | A promise that must hold in every state | invariant, property, assertion |
| **state** | One reading of all the dials together | node, configuration |
| **end** | A state where the flow is allowed to stop | terminal, final |
| **atlas** | Every state a mirror can reach, with the moves between them | graph, state space |
| **star** | A state, once it has a place in an atlas | vertex, node |
| **path** | A shortest way from the start to a star | trace, counterexample |
| **omen** | The nearest state where one particular thing goes wrong | failure, violation |
| **idle** | Said of a move that can never happen | dead, unreachable |
| **portrait** | A drawing of an atlas | chart, render |
| **observatory** | A web page where you can walk through an atlas | viewer, explorer, dashboard |
| **echo** | A recording of what a real program did | log, trace |
| **sound** | One move in an echo | entry, event |

## Verdicts

| Verdict | Command | Meaning |
|---|---|---|
| **clear** | `look` | Every rule holds in every state the mirror can reach. |
| **haunted** | `look`, `echo` | A rule breaks, or the flow gets stuck. |
| **unfinished** | `look` | The limit was reached, so nothing has been proved. |
| **faithful** | `echo` | The mirror allows everything the program did. |
| **strayed** | `echo` | The program did something the mirror does not allow. |

## How names are written

| What | Style | Example |
|---|---|---|
| Names in a mirror | small letters with hyphens, actor first for moves | `customer-pays` |
| Mirror and echo files | the name of the mirror | `monthly-return.mirror` |
| Packages, files and functions | one plain word where possible, otherwise snake case | `broken_rule` |
| Types and variants | upper camel case | `Verdict.Haunted` |
| Constants | capitals with underscores | `DEFAULT_LIMIT` |
| Tests | a sentence that states what is true | `"a limit never passes for a proof"` |
| Documents | small letters with hyphens | `docs/language.md` |
