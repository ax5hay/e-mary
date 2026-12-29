<p align="center">
  <img src="art/monthly-return.svg" width="100%" alt="A star map drawn by E-Mary. Thirty-nine states sit inside a round mirror, and a glowing red path shows the four moves that lead to a broken rule.">
</p>

<h1 align="center">E-Mary</h1>

<p align="center">
  Finds the order of events that breaks your system, and shows it to you as a star map.
</p>

<p align="center">
  <a href="https://github.com/ax5hay/e-mary/actions/workflows/check.yml"><img src="https://github.com/ax5hay/e-mary/actions/workflows/check.yml/badge.svg" alt="Check status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-MIT-c9384a" alt="MIT licence"></a>
  <a href="https://blood-lang.org"><img src="https://img.shields.io/badge/written%20in-Blood%200.0.26-5d0f1c" alt="Written in Blood 0.0.26"></a>
</p>

Some bugs only appear when things happen in an unlucky order. Two people press save at the same moment, or a retry arrives after the first request has already gone through, and something that was supposed to be impossible is suddenly sitting in your database. Ordinary tests rarely catch these, because each step works perfectly well when you try it alone.

E-Mary looks for them on purpose. You describe one flow of your system in a small text file called a mirror, along with the rules that should always hold. She then works through every order in which the steps could happen, and if any of them breaks a rule, she shows you the shortest one.

Her name comes from the legend of Bloody Mary, who appears when you look into a mirror and call her, and from [Blood](https://blood-lang.org), the language she is written in.

## A real bug she found

[Aida](https://github.com/ax5hay/AIDA) collects monthly returns from health facilities. A clinic can file one return for the whole month or a separate one for each day, but it must never do both, because the same patients would then be counted twice. The server checks for this before it saves, and if you try it by hand it refuses exactly as it should.

The picture above is what E-Mary makes of that flow. When a monthly return and a daily one arrive together, each is checked before the other has been saved, so both checks pass and both rows are stored.

To make sure this was a fault in Aida and not in our description of it, we ran Aida's own service against a real PostgreSQL database and sent three returns at once, two hundred times over. Nearly every round ended with the forbidden mix. With one lock added around the check and the save, it never happened again, and the map changed to this:

<p align="center">
  <img src="art/monthly-return-locked.svg" width="100%" alt="The star map after the fix. Eleven states sit in a calm blue mirror, and every rule holds.">
</p>

You can run the whole experiment yourself with one command, and [the full story](docs/aida.md) explains each step along the way.

## Try it

You need [Blood 0.0.26](https://github.com/anomalyco/blood#get-started), which runs on Apple silicon Macs and on Linux.

```sh
git clone https://github.com/ax5hay/e-mary
cd e-mary
blood build mary.main -o out/mary

./out/mary look mirrors/aida/monthly-return.mirror
```

She answers with the path that leads to the problem:

```text
  monthly-return  haunted

  The rule never-mixed breaks after 4 moves.

  1  monthly-finds-no-days
     The server looks for daily rows and finds none.
  2  day-one-finds-no-month
     The server looks for a whole-month row and finds none.
  3  monthly-saves
     The whole-month row is written without looking for daily rows again.
  4  day-one-saves
     The daily row is written without looking for a whole-month row again.

  39 states, 62 moves, 7 broken
```

## Walk through it yourself

`mary show` turns a mirror into the observatory, a web page where you can stand on any star, see what the system remembers there and choose what happens next. It plays the path to the problem for you when it opens, and the address of the page always describes where you are.

```sh
./out/mary show mirrors/aida/monthly-return.mirror -o monthly-return.html
```

<p align="center">
  <img src="art/observatory.png" width="100%" alt="The observatory, showing the Aida mirror. A panel on the left lists what each clerk has done and what can happen next, and a red path crosses the star map to the state that breaks the rule.">
</p>

The page is a single file that never contacts the network, so you can attach it to an issue or send it to a colleague who has nothing installed.

## The commands

| Command | What it does |
|---|---|
| `mary new NAME` | Writes a starter mirror for you to change, with a mistake in it to find. |
| `mary look FILE` | Checks every rule in every state the mirror can reach, and gives the shortest path to each one that breaks. |
| `mary show FILE -o map.html` | Builds the observatory for a mirror. |
| `mary draw FILE -o map.svg` | Paints the star map as an SVG you can put in a README or a pull request. |
| `mary echo FILE RECORDING` | Replays what your real program did and tells you whether the mirror still agrees with it. |

## Use it on your own project

Run `mary new checkout` to get a mirror you can change, or start from an empty file. A mirror is short enough to read in one sitting. This one describes a payment that can be retried:

```text
mirror checkout
say A customer pays, the connection drops, and the app tries again.

dial payment: waiting | sent | lost
dial charges: none | one | two

move customer-pays
  when payment = waiting and charges = none
  then payment = sent and charges = one

move reply-is-lost
  when payment = sent
  then payment = lost

move app-tries-again
  when payment = lost and charges = one
  then payment = sent and charges = two

rule charged-once
  say Nobody should pay twice for the same order.
  never charges = two
```

It works beside a project in any language, because the mirror describes behaviour and never touches your code. If you work with a coding agent, [there is a prompt](docs/agents.md) that asks it to read a flow in your code and write the first draft for you.

Once a mirror is in your repository, `mary look` can run with the rest of your tests. It exits with 0 when every rule holds and with 1 when one can break, and `--json` prints the same answer for other programs to read.

## What she can and cannot tell you

When E-Mary says a rule holds, she has checked every state the mirror can reach, so the answer is complete for the mirror. It is only as true of your program as the mirror is, and a mirror that leaves out an important step will miss the bug hiding in it. That is the reason `mary echo` exists: a recording from the real program shows you where the two have drifted apart.

She is at her best with flows that have a handful of steps and several things going on at once, such as payments, sign-ins, bookings, queues and syncing. She has nothing to say about slow queries or wrong colours.

This is an early release, and Blood itself is still pre-alpha, so expect both to change. Each release of E-Mary is tied to one version of Blood that we have tested.

## Find your way around

| If you want to | Read |
|---|---|
| Write a mirror | [The mirror language](docs/language.md) |
| Follow the Aida bug from start to finish | [The Aida story](docs/aida.md) |
| Have a coding agent write the first draft | [Working with an agent](docs/agents.md) |
| Understand how it is built and where it can grow | [Architecture](docs/architecture.md) |
| Know what we call things, and why | [The lexicon](docs/lexicon.md) |
| See what is planned | [Roadmap](docs/roadmap.md) |
| Help out | [Contributing](CONTRIBUTING.md) |

E-Mary is free to use under the [MIT licence](LICENSE).
