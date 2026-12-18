---
title: Set up an OpenRouter key for your agent
summary: Create an OpenRouter account, add a small amount of credit, make a spending-limited API key and connect it to Hermes, so one key gives your agent hundreds of models.
minutes: 20
required: false
---

OpenRouter is a single account that lets you use models from many companies (Anthropic, OpenAI, Google, DeepSeek, Moonshot and others) with **one API key and one balance**. That makes it a popular way to power Hermes if you want to try different models without opening five accounts.

This lesson is optional. Do it if you chose "your own API key" in lesson 3, or if you want a second provider as a backup.

> **Prices in this lesson were checked on 18 December 2026.** They change often, so always confirm on the provider's own page before paying.

## How OpenRouter charges

- **You prepay credit** in US dollars, by card or other methods OpenRouter lists. Each message your agent sends deducts a little from that balance.
- **No mark-up on model prices.** OpenRouter charges the model maker's list price per token. Its own income is a **5.5% fee when you buy credit** on the standard pay-as-you-go plan. Small top-ups also carry a minimum fee, so adding $10 at a time is better value than adding $2 five times.
- **Free models exist**, with limits: 20 requests a minute and 50 a day, rising to 1,000 a day once you have bought at least $10 of credit. An agent can use several requests for one task, so free models are for trying things out, not daily use.
- **Unused credit can expire** after a year, according to OpenRouter's terms. Buy small amounts.

What does a month cost? It depends on the model and how much you use it. As a rough guide, light personal use (a few short sessions most days) on a mid-priced model is often **a few dollars a month**. Long conversations, big documents and frequent scheduled jobs cost more. You will measure your own usage below.

## Step 1: Create an account and add credit

1. Go to **openrouter.ai** and sign up (Google sign-in or email).
2. Open **Credits** from the account menu.
3. Add a small amount, such as **$5 or $10**.

> **Paying from Nigeria:** a dollar card from your bank or a virtual dollar card usually works best. If a Naira card is declined, try another card rather than retrying the same one many times. Avoid turning on automatic top-up while you are learning.

## Step 2: Create a key with a spending limit

1. Open **Keys** (sometimes shown as **API Keys**) and click **Create key**.
2. Name it after where it will live, for example `hermes-laptop`. One key per device makes it easy to switch one off later.
3. If the form offers a **credit limit**, set one, such as **$5**. The key stops working when it reaches the limit, so a mistake or a leaked key cannot drain your whole balance.
4. Click **Create** and **copy the key straight away**. It starts with `sk-or-` and is shown only once.

> **Stay safe:** Paste the key only into Hermes. Never into a chat, a document, a screenshot or the Telegram group. If it leaks, delete it on the Keys page and create a new one.

## Step 3: Connect the key to Hermes

**Hermes Desktop:** open **Settings → Providers**, choose **OpenRouter** under **API keys**, paste the key and save. Then open **Settings → Model**, choose OpenRouter and a model, and click **Apply**.

**Command line:** either run the setup wizard and pick OpenRouter:

```bash
hermes model
```

or save the key directly and then pick a model:

```bash
hermes config set OPENROUTER_API_KEY paste-your-key-here
hermes model
```

The key is stored in the `.env` file in your Hermes folder, which is where secrets belong.

> **Tip:** Hermes can also sign in to OpenRouter through your browser, with no copying and pasting: `hermes auth add openrouter --type oauth`. It creates and stores a key for you. You can still see and delete that key on OpenRouter's Keys page.

## Step 4: Pick a model

OpenRouter lists hundreds of models, with prices shown per million tokens for input (what you send) and output (what the model writes). For agent work:

- Choose a model that OpenRouter or the model maker describes as good at **tool use** or **agents**, with a context window of at least **64,000 tokens**. Hermes refuses smaller ones.
- Start mid-priced. Well-known choices include Claude Sonnet, GPT, Gemini Pro, DeepSeek and Kimi models. Very cheap or very small models make more mistakes with tools.
- Write the model's full name (for example `anthropic/claude-sonnet-…` or `deepseek/deepseek-…`) in `my-agent-notes`.

You can switch at any time with `/model` inside a chat, or `hermes model` in the terminal.

## Step 5: Test it and check what it cost

Start a `/new` chat and send:

```text
Using your tools, list the files in my home folder and tell me how many there are.
```

> **You should now see:** an answer after Hermes runs a quick command (approve it if asked).

Then open **Activity** (or **Logs**) on OpenRouter. You will see that request, the model used and its cost, often a fraction of a cent. Hermes's own estimate is in:

```bash
hermes insights
```

> **If it didn't work:** "401" or "invalid key" means the key was copied wrongly or deleted: create a new one. "402" or "insufficient credits" means your balance or the key's limit ran out. "429" on a free model means you hit the free daily limit: wait, add credit or pick a paid model.

## Optional: use OpenRouter as a backup

If your main provider has an outage, Hermes can fall back to another one automatically. With OpenRouter set up as well as your main provider:

```bash
hermes fallback add
```

Follow the prompts to choose OpenRouter and a model. `hermes fallback list` shows your chain.

> **Exercise:** In `my-agent-notes`, record the model you chose, its input and output price per million tokens, and the cost of your test request from the Activity page. Check again after a week to see what normal use costs you.
