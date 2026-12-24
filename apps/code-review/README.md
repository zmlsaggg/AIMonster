# 🧐 AI code review

Reviews a git diff and reports only real problems (bugs, security, data loss) with a fix for each.

**Type:** CLI, also for CI · **Cost:** $0, free models only · **Tested:** November 29, 2026

## Run it

```bash
pip install -r requirements.txt
export AIMONSTER_BASE_URL=http://localhost:4000/v1   # AI Monster, or a free provider
export AIMONSTER_API_KEY=aim-...
python review.py main
```

## Settings

| Variable | AI Monster (recommended) | Or one free provider directly (Groq example) |
|:---|:---|:---|
| `AIMONSTER_BASE_URL` | `http://localhost:4000/v1` | `https://api.groq.com/openai/v1` |
| `AIMONSTER_API_KEY` | your router key (`aim-…`) | your Groq key ([console.groq.com/keys](https://console.groq.com/keys), no card) |
| `AIMONSTER_MODEL` | `auto:coding` | `openai/gpt-oss-120b` |

The [AI Monster](../../router/README.md) (`npx github:zmlsaggg/AIMonster`) rotates between all your free keys: when one provider hits its daily limit, the next one answers. Straight on one provider, you will see `429 rate limit` sooner. Any OpenAI-compatible provider from the [directory](../../README.md) works.

## Good to know

- `git diff | python review.py -` reviews any diff
- `--fail-on high` exits 1 on a high-severity finding, to block a merge in CI
- `--json` for machine-readable output (bots, PR comments)

MIT licence, like the rest of this repository. Improvements welcome: open a pull request.
