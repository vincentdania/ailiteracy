---
title: "Choose where your agent lives: your PC, a server or Hermes Cloud"
summary: Compare running Hermes on your own computer, a spare machine at home, a rented server (VPS) or Hermes Cloud, with what each costs and when to move up.
minutes: 25
---

Until now Hermes has lived on your computer. That is perfect for learning. But from the next lesson onward you will schedule jobs, and a scheduled job only runs while Hermes is running. So it is time to decide where your agent should live day to day.

Remember there are **two separate bills**:

1. **The model** (Nous Portal, OpenRouter, an API key or a subscription). You pay this wherever Hermes runs.
2. **The place Hermes runs.** This lesson is about that one.

> **Prices were checked on 18 December 2026,** are in US dollars or euros before tax, and change often. Confirm on the provider's page before you pay. Hyrax has no paid relationship with any provider mentioned here.

## The options at a glance

| Option | Monthly cost for the place it runs | Always on? | Effort | Best for |
|---|---|---|---|---|
| **1. Your own laptop or desktop** | $0 extra | Only while it's on and awake | Lowest | Learning, and agents you use while at your desk |
| **2. A spare computer at home** | $0 extra, plus electricity and data | Only with steady power and internet | Medium | People with reliable power, or a UPS or inverter |
| **3. A rented server (VPS)** | About €6 to $24 | Yes | Medium to high (command line) | People comfortable with a terminal who want control and low cost |
| **4. Hermes Cloud** | Included with a Nous Portal paid plan (from $20) | Yes | Lowest | People who want always-on with nothing to maintain |

## Option 1: your own computer

**What you need:** Hermes Desktop runs on a Mac with Apple Silicon on macOS 13 or later, or Windows 11 version 22H2 or later. Older Macs, Windows 10 and Linux use the command-line install. Hermes uses the model over the internet, so it doesn't need a powerful computer.

**Cost:** nothing extra.

**The catch:** if your laptop sleeps, travels with you, loses power or goes offline, your Telegram bot goes quiet and scheduled jobs run late or not at all.

Good habits if you stay here:

- In your power settings, stop the computer sleeping while plugged in.
- Schedule jobs for times your computer is normally on.
- Check `hermes cron status` when something didn't run.

## Option 2: a spare computer at home

An old laptop or a small "mini PC" can run Hermes all day using the command-line install and the gateway as a background service. It is the same idea as a server, but at home.

**Cost:** the machine you already have, plus electricity and data.

**The catch:** power cuts and internet outages stop your agent. In Nigeria that usually means you also need a UPS, inverter or solar setup and a reliable data plan. If you don't already have them, a rented server is often cheaper and more dependable.

> **Note:** Keep it in a safe place, update it regularly, and don't expose it to the internet. Hermes talks to Telegram and your model provider by making outgoing connections, so you don't need to open any ports.

## Option 3: a rented server (VPS)

A **VPS** (virtual private server) is a small Linux computer you rent in a data centre, by the month or hour. It is always on, with steady power and fast internet.

**What size?** Hermes's own guidance is a minimum of 1 GB of memory, with 2 to 4 GB recommended. Choose **2 to 4 GB** so updates, browser tools and a few skills run smoothly. You do **not** need a GPU.

Example prices (December 2026, before tax):

| Provider | Plan | Memory | Price |
|---|---|---|---|
| Hetzner | CX23, 2 vCPU | 4 GB | €5.99 a month. Hetzner sometimes shows this plan as sold out; its other shared plans start at €5.49 |
| DigitalOcean (worldwide) | Basic, 1 vCPU | 2 GB | $12 a month |
| DigitalOcean | Basic, 2 vCPU | 4 GB | $24 a month |

Other reputable providers have similar plans. Compare memory, price and the nearest data-centre location. Europe is usually fine from Nigeria.

**The catch:** you set it up and keep it updated yourself, from the command line. The Starter Kit's guide **Run your agent on an always-on server** walks you through it step by step: a safe user account, installing Hermes, moving your agent across with `hermes backup` and `hermes import`, Telegram, and running the gateway as a service that restarts on its own.

> **Stay safe:** On a server, never run Hermes as `root`, keep approvals on, allow only your own Telegram user ID, and turn on the provider's backups or snapshots. The Starter Kit's security checklist covers the rest.

## Option 4: Hermes Cloud

Hermes Cloud is Nous Research's managed hosting: one click in Nous Portal gives you an always-on agent, and you talk to it from Hermes Desktop, the Hermes Mobile app, a browser or Telegram. Nous handles updates and uptime.

Each paid Nous Portal plan includes one Cloud agent, along with monthly model credit:

| Nous Portal plan | Price | Model credit each month | Included Cloud agent |
|---|---|---|---|
| Free | $0 | None (free models only) | None |
| Plus | $20 a month | $22 | 4 GB memory, 25 GB storage |
| Super | $100 a month | $110 | 4 GB memory, 100 GB storage |
| Ultra | $200 a month | $220 | 8 GB memory, 100 GB storage |

Extra or larger Cloud agents are charged per day from your Nous credit, and Portal shows the price before you create one. Stopping an agent drops it to a lower storage-only rate, but its scheduled jobs won't run while it is stopped.

**Why it is good value for many students:** on Plus, $20 a month covers both the always-on agent and $22 of model use, with no server to manage.

**The catch:** you depend on Nous's service, and the model credit is tied to Nous Portal rather than your own API keys (you can still add your own keys).

Hermes can move your profile, memory, skills, schedules and chats from your computer to a Cloud agent, and Hermes Desktop can manage both from one window.

## What about my phone, or running the AI model myself?

- **Phone:** the Hermes Mobile app (iPhone, iPad and Android) lets you **talk to** an agent running on your computer, a server or Hermes Cloud. Running the agent itself on Android, through Termux, is an early preview, and Android often stops background apps, so it is not a good home for an always-on agent.
- **Local models:** Hermes can use an AI model running on your own machine (for example through Ollama or LM Studio), so there is no per-message bill. But a model good enough for agent work, with the 64,000-token context window Hermes needs, generally wants a computer with **24 GB or more of memory**, and it is slower than cloud models. Treat it as a later experiment, not a starting point.

## Our recommendation

1. **While learning (Weeks 1 to 4):** stay on your own computer.
2. **When you start relying on your agent every day:**
   - If you want zero maintenance, use **Hermes Cloud** with Nous Portal Plus.
   - If you're comfortable with the command line and want the lowest cost and full control, use a **2 to 4 GB VPS** with your own model key, following the Starter Kit guide.
3. Either way, keep your laptop install for experiments, and move your finished agent across with `hermes backup` and `hermes import`, or Hermes Desktop's move to Cloud.

> **Exercise:** In `my-agent-notes`, write:
>
> 1. Where your agent will live after this course, and why.
> 2. Your expected monthly total: the place it runs plus your model spend from `hermes insights`.
> 3. What will happen to your scheduled jobs if that place goes offline, and how you will notice.
