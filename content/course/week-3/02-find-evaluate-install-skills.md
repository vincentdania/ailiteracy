---
title: Find, evaluate and install skills
summary: Search the skills hub, inspect a skill before installing, understand trust levels and security scans, and remove skills you no longer need.
minutes: 25
---

Thousands of skills have been published by Nous Research, other companies and the community. Some are excellent; some are poor; a few are dangerous. In this lesson you will learn to find skills and, more importantly, to check them before you install.

## Where skills come from

Hermes can install skills from several sources:

| Source | What it is | Trust level |
|---|---|---|
| Bundled | Ships with Hermes | Built in, always trusted |
| `official` | Optional skills maintained in the Hermes repository | Official |
| Trusted repositories | Well-known publishers, such as OpenAI's and Anthropic's public skill collections | Trusted |
| Everything else | Community directories, GitHub repositories and direct links | Community: install with care |

## Find skills

In **Desktop**, open **Capabilities → Skills** and browse the catalog of optional skills.

In the **terminal**:

```bash
hermes skills browse                     # everything, official first
hermes skills browse --source official   # only official optional skills
hermes skills search invoice             # search by keyword
```

## Inspect before you install

Always read a skill before installing it:

```bash
hermes skills inspect <identifier>
```

This shows the skill's description and contents without installing anything. Ask yourself the questions in this checklist:

> **Check:** Before installing a skill:
>
> 1. **Who published it?** Official, a known company, or an unknown account?
> 2. **Does the description match what you need?** Avoid skills that do far more than your task.
> 3. **What does it ask the agent to do?** Read the procedure. Look for steps that send data somewhere, download and run code, or ask for passwords.
> 4. **Does it need keys or accounts?** Skills can declare required API keys. Make sure you understand why.
> 5. **Does it include scripts?** Scripts run on your computer. If you cannot tell what a script does, ask your agent to explain it line by line, or skip the skill.
> 6. **Is it maintained?** Recently updated skills from active publishers are safer.

## Security scanning

Every skill installed from the hub is scanned by Hermes's built-in scanner for signs of data theft, prompt injection and destructive commands. The result is one of:

- **Safe**: installs normally.
- **Caution or warning**: for community skills you are shown the findings. You *can* override with `--force`, but you should only do so if you have read the skill and understand why it was flagged.
- **Dangerous**: blocked. It cannot be installed, even with `--force`.

> **Stay safe:** A clean scan does not prove a skill is safe. Scanners catch known patterns, not every trick. Your own reading of the skill is the real check.

## Install a skill

```bash
hermes skills install <identifier>
```

For example, an official optional skill:

```bash
hermes skills install official/<category>/<skill-name>
```

Or, in Desktop, click **Install** next to a skill in the catalog. Then start a `/new` conversation and try it.

## Keep skills up to date and remove ones you do not use

```bash
hermes skills check        # are updates available?
hermes skills update       # install updates
hermes skills audit        # rescan installed hub skills
hermes skills uninstall <name>
```

Fewer, better skills work better than many overlapping ones: when two skills have similar descriptions, the agent may pick the wrong one.

> **Exercise:** Search for two skills related to your work (for example, `hermes skills search spreadsheet`). Inspect both. In `my-agent-notes`, score each against the six-question checklist above, then install the better one and test it with a non-private example.
