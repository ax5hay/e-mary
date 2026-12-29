# Working with an agent

A coding agent is good at reading a flow and writing down what it does, which makes it a helpful partner for the first draft of a mirror. The part that needs you is the judgement: whether the steps are split in the right places, and whether the rules are the ones your system really promises.

## A prompt to start from

Replace the first line with the flow you care about, and paste the rest as it is.

```text
Write a mirror for this flow: <for example, "a customer pays for an order">.

Read https://github.com/ax5hay/e-mary/blob/main/docs/language.md first, because it
describes the whole language.

Then read the code for the flow and follow these rules:

- Make every database query, network call and message its own move. If the code
  reads something and writes it later, those are two moves, because something else
  can happen in between. Only combine them when a lock, a transaction at a strict
  enough isolation level, or a database constraint makes them one step.
- Include at least two people or processes doing this at the same time.
- Include failure: replies that are lost, retries, and work that is done twice.
- Take the rules from promises the system already makes, in its error messages,
  its documentation or its constraints. Tell me where you found each one.
- Leave out anything that no rule depends on.

Save the mirror as mirrors/<flow>.mirror, run `mary look` on it, and explain the
answer to me. If a rule breaks, show me the lines of code behind each move in the
path before you suggest a repair.
```

## Reading the draft

Start with the moves, and for each one ask whether anything could happen halfway through it. Most mistakes in a mirror are two steps that were written as one, because those hide exactly the bugs you are looking for.

It also helps to break something deliberately. Remove a condition you believe is important and run `mary look` again. If she still says that every rule holds, the mirror is missing something.
