# 📰 Daily news digest

Reads your RSS feeds and writes a short digest grouped by theme, most important first.

**Type:** CLI / cron · **Cost:** $0, free models only · **Tested:** November 29, 2026

## Run it

```bash
pip install -r requirements.txt
export AIMONSTER_BASE_URL=http://localhost:4000/v1   # AI Monster, or a free provider
export AIMONSTER_API_KEY=aim-...
python digest.py --topic "AI and open source"
```

## Settings

| Variable | AI Monster (recommended) | Or one free provider directly (Groq example) |
|:---|:---|:---|
| `AIMONSTER_BASE_URL` | `http://localhost:4000/v1` | `https://api.groq.com/openai/v1` |
| `AIMONSTER_API_KEY` | your router key (`aim-…`) | your Groq key ([console.groq.com/keys](https://console.groq.com/keys), no card) |
| `AIMONSTER_MODEL` | `auto` | `openai/gpt-oss-120b` |

The [AI Monster](../../router/README.md) (`npx github:zmlsaggg/AIMonster`) rotates between all your free keys: when one provider hits its daily limit, the next one answers. Straight on one provider, you will see `429 rate limit` sooner. Any OpenAI-compatible provider from the [directory](../../README.md) works.

## Good to know

- Edit `feeds.txt` (one feed per line)
- Cron example: `0 7 * * * cd /path/news-digest && python digest.py --out "digests/$(date +\%F).md"`
- `--lang`, `--hours 48`

MIT licence, like the rest of this repository. Improvements welcome: open a pull request.
