---
title: Fix common installation problems
summary: A calm, step-by-step way to diagnose problems, plus fixes for the issues students hit most often in Week 1.
minutes: 20
---

Something will go wrong at some point. That is normal, and fixing it is a skill you will use for as long as you run an agent. This lesson gives you a routine, then the fixes for the most common problems.

## The four-step routine

1. **Read the exact message.** Copy the error text into `my-agent-notes`. The important words are usually near the end.
2. **Run the doctor.** `hermes doctor` checks your install, settings and connections and suggests fixes.
3. **Check one thing at a time.** Change one setting, test, and note the result. Changing three things at once makes it impossible to know what fixed it.
4. **Ask with details.** If you are still stuck, post in the community or bring it to the live class with: your operating system, `hermes --version`, what you did, and the exact error (with any keys removed).

## Useful diagnosis commands

```bash
hermes doctor          # full health check with suggested fixes
hermes status          # status of every part: model, gateway, scheduled jobs
hermes config check    # finds missing or outdated settings
hermes config migrate  # adds new settings after an update
hermes logs            # recent log lines, useful for errors you cannot see
```

## Common problems and fixes

### "hermes: command not found"

The install worked, but your terminal does not know where to find it yet.

- Close the terminal and open a new one.
- On macOS run `source ~/.zshrc`; on Linux run `source ~/.bashrc`.
- On Windows, open a new PowerShell window.
- Still failing? Run the installer again and read its last lines, which show where it put the `hermes` command.

### The installer stops with a download error

- Your connection dropped or is filtered. Try another network (for example, your phone's hotspot) and run the installer again. It is safe to rerun.
- On a work laptop, company security software may block downloads. Ask your IT team, or use a personal computer for the course.

### "Invalid API key", "401" or "Unauthorized"

- The key was copied with a missing character or an extra space. Create a new key and save it again.
- The key belongs to a different provider from the one selected. Run `hermes model` and check.
- Your account has no credit. Check the provider's billing page.

### "Insufficient credit", "402" or "quota exceeded"

Add credit with your provider, or switch to a cheaper model for practice with `hermes model`.

### "Rate limit" or "429"

You sent too many requests in a short time for your plan. Wait a minute. If it happens often, start new chats more frequently (`/new`) or upgrade your plan.

### "Context window too small"

Hermes needs a model with a context window of at least 64,000 tokens for reliable tool use. Pick a larger model with `hermes model`.

### Replies are slow

- Large "reasoning" settings make models think longer. Lower it with the reasoning pill in Desktop, or `/reasoning` in a chat.
- Very long conversations are slower and more expensive. Use `/new`.
- Check your internet speed.

### Hermes wants to run a command and you are not sure what it does

Choose **deny**. Then ask Hermes, "Explain what that command would have done, step by step, before I approve it." You will learn more about approvals in Week 2.

### Desktop opens but chats never start

Open **Settings → Model** and check that a main model is selected and applied. Then open **Settings → Machines** and make sure the **Local** machine is connected.

## When to start again

If your settings get badly tangled while you are learning, you can make a backup and start fresh:

```bash
hermes backup
```

This creates a zip file of your Hermes settings, skills and chats in your home folder. Keep it somewhere safe: it contains your API keys. With the backup made, you can run `hermes setup` to go through setup again, and restore later with `hermes import` if you need to.

> **Stay safe:** A backup zip contains your secrets. Do not email it, upload it to a shared drive or post it in the community.

## Get Claude's help

Stuck on an error you can't read? The **Claude prompts cheat sheet** (a PDF on your course page and in the Starter Kit) has copy-and-paste prompts for asking Claude to help you install, configure and update Hermes, one step at a time. Its first rule matters most: remove any keys from an error before you paste it, and never paste a key into Claude.

> **Exercise:** Run `hermes doctor` and `hermes status`. Copy any warnings into `my-agent-notes`, and for each one write whether you fixed it or whether it is expected at this stage (for example, Telegram not set up yet).
