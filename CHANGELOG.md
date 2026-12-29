# Changelog

Changes that matter to people who use E-Mary are written here. Versions follow [semantic versioning](https://semver.org), and while the first number is 0, a new minor version may change how things work.

## 0.2.0

- `mary show` builds the observatory, a single web page where you can walk through the stars, choose each move yourself, replay the path to a problem and share it as a link.
- `mary new` writes a starter mirror with a mistake in it for you to find.
- `mary look` now gives a shortest path for every rule that can break, and not only for the nearest one.
- `mary look` points out moves that can never happen, because they often mean that the mirror is mistaken.
- Star maps are balanced. Each star is placed by every move that leads to it, so large maps fill the glass evenly instead of leaning to one side.
- The JSON answer has two new fields, `omens` and `idle`. Everything that was there before keeps its meaning.

## 0.1.0

The first release.

- The mirror language, with dials, moves, rules and ends.
- `mary look`, which checks every reachable state and gives the shortest path to a broken rule.
- `mary draw`, which paints the star map as SVG.
- `mary echo`, which replays a recording of a real program.
- The Aida story, with an experiment that anyone can run.
