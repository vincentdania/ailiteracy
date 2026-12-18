---
title: Install Hermes Agent
summary: Step-by-step installation with Hermes Desktop on Mac or Windows, or with the command-line installer, then a health check with hermes doctor.
minutes: 30
---

Follow the section for the option you chose in the last lesson. Each path ends in the same place: Hermes is installed and ready to connect to a model.

Before you start:

- Plug your laptop in and use a stable connection. The first install downloads a few hundred megabytes.
- Close other heavy apps.
- Keep `my-agent-notes` open to record anything unusual.

## Path A: Hermes Desktop on a Mac (Apple Silicon)

1. Open **hermesagent.com/desktop** in your browser and download the macOS version (a `.dmg` file).
2. Open the downloaded file. A window shows the Hermes Agent icon and your Applications folder.
3. Drag **Hermes Agent.app** onto **Applications**.
4. Open **Applications** and double-click **Hermes Agent**. If macOS asks whether you are sure you want to open an app downloaded from the internet, click **Open**.
5. The setup guide starts. Choose your appearance and whether to share optional usage metrics, then continue to the model step. Stop there: the next lesson covers connecting a model.

> **If it didn't work:** If macOS says the app "can't be opened", open **System Settings → Privacy & Security**, scroll down to the message about Hermes Agent and click **Open Anyway**. Only do this for the file you downloaded from hermesagent.com.

## Path B: Hermes Desktop on Windows 11

1. Open the **Microsoft Store**, search for **Hermes Agent** and click **Install**. If you prefer, download the `.appinstaller` file from **hermesagent.com/desktop** and open it with Windows App Installer.
2. Open **Hermes Agent** from the Start menu.
3. The setup guide starts. Choose your appearance and metrics preference, then continue to the model step and stop there.

> **If it didn't work:** If Windows says the app needs a newer version of Windows, use Path C instead. If the Store install stalls, restart the Microsoft Store app and try again, or use the `.appinstaller` file.

## Path C: the command-line install (macOS, Linux or Windows)

The command-line installer works on more computers, including Intel Macs and older Windows (through WSL2). It installs everything Hermes needs, including its own copy of Python, into your user folder. It does not need administrator rights.

### On macOS or Linux

1. Open **Terminal** (on a Mac: press **Command + Space**, type `Terminal`, press Enter).
2. Copy this command, paste it into Terminal and press Enter:

```bash
curl -fsSL https://hermesagent.com/install.sh | bash
```

3. Wait for it to finish. It may ask a few questions; the defaults are fine. When it offers to run setup, you can stop at the model step and continue in the next lesson.
4. Reload your terminal so it can find the `hermes` command. Close Terminal and open it again, or run:

```bash
source ~/.zshrc
```

On Linux, or if your Mac uses bash, run `source ~/.bashrc` instead.

### On Windows (PowerShell)

1. Click Start, type `PowerShell` and open **Windows PowerShell**.
2. Paste this command and press Enter:

```powershell
iex (irm https://hermesagent.com/install.ps1)
```

3. When it finishes, close PowerShell and open it again.

> **Stay safe:** Commands that download and run a script, like the ones above, are powerful. Only run them from the official address (`hermesagent.com`), and never paste a "fix" command that a stranger sends you in a group chat.

### Where Hermes keeps its files

On macOS and Linux, your agent's data lives in a hidden folder in your home directory, `~/.hermes/`. On Windows it is `%LOCALAPPDATA%\hermes\`. You will open files in this folder in Week 2. Hermes Desktop uses the same folder, so the app and the command line always share the same agent.

## Check the installation

Whichever path you took, run the built-in health check. On Desktop you can open a terminal for this, or skip to the next lesson and come back if something goes wrong.

```bash
hermes doctor
```

> **You should now see:** A list of checks with ticks. Warnings about things you have not set up yet, such as a model provider or Telegram, are normal at this stage. `hermes doctor` tells you how to fix anything important.

Two more useful commands:

```bash
hermes --version     # shows the version you installed
hermes config check  # checks your settings file for problems
```

> **If it didn't work:** `hermes: command not found` means your terminal cannot find Hermes yet. Close and reopen the terminal. If it still fails, run `source ~/.zshrc` (Mac) or `source ~/.bashrc` (Linux). On Windows, open a new PowerShell window. If that does not help, run the installer again and read the last lines it prints: it shows where it put the `hermes` command.

> **Try it:** Run `hermes --version` and write the version number in `my-agent-notes`. Include it whenever you ask for help in the community or a live class. It saves a lot of back-and-forth.

## Keeping Hermes up to date

Hermes changes quickly. Update every week or two:

```bash
hermes update
```

Desktop users can also update from inside the app when it offers a new version. Your settings, memories and skills are kept.

Next: connect a model and have your first conversation.
