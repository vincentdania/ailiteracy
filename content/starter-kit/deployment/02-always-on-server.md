# 2. Run your agent on an always-on server

Your agent can only answer Telegram messages and run scheduled jobs while Hermes is running. A laptop sleeps, travels and loses power. Once you rely on your agent every day, run it somewhere that stays on.

You have two options:

- **Hermes Cloud** (managed by Nous Research): nothing to maintain. See `03-hermes-cloud.md`.
- **Your own small server** (a VPS): more control, a few more steps. This guide covers it.

> This guide is for students comfortable with the command line. Take it slowly, and do it after you have finished Week 2.

## What you need

- A small Linux virtual private server (VPS) running **Ubuntu 24.04** (or 22.04). Hermes's command-line install works on any mainstream provider. Choose a plan with 2 to 4 GB of memory (Hermes's minimum is 1 GB). In December 2026 that cost about €6 a month at Hetzner (CX23, 4 GB) or $12 to $24 a month at DigitalOcean (2 to 4 GB); check current prices before you buy.
- A way to connect with SSH from your computer (Terminal on macOS/Linux; PowerShell or Windows Terminal on Windows).

Hermes on the server uses your model provider over the internet, so the server does not need a powerful processor.

## 1. Create a user for Hermes

Do not run Hermes as `root`. After logging in to your new server as root:

```bash
adduser agent
usermod -aG sudo agent
```

Log out, then log in again as `agent`.

## 2. Update the server and install basics

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl tar
```

## 3. Install Hermes

```bash
curl -fsSL https://hermesagent.com/install.sh | bash
source ~/.bashrc
hermes --version
```

## 4. Connect a model

```bash
hermes setup
```

Choose your provider and model as you did on your computer. For Nous Portal sign-in on a server without a browser, follow the on-screen instructions (Hermes's docs cover sign-in over SSH).

## 5. Move your personalisation across (optional)

On your computer:

```bash
hermes backup
```

Copy the zip to the server (for example with `scp`), then on the server:

```bash
hermes import <path-to-backup.zip>
```

This brings your SOUL.md, memory, skills, schedules and settings, including your keys, so delete the zip from both machines afterwards.

## 6. Connect Telegram

Create a **new** bot with @BotFather for the server agent (or move your existing bot: the same bot token cannot be served by two running gateways at once). Then:

```bash
hermes gateway setup
```

Allow only your own Telegram user ID.

## 7. Run the gateway as a service that starts at boot

```bash
sudo "$(command -v hermes)" gateway install --system --run-as-user "$USER"
hermes gateway status
hermes cron status
```

Message your bot to test it, and send `/sethome` so scheduled jobs reach you.

## 8. Secure the server

- Keep approvals on: `hermes config set approvals.mode smart` (or `manual`).
- Consider running the agent's commands in a container: Hermes supports a Docker terminal backend for gateway deployments (see the security docs at hermesagent.com/docs).
- Turn on automatic security updates: `sudo apt install -y unattended-upgrades`.
- Use SSH keys rather than passwords to log in, and keep your provider's firewall closed except for SSH.
- Keep `~/.hermes/.env` private: `chmod 600 ~/.hermes/.env`.

## 9. Maintain it

```bash
hermes update             # every week or two
hermes config check
hermes status
hermes backup             # monthly; copy the zip somewhere private
```
