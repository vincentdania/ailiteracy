---
title: Talk to your agent on Telegram
summary: Create a private Telegram bot, connect it to Hermes, lock it so only you can use it, and keep the gateway running.
minutes: 30
---

So far you have chatted with your agent on your computer. Now you will connect it to Telegram, so you can message it from your phone and receive scheduled results there in Week 4.

> **New word:** The **gateway** is the part of Hermes that connects your agent to messaging apps and runs scheduled jobs. When the gateway is running, your agent can receive Telegram messages.

> **Important:** Your agent answers Telegram messages only while Hermes is running. If it runs on your laptop, the laptop must be on and online. Hermes Cloud keeps it available all the time.

## Option 1: the quick setup in Desktop

1. In Hermes Desktop, open **Messaging → Telegram**.
2. Click **Create with QR**.
3. Scan the code with your phone's camera, or open the link, and follow the steps in Telegram.
4. Hermes creates the bot, detects your Telegram user ID, saves the settings and restarts the gateway for you.

Skip to **Test it** below.

## Option 2: manual setup

### Step 1: create a bot with BotFather

1. In Telegram, search for **@BotFather** (check for the blue verified tick) and open the chat.
2. Send `/newbot`.
3. Enter a display name, for example `Tolu's Assistant`.
4. Enter a username that ends in `bot`, for example `tolu_assistant_bot`.
5. BotFather replies with a **token**: a long code with a colon in the middle. Copy it.

> **Stay safe:** The bot token controls your bot. Do not share it or put it in screenshots. If it leaks, send `/revoke` to BotFather to get a new one.

### Step 2: find your Telegram user ID

Your user ID is a number, not your @username. Message **@userinfobot** in Telegram and it replies with your ID. Copy it.

### Step 3: connect Hermes

Run the gateway setup wizard:

```bash
hermes gateway setup
```

Choose **Telegram**, paste the bot token, and enter your user ID when it asks for allowed users.

### Step 4: start the gateway

The recommended way to keep it running is a background service that starts when you log in. If the setup wizard offered this and you said yes, skip ahead. Otherwise, install it now:

```bash
hermes gateway install
```

If you would rather not install a service, run the gateway in a terminal window and leave that window open:

```bash
hermes gateway run
```

Check it is running:

```bash
hermes gateway status
```

## Test it

Open your bot in Telegram (search for its username) and send:

```text
Hello! What can you help me with today?
```

> **You should now see:** A reply from your agent, in the tone you set in SOUL.md. It knows the same things about you as it does on your computer, because it is the same agent.

Try a slash command too: send `/new` to start a fresh conversation in Telegram.

> **If it didn't work:** If the bot does not reply, run `hermes gateway status`. If the gateway is stopped, start it with `hermes gateway start` (or `hermes gateway install` if you never installed the service). If you see "unauthorized", your user ID is missing from the allowed list: run `hermes gateway setup` again and check the number. If the token was rejected, copy it again from BotFather without extra spaces.

## Lock it down

Your bot's username can be found by anyone on Telegram. Hermes only answers people on its allowed list, and that is what keeps strangers from using your agent and your credit.

- Keep the allowed list to **your own user ID** while learning.
- Never set the "allow all users" option.
- Use the bot in a private chat with yourself. Hermes refuses to turn off approvals (`/yolo`) in shared chats, and you should keep group use for later.

## Set your home channel

Scheduled jobs in Week 4 can send results to your Telegram "home channel". In your private chat with the bot, send:

```text
/sethome
```

## Keeping the gateway running

- `hermes gateway stop` and `hermes gateway restart` stop and restart it.
- The installed service starts again when you log in. If you used `hermes gateway run`, start it again after a restart.
- For an always-on agent, see Hermes Cloud and the deployment guide in your Starter Kit.

> **Exercise:** Send your agent three messages from your phone: one question, one request for a draft, and `/new`. Take a screenshot of the conversation (hide the bot token if it appears anywhere) for this week's assignment.
