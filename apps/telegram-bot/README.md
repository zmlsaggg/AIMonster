# 💬 Telegram chatbot

Your own Telegram bot with per-chat memory, running on free models.

**Type:** Bot (long polling, no server or domain needed) · **Cost:** $0, free models only · **Tested:** November 29, 2026

## Run it

```bash
pip install -r requirements.txt
export AIMONSTER_BASE_URL=http://localhost:4000/v1   # AI Monster, or a free provider
export AIMONSTER_API_KEY=aim-...
TELEGRAM_BOT_TOKEN=123:abc python bot.py
```

## Settings

| Variable | AI Monster (recommended) | Or one free provider directly (Groq example) |
|:---|:---|:---|
| `AIMONSTER_BASE_URL` | `http://localhost:4000/v1` | `https://api.groq.com/openai/v1` |
| `AIMONSTER_API_KEY` | your router key (`aim-…`) | your Groq key ([console.groq.com/keys](https://console.groq.com/keys), no card) |
| `AIMONSTER_MODEL` | `auto` | `openai/gpt-oss-120b` |

The [AI Monster](../../router/README.md) (`npx github:zmlsaggg/AIMonster`) rotates between all your free keys: when one provider hits its daily limit, the next one answers. Straight on one provider, you will see `429 rate limit` sooner. Any OpenAI-compatible provider from the [directory](../../README.md) works.

## Good to know

- Get a token from [@BotFather](https://t.me/BotFather) (`/newbot`)
- `BOT_ALLOWED_USERS=12345,67890` limits who can use it (protects your free quota)
- `BOT_SYSTEM_PROMPT` sets its personality; `/reset` clears the memory

MIT licence, like the rest of this repository. Improvements welcome: open a pull request.
