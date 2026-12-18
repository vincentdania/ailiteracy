---
title: Choose where your agent runs and which model it uses
summary: Pick between Hermes Desktop, the command-line install and Hermes Cloud, and choose an AI model provider that fits your budget.
minutes: 20
---

Before installing anything, make two decisions:

1. **Where will Hermes run?** On your own computer, or in the cloud.
2. **Which AI model will it use?** And who will you pay for it?

Write both choices in your `my-agent-notes` file. You can change either one later without losing your settings.

## Decision 1: where Hermes runs

| Option | Best for | What you need | Trade-offs |
|---|---|---|---|
| **Hermes Desktop** (recommended to start) | Most students | A Mac with Apple Silicon (M1 or newer) on macOS 13 or later, or a Windows 11 PC (version 22H2 or later) | Easiest to use. Your agent is only awake when the computer is on. |
| **Command-line install** | Intel Macs, older Windows (through WSL2), Linux, or anyone comfortable with a terminal | A terminal and an internet connection | Same agent, typed commands instead of buttons. |
| **Hermes Cloud** | People who want the agent available 24/7, such as for Telegram and scheduled jobs | A Nous Research account and a paid plan | Always on, nothing to maintain. A monthly cost; check the current price on the Hermes Cloud page before you subscribe. |

You can start on your computer and move to Hermes Cloud later. Hermes 1.0 can move your profile, memories, skills, schedules and chats to a Cloud agent, and the Desktop app can manage both from one window.

> **Tip:** Not sure which Mac you have? Click the Apple menu, then **About This Mac**. If it says "Chip: Apple M1" (or M2, M3, M4 and so on) you can use Hermes Desktop. If it says "Processor: Intel", use the command-line install.

> **Tip:** On Windows, press **Windows + R**, type `winver` and press Enter. You need Windows 11 version 22H2 or later for Hermes Desktop.

### A word about power and internet

Scheduled jobs only run while Hermes is running. If your laptop sleeps, loses power or goes offline, the morning briefing you schedule in Week 4 will run late or not at all. That is fine while you learn. When you rely on your agent every day, consider Hermes Cloud or a small always-on server. Week 4, lesson 3 compares every option with current prices.

## Decision 2: the AI model

Hermes needs a model provider. The provider runs the AI model and charges for usage. The three simplest routes:

| Route | How it works | Good for |
|---|---|---|
| **Free start** | Hermes's first-run setup may offer "Free, start now — no account, no API key" | Trying Hermes on day one. It uses one starter model with limits, and is not offered everywhere or forever. |
| **Nous Portal** | One sign-in from Hermes gives you 300+ models plus web search, image generation and browser tools | The simplest paid setup, with no separate keys to manage |
| **Your own API key** (OpenRouter, OpenAI, Anthropic, Google Gemini, DeepSeek and others) | Create an account with the provider, add credit, create an API key and paste it into Hermes | People who already have an account, or want to pay one provider directly. Lesson 6 sets up OpenRouter step by step. |
| **A subscription you already pay for** (ChatGPT, Claude) | Sign in to your plan from Hermes, where the company allows it | ChatGPT Plus or Pro users. Claude plans have strict rules: lesson 7 explains what works. |

> **New word:** An **API key** is a long secret code that lets Hermes use your account with a provider. Anyone who has it can spend your credit, so treat it like a password.

### Choosing a model

Agents need models that are good at following instructions and using tools. Hermes also needs a model with a large "context window" (at least 64,000 tokens) and refuses smaller ones. In practice:

- Start with a **mid-priced, well-known model** that your provider lists as good for agents or tool use. Nous Portal's documentation suggests models such as Claude Sonnet, GPT-5.5, Gemini Pro or DeepSeek V4 Pro for agent work.
- Avoid the very cheapest or smallest models while learning. They make more mistakes with tools, which is confusing when you are new.
- You can switch models at any time, and you can give background tasks a cheaper model later.

### Keeping costs under control

- **Set a spending limit** with your provider if it offers one, or add a small amount of prepaid credit instead of attaching an open-ended card.
- **Start new chats often** (`/new`). Long conversations send more text to the model each time and cost more.
- **Check usage weekly.** The `hermes insights` command and your provider's dashboard show what you spent.
- Paying in dollars from Nigeria: some providers reject certain Naira cards. A dollar card from your bank or a virtual dollar card usually works. Use prepaid credit where possible so a mistake cannot run up a large bill.

> **Stay safe:** Never share your API key in a chat, a screenshot, an assignment or the Telegram group. If a key ever leaks, delete it in the provider's dashboard straight away and create a new one.

## Write down your plan

> **Exercise:** In `my-agent-notes`, record:
>
> 1. Where Hermes will run (Desktop on Mac, Desktop on Windows, command line, or Cloud).
> 2. Your model route (free start, Nous Portal, or your own key, and which provider).
> 3. A monthly budget you are comfortable with while learning.

In the next lesson you will install Hermes using the option you chose.
