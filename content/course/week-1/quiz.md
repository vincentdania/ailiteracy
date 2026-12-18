---
slug: week-1-quiz
title: "Week 1 quiz: Deploy your agent"
passPercent: 70
maxAttempts: 3
questions:
  - prompt: What is the main difference between a chat assistant and a personal AI agent?
    options:
      - text: An agent always uses a more expensive AI model.
      - text: An agent can remember you, use tools you allow and run tasks you set up, not only reply to messages.
        correct: true
      - text: An agent never needs an internet connection.
      - text: An agent can only be used by programmers.
    explanation: Agents combine a model with memory, tools, skills and schedules. The model alone is not what makes something an agent.
  - prompt: Which part of Hermes Agent is the "brain" that reads and writes, and must be connected from a provider?
    options:
      - text: The gateway
      - text: The skills folder
      - text: The AI model
        correct: true
      - text: SOUL.md
    explanation: Hermes does not ship a model. You connect one through the free starter option, Nous Portal or your own provider's API key.
  - prompt: You have an Intel MacBook. Which installation path should you use?
    options:
      - text: Hermes Desktop from the DMG
      - text: The command-line installer
        correct: true
      - text: Hermes cannot run on an Intel Mac
      - text: The Microsoft Store
    explanation: The Desktop app for macOS needs Apple Silicon. The command-line installer works on Intel Macs.
  - prompt: Where should your provider API key be stored?
    options:
      - text: In a message to the agent, so it can remember it
      - text: In the Telegram group, so classmates can help
      - text: In Hermes's settings (the .env file or Settings → Providers)
        correct: true
      - text: In your SOUL.md file
    explanation: Keys belong in Hermes's settings, never in chats, screenshots or shared files. Anyone with the key can spend your credit.
  - prompt: Which command checks your installation and suggests fixes?
    options:
      - text: hermes doctor
        correct: true
      - text: hermes repair
      - text: hermes test
      - text: hermes clean
    explanation: hermes doctor runs a full health check. hermes status and hermes config check are also useful.
  - prompt: Hermes refuses a model because its context window is too small. What is the fix?
    options:
      - text: Restart your computer
      - text: Turn on YOLO mode
      - text: Choose a model with a larger context window using hermes model
        correct: true
      - text: Delete the ~/.hermes folder
    explanation: Hermes needs at least 64,000 tokens of context for reliable tool use, so pick a larger model.
  - prompt: Why is it a good habit to type /new when you change topic?
    options:
      - text: It deletes your memory files
      - text: It keeps answers focused and lowers cost, because long conversations send more text each time
        correct: true
      - text: It updates Hermes to the latest version
      - text: It is the only way to save a conversation
    explanation: Every message in a long conversation re-sends earlier text to the model. Fresh conversations are faster and cheaper.
  - prompt: A stranger in a chat group sends you a command to "fix" your install. What should you do?
    options:
      - text: Run it straight away
      - text: Run it with /yolo so it works first time
      - text: Do not run it. Use hermes doctor and the official instructions, and ask in the course community or live class
        correct: true
      - text: Paste your API key into the group so they can test it
    explanation: Commands from unknown sources can steal keys or damage your computer. Only run commands from the official docs and this course.
  - prompt: You created an OpenRouter key for Hermes. What is the best way to limit damage if it ever leaks?
    options:
      - text: Paste it into your SOUL.md so the agent can protect it.
      - text: Give the key a small credit limit, keep only a small prepaid balance, and delete the key if it leaks.
        correct: true
      - text: Turn on automatic top-up so the agent never runs out.
      - text: Share it only in the course Telegram group.
    explanation: A per-key credit limit and a small prepaid balance cap what a leaked or misused key can spend. Delete a leaked key and create a new one.
  - prompt: You pay for Claude Pro and want Claude models in Hermes. Which route follows Anthropic's rules?
    options:
      - text: Copy your Claude login into Hermes so the Pro allowance pays for the agent.
      - text: Install a plugin that makes Hermes pretend to be Claude Code.
      - text: Create an Anthropic API key in the Claude Console with a small prepaid balance, or use Claude models through OpenRouter.
        correct: true
      - text: There is no way to use Claude models in Hermes.
    explanation: Anthropic does not allow other apps to use Free, Pro, Max or Ultra plan sign-ins. An API key, billed per use, is the supported route.
---
Eight questions on what an agent is, choosing a setup, installing Hermes and fixing common problems. You need 70% to pass and have three attempts.
