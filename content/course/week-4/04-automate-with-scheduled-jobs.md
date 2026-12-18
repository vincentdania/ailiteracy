---
title: Automate repetitive tasks with scheduled jobs
summary: Create scheduled jobs in plain English, with /cron or from the terminal, attach skills, deliver results to Telegram, and manage, pause and test them.
minutes: 30
---

Scheduled jobs let your agent work without being asked: a briefing every weekday morning, a report every Friday, a reminder before a deadline. Hermes calls them **cron jobs** (after the classic scheduling tool), and Desktop shows them under **Routines**.

> **Important:** Scheduled jobs run only while the Hermes gateway is running (Week 2, lesson 4). If your computer is off or asleep at the scheduled time, the job runs late or not at all. Check with `hermes cron status`.

## Three ways to create a job

### 1. Ask in plain English

In any chat, including Telegram:

```text
Every weekday at 7am, use my morning-briefing skill and send the result to me on Telegram.
```

Hermes creates the job and confirms the schedule. Always read the confirmation: check the time, the days and where results will be delivered.

### 2. The /cron command in a chat

```text
/cron add "weekdays at 7am" "Prepare my morning briefing" --skill morning-briefing
```

### 3. The terminal

```bash
hermes cron create "weekdays at 7am" "Prepare my morning briefing" \
  --skill morning-briefing \
  --name morning-briefing \
  --deliver telegram \
  --timezone Africa/Lagos
```

On Windows PowerShell, put the whole command on one line instead of using `\`.

## Writing schedules

| You write | It means |
|---|---|
| `in 30m`, `in 2h`, `in 1d` | Once, after that delay |
| `every 2h`, `every day at 9am` | Repeating |
| `weekdays at 7am` | Monday to Friday at 7am |
| `every monday 9am`, `every friday at 4pm` | Once a week |
| `monday, wednesday at 9am` | Selected days |
| `0 9 * * 1-5` | A classic cron expression (9am, Monday to Friday) |

> **Tip:** Set `--timezone Africa/Lagos` (or the equivalent in your request: "at 7am Lagos time") so jobs run on West Africa Time even if your computer's clock is set differently.

## Where results go

The `--deliver` option decides where the job's output is sent:

| Value | Destination |
|---|---|
| `origin` | Back to the chat where you created the job (the default from messaging apps) |
| `local` | Saved in your Hermes folder under `cron/output/` (the default from the terminal) |
| `telegram` | Your Telegram home channel (set with `/sethome` in Week 2) |

## Write prompts that work without you

A scheduled job runs when nobody is watching, so its prompt must be complete:

- **Self-contained.** "Prepare my morning briefing using my task file and the topics in memory" rather than "do the usual".
- **Use a skill** for the procedure, so the prompt stays short and the output stays consistent.
- **Read-only where possible.** Briefings and reports should gather and report, not change things.
- **No approvals needed.** By default, if a scheduled job tries a risky command, Hermes denies it, because nobody is there to approve. Design jobs so they do not need to.

## Manage your jobs

```bash
hermes cron list                    # all jobs, their schedule and next run
hermes cron run morning-briefing    # run it at the next tick, to test now
hermes cron pause morning-briefing
hermes cron resume morning-briefing
hermes cron remove morning-briefing
hermes cron runs                    # history of past runs
hermes cron doctor                  # checks jobs for common problems
```

The same actions work in a chat (`/cron pause morning-briefing`) and in Desktop under **Routines**.

> **Stay safe:** Review your jobs every few weeks with `hermes cron list`. Remove the ones you no longer use: every run costs model usage. In an emergency, `hermes pause` stops all scheduled work and new gateway activity at once, and `hermes resume` restarts it.

## Your first two jobs

> **Try it:** Create two jobs:
>
> 1. **Morning briefing:** weekdays at 7am, using the `morning-briefing` skill from your Starter Kit, delivered to Telegram.
> 2. **Weekly report:** Fridays at 4pm, using `weekly-report`, delivered to Telegram or saved locally.
>
> Test each one now with `hermes cron run <name>`. Then check the result arrived where you expected.

> **If it didn't work:** If nothing arrives, run `hermes cron status`. "Scheduler is not ready" means no gateway is running: start it with `hermes gateway install` (or `hermes gateway run`). Then check `hermes cron runs` for errors. If the output arrives but is empty or wrong, test the same prompt in a normal chat first and improve the skill.
