# 1. Install checklist

Use this with Week 1 of the course. Tick each line.

## Before you start
- [ ] Computer plugged in, stable internet
- [ ] Decided where Hermes runs: Desktop (Mac with Apple Silicon on macOS 13+, or Windows 11 22H2+), command line, or Hermes Cloud
- [ ] Decided the model route: free start, Nous Portal, or your own API key
- [ ] Set a spending limit or prepaid credit with your provider

## Install
- [ ] **Desktop (Mac):** downloaded the DMG from hermesagent.com/desktop, dragged Hermes Agent to Applications, opened it
- [ ] **Desktop (Windows):** installed Hermes Agent from the Microsoft Store (or the `.appinstaller` from hermesagent.com/desktop)
- [ ] **Command line (macOS/Linux):** `curl -fsSL https://hermesagent.com/install.sh | bash`, then opened a new terminal
- [ ] **Command line (Windows PowerShell):** `iex (irm https://hermesagent.com/install.ps1)`, then opened a new PowerShell window

## Connect a model
- [ ] Desktop: **Settings → Model → Main model**, chose provider and model, clicked **Apply**
- [ ] Command line: `hermes setup` (or `hermes setup --portal` for Nous Portal, or `hermes model`)
- [ ] API keys entered only in settings, never in chat

## Verify
- [ ] `hermes --version` (write the version down)
- [ ] `hermes doctor` shows no unexpected problems
- [ ] `hermes config check` is clean
- [ ] First chat answered: "What is today's date, and what operating system am I using? Use your tools to check."

## Safe defaults
- [ ] `hermes config set approvals.mode manual` while learning
- [ ] YOLO off
- [ ] `hermes backup` once everything works, stored somewhere private
