---
title: Use a Claude or ChatGPT subscription you already pay for
summary: What your Claude or ChatGPT plan can and cannot pay for inside Hermes, the routes that follow each company's rules, and how to set them up without surprise bills.
minutes: 25
required: false
---

Many students already pay for ChatGPT or Claude. A natural question is: "Can my agent use the subscription I already have, instead of paying again?" The honest answer is **sometimes, and the rules differ between the two companies.** This lesson explains them plainly, so you choose a route that works and does not put your account at risk.

This lesson is optional. Skip it if you don't pay for either.

> **Checked on 18 December 2026** against Hermes's provider documentation, Anthropic's Claude Code legal page and both companies' pricing pages. These rules have changed several times this year. Before you rely on a route, check the provider page in Hermes's docs and your plan's own page.

## First, the key idea

A **subscription** (ChatGPT Plus, Claude Pro and so on) pays for you to use that company's own apps. An **API key** pays per use for software, like Hermes, to call the models. Companies decide whether, and how, a subscription can be used by other software. So for each plan, ask: **does it allow Hermes, and what does Hermes's usage actually get billed to?**

## ChatGPT (OpenAI)

Hermes has a built-in sign-in for ChatGPT plans called **ChatGPT or Codex Subscription**. It uses OpenAI's Codex models and your plan's Codex allowance, not a separate API bill.

| Plan (monthly, USD) | Works with Hermes? |
|---|---|
| Free | Has limited Codex access. Expect to hit limits quickly. |
| Go ($8, with ads) | Limited Codex access. Not well tested with Hermes. |
| Plus ($20) | Yes. The usual starting point. |
| Pro ($100, or the $200 tier) | Yes, with 5x or 20x more Codex use than Plus. |

### Set it up

1. In ChatGPT on the web, check your security settings (or your workspace's settings) and make sure **device code login** is allowed. Work and school accounts may need an administrator to allow it.
2. On your computer run:

   ```bash
   hermes model
   ```

   and choose **ChatGPT or Codex Subscription**. In Hermes Desktop, choose it under **Settings → Model**.
3. Hermes shows a web address and a short code. Open the address, sign in to ChatGPT, enter the code and approve.
4. Pick one of the models offered and send a test message.

> **Good to know:**
> - Only some models may answer on a ChatGPT sign-in. If one gives "model not found", pick another in `hermes model`.
> - Your plan has usage limits that reset over time (for example every few hours and every week). Hermes and your other ChatGPT use share them. When you hit a limit, Hermes stops replying until it resets, so a backup provider (lesson 6) is useful.
> - OpenAI has not published specific rules for this kind of sign-in by other software. The normal ChatGPT terms apply, including not trying to get around usage limits. Use it for yourself, at a normal pace.

## Claude (Anthropic)

Anthropic is stricter. Its Claude Code legal page says sign-in with a Claude account is for Claude Code and Anthropic's own apps, and that other developers must not route requests through Free, Pro, Max or Ultra plan sign-ins. Hermes's documentation reflects this. In practice:

| Your plan (monthly, USD) | What you can do in Hermes |
|---|---|
| Free | Nothing from the plan. Use an API key or another provider. |
| Pro ($20, or $17 a month billed yearly) | Your Pro allowance **cannot** power Hermes. Use an Anthropic API key (pay per use) or OpenRouter. |
| Max ($100) or Ultra ($200) | These plans now include monthly **API credits** ($100 and $200). Spend them through an API key (Route A). Hermes's built-in Claude sign-in also works, but only bills **extra usage** you have bought, never your plan's included allowance. |

### Route A (recommended): an Anthropic API key

This is the cleanest, fully allowed way to run Claude models in Hermes, and it is the only one suitable for an always-on agent.

1. Go to **platform.claude.com** (the Claude Console) and sign in with the same account.
2. Open **Billing**. If you are on Max or Ultra, check that your included API credits appear there. Otherwise add a small amount of prepaid credit (for example $5) and set a **monthly spend limit**.
3. Open **API keys**, click **Create key**, name it `hermes-laptop` and copy it.
4. In Hermes Desktop, open **Settings → Providers → Anthropic** and paste it. On the command line:

   ```bash
   hermes config set ANTHROPIC_API_KEY paste-your-key-here
   hermes model
   ```

   then choose **Anthropic** and a Claude model.

At the time of writing, Anthropic's list prices per million tokens are about $2 in / $10 out for Sonnet, $0.10 / $0.50 for Haiku (short prompts) and $4 / $20 for Opus. A light personal agent on Sonnet usually costs a few dollars a month. Check usage on the Console's **Usage** page.

### Route B: let Hermes hand coding jobs to Claude Code

If you have any paid Claude plan and you write code, you can install Anthropic's own **Claude Code** program and sign in to it with your plan. Anthropic allows this, because you are using its unmodified app. Hermes ships a `claude-code` skill that can ask Claude Code to do a coding task and report back.

Your Hermes agent still needs its own model (any route in this lesson). Claude Code's work counts against your Claude plan's normal limits. This is useful for coders, and you can skip it otherwise.

### What to avoid

You may see videos or plugins that make Hermes "pretend" to be Claude Code, or copy your Claude login into another app, so the plan's included allowance pays for the agent. These routes break Anthropic's rules as written. They can also stop working without warning, or charge you unexpected extra usage. Anthropic says it may enforce its rules without notice, which can mean losing access to your account. **Don't use them in this course.**

## Which should I choose?

- **You pay for ChatGPT Plus or Pro:** use the built-in ChatGPT sign-in, and add OpenRouter or Nous Portal as a backup.
- **You pay for Claude Max or Ultra:** create an Anthropic API key and spend your included API credits.
- **You pay for Claude Pro:** keep Pro for the Claude app. Power Hermes with OpenRouter, Nous Portal or a small prepaid Anthropic API balance.
- **You pay for neither:** you don't need to. Lesson 6 (OpenRouter) or Nous Portal is simpler.

> **Exercise:** In `my-agent-notes`, write which plans you already pay for, the route you chose from this lesson, and where you will check your usage each week.
