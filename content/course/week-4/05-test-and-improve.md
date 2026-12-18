---
title: Test, monitor and improve your agent
summary: Test workflows with a simple checklist, watch cost and reliability, read logs when something fails, and keep your agent updated and backed up.
minutes: 20
---

An agent you rely on needs the same care as any tool you depend on: testing before you trust it, a quick check now and then, and regular maintenance. This lesson gives you a light routine for all three.

## Test before you trust

Before relying on a workflow or scheduled job, run it at least three times and check each result against this list:

> **Check:** Workflow test checklist
>
> 1. **Correct:** facts, numbers, names and dates match the sources.
> 2. **Complete:** every step ran, nothing was skipped silently.
> 3. **Consistent:** the format is the same each time.
> 4. **Honest:** unknowns are marked instead of guessed.
> 5. **Safe:** nothing was sent, deleted or changed without approval.
> 6. **Affordable:** the cost per run is acceptable (see below).

Test with awkward inputs too: an empty task list, a message in Pidgin, a document with no dates, a web page that is down. A good workflow handles them gracefully.

## Watch cost

```bash
hermes insights          # usage and estimated cost over time
hermes usage             # your account's rate-limit windows, where supported
```

Also check your provider's dashboard weekly. If a workflow costs more than it is worth:

- Shorten prompts and skills, and keep memory tidy.
- Use `/new` more often in conversations.
- Run jobs less often (weekly instead of daily).
- Use a cheaper model for simple jobs: `hermes cron edit <job> --model <cheaper-model>`.

## Reliability check, every week

Spend five minutes every Monday:

```bash
hermes status            # all parts healthy?
hermes cron list         # jobs scheduled as expected?
hermes cron runs         # any failed runs last week?
hermes doctor            # anything to fix?
```

## When something fails

1. **Read the error** in the job's run history (`hermes cron runs`) or in the chat.
2. **Look at the logs:**

```bash
hermes logs
```

3. **Reproduce it in a chat.** Paste the job's prompt into a `/new` conversation and watch each step.
4. **Fix the cause**, usually one of: a missing file or wrong path in memory, a tool switched off, an expired connector or key, or an unclear step in a skill.
5. **Write it down** in `my-agent-notes` so the fix is quick next time, or add it to the skill's **Pitfalls** section.

## Keep it updated and backed up

| Task | How often | Command |
|---|---|---|
| Update Hermes | Every week or two | `hermes update` |
| Check settings after an update | After each update | `hermes config check` |
| Back up everything | Monthly, and before big changes | `hermes backup` |
| Review skills and memory | Monthly | `hermes skills list`, `/journey` |
| Rotate API keys | Every few months, or immediately if exposed | Your provider's dashboard |

> **Stay safe:** Keep at least one recent backup somewhere private and offline. It contains your keys, so treat it like a password.

> **Exercise:** Run your morning briefing job three times (`hermes cron run morning-briefing`) and score each run against the six-point checklist. Record the estimated cost per run from `hermes insights`.
