# The Aida story

This is the first real system E-Mary was used on, told from the promise in the code to the proof that the repair works. Everything here can be run again on your own machine.

## The promise

[Aida](https://github.com/ax5hay/AIDA) has a workspace called Parity, where clinics file their antenatal care returns. The capture screen makes a clear promise: monthly and daily rows for the same facility and month cannot be mixed. The promise matters because the totals add the rows together, and a clinic that filed both would have its patients counted twice.

## How the server keeps it

At [commit `a1dbe7a`](https://github.com/ax5hay/AIDA/blob/a1dbe7af8f6f71e824e4542d2b72e51868dabc59/apps/parity-api/src/parity/parity.service.ts#L110), `createSubmission` looks for rows of the other kind and refuses if it finds any. If there are none, it goes on to save the new row.

The database has a rule of its own, which says that a facility, year, month and day can appear only once. It cannot help here, because a monthly return is stored as day 0 and a daily one as the day itself, so as far as the database can tell they never collide.

## What the mirror shows

[The mirror](../mirrors/aida/monthly-return.mirror) has three clerks, and the important choice is that looking and saving are separate moves, just as they are separate queries in the code. E-Mary finds 39 states, and 7 of them break the promise. The shortest way there takes four moves:

1. The monthly return looks for daily rows and finds none.
2. The daily return looks for a monthly row and finds none.
3. The monthly return is saved.
4. The daily return is saved, although a monthly one now exists.

## Whether it really happens

A mirror can be wrong, so we asked Aida herself. The experiment takes her own service, unchanged, connects it to PostgreSQL 16, and files one monthly and two daily returns at the same moment for a new facility. It does this two hundred times.

```sh
./proof/aida/run.sh
```

In our last run, 199 of the 200 rounds stored the forbidden mix. Please read that number with care. The experiment sends the returns together on purpose, and in daily use the moment between the check and the save is short, so it would happen far less often. What the experiment shows is that nothing in the system prevents it.

We also wrote down the order of events in one of those rounds. It is saved as [a recording](../mirrors/aida/monthly-return.echo), and when E-Mary replays it she arrives at the same broken rule.

## The repair

The check and the save have to happen as one step. [The patch](../proof/aida/lock.patch) puts both in a single transaction that first takes a lock for that facility and month, so a second return has to wait until the first has been saved. Returns for other facilities and other months carry on without waiting.

In [the mirror of the repaired flow](../mirrors/aida/monthly-return-locked.mirror), looking and saving have become a single move. It has 11 states, and no order of moves can break the promise. The experiment agrees, with no mixed months in two hundred rounds.

The patch is a demonstration that lives in this repository, and it has not been applied to Aida.
