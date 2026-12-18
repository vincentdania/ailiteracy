---
title: Connect a model and have your first conversation
summary: Connect Hermes to the free starter model, Nous Portal or your own API key, then hold a first conversation and learn the everyday chat commands.
minutes: 25
---

Hermes is installed, but it cannot think until it is connected to a model. In this lesson you will connect one, test it and learn the handful of commands you will use every day.

## In Hermes Desktop

1. If the setup guide is still open, continue to the model step. If you closed it, open **Settings → Model → Main model**.
2. Pick one of the options:
   - **Free model**, where offered, to start immediately.
   - **Nous Portal**: click to sign in. Your browser opens, you sign in or create an account, and Hermes connects automatically.
   - **Your own provider**: open **Settings → Providers**, choose your provider under **API keys**, paste your key and save. Then return to **Settings → Model**, choose the provider and model and click **Apply**.
3. Click **Finish** (in the setup guide) to open a new chat.

You can switch model for a single conversation with the model picker in the message box, just left of the microphone. The pill beside it sets how much "thinking" the model does: more thinking is slower and costs more, but helps with harder tasks.

## On the command line

Run the setup wizard:

```bash
hermes setup
```

It asks how you want to power Hermes. The options you will see are similar to these:

```text
Free, start now — no account, no API key
Sign in to Nous Portal — 300+ models + web, image, browser tools
Use my own API key or a subscription (ChatGPT, OpenCode Go, …)
```

- For **Nous Portal**, you can also run `hermes setup --portal`. It opens your browser to sign in, lets you pick a model and switches on Nous's web, image and browser tools.
- For **your own key**, choose the third option and pick your provider. You can also save a key directly, for example for OpenRouter:

```bash
hermes config set OPENROUTER_API_KEY paste-your-key-here
```

To change provider or model later, run:

```bash
hermes model
```

> **Tip:** Lesson 6 walks through creating a spending-limited OpenRouter key, and lesson 7 covers using a ChatGPT or Claude subscription you already pay for. Both are optional.

> **Note:** Keys you save this way are stored in your Hermes folder in a file called `.env`, not in your chats. That is exactly where they belong.

## Your first conversation

Start a chat by opening a new chat in Desktop, or typing `hermes` in the terminal. Then send:

```text
Hello! In three short bullet points, tell me what you can help me with on this computer.
```

> **You should now see:** A reply within a few seconds. In the terminal, Hermes may show small status lines while it works ("thinking", tool names). That is normal.

Now test that tools work. Send:

```text
What is today's date, and what operating system am I using? Use your tools to check rather than guessing.
```

Hermes should run a quick check on your computer and answer correctly. Depending on your settings it may ask for approval before running a command. Read what it wants to run, then approve it once.

> **If it didn't work:** An error mentioning "authentication", "401" or "invalid API key" means the key is wrong or has no credit. Create a new key, save it again and check your balance with the provider. "Rate limit" or "429" means you are sending requests too fast for your plan: wait a minute and try again. A message saying the model's context window is too small means you picked a model Hermes cannot use for agent work: choose a larger model with `hermes model`.

## Everyday commands

Inside any chat (Desktop, terminal, and later Telegram) you can type slash commands:

| Command | What it does |
|---|---|
| `/new` | Start a fresh conversation. Do this whenever you change topic: it keeps answers focused and costs lower. |
| `/model` | Switch to another model you have already set up. |
| `/personality` | List or switch the agent's tone presets (Week 2). |
| `/yolo` | Turn approval prompts off for this session. **Leave it off** during this course. |
| `/help` | Show all commands. |

To quit the terminal chat, type `/exit` or press **Ctrl + C** twice.

Two terminal commands worth knowing:

```bash
hermes sessions list   # your past conversations
hermes insights        # usage and estimated cost
```

> **Try it:** Ask Hermes to "write a 100-word introduction of me for a LinkedIn profile" and give it two facts about yourself. Then start a `/new` conversation and ask, "What do you know about me?" Notice it may not remember yet: you will set up memory in Week 2.

> **Exercise:** Take a screenshot of your first successful conversation. Make sure no API key or personal information is visible. You will need it for this week's assignment.
