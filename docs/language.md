# The mirror language

A mirror is a plain text file that ends in `.mirror`. It describes one flow in your system: what the system has to remember, what can happen, and what must never be true. This page covers the whole language, and it takes about five minutes to read.

## A complete example

```text
mirror door
say A door with a lock, where the bolt can be thrown while the door stands open.

dial leaf: closed | open
dial bolt: loose | shut

move somebody-opens
  say Somebody pulls the handle.
  when leaf = closed and bolt = loose
  then leaf = open

move somebody-bolts
  when bolt = loose
  then bolt = shut

rule never-bolted-open
  say A bolt that is shut while the door is open will damage the frame.
  never leaf = open and bolt = shut
```

Every line starts with a word that says what it is. Indentation is there for the reader and has no meaning of its own, and anything after a `#` is a comment.

## The words

### `mirror`

The first line names the flow. A file holds exactly one mirror.

### `dial`

A dial is something the system remembers, together with every value it can show. The first value is where the dial starts, so `dial leaf: closed | open` begins closed. A dial needs at least two values, and it has to appear above the lines that use it.

### `move`

A move is one thing that can happen in a single step, with nothing else able to come in between. This is the most important decision you make in a mirror. If your code reads a value and then writes it a moment later, those are two moves, because something else can happen in the gap.

The `when` line says when the move is possible, and leaving it out means the move is always possible. The `then` line says which dials it turns. Every dial you do not mention stays as it was.

### `rule`

A rule is a promise. Write `never` followed by a condition that must not become true, or `always` followed by one that must stay true. Each rule makes one promise, so that when it breaks the name tells you what went wrong.

### `end`

Some flows are supposed to finish. `end when` describes where it is fine to stop, and E-Mary will then warn you about any other state from which nothing can happen. Without an `end` line she assumes that stopping anywhere is fine.

### `say`

A `say` line explains the mirror, move or rule above it in ordinary words. It appears in the answers and on the star map, so it is worth writing for the person who will read it during an incident.

## Conditions

A condition compares a dial with one of its values, using `=` or `!=`. You can join conditions with `and` and `or`, turn one around with `not`, and use brackets to group them. As in most languages, `and` binds more tightly than `or`.

```text
when payment = lost and (charges = none or charges = one)
```

## Names

Names use small letters, digits and hyphens. Moves read best as a short sentence with the actor first, such as `customer-pays` or `reply-is-lost`, because the answer is a list of moves and then reads like a story.

## Recordings

A recording ends in `.echo` and lists the moves a real program made, one name on each line. Comments work the same way as in a mirror. To make one, print the name of the move from your own code as each step completes, and then run:

```sh
mary echo checkout.mirror checkout.echo
```

If the mirror does not allow a step, either the program did something it should not have done or the mirror is out of date. Both are worth knowing.

## Moves that never happen

When E-Mary has seen every state and one of your moves was never possible, she mentions it at the end of her answer. Usually its `when` line asks for something that cannot come about, which means the mirror is not describing what you had in mind. A note like this does not change the verdict or the exit code.

## Limits

E-Mary charts up to 100,000 states unless you raise the number with `--limit`. If she reaches the limit before she finishes, she says so and exits with 2, because an unfinished walk proves nothing. A drawing holds at most 2,000 states so that it stays small enough for a web page, and the observatory shows at most 5,000.
