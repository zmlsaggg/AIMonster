# DSPy with free LLM APIs

> Last checked: November 29, 2026. Free tiers change often: the live list is on [free-llm.com](https://free-llm.com).

Run DSPy on free models only: no credit card, no paid OpenAI key.

## Settings used below

| Variable | AI Monster (recommended) | Or one free provider directly (Groq example) |
|:---|:---|:---|
| `AIMONSTER_BASE_URL` | `http://localhost:4000/v1` | `https://api.groq.com/openai/v1` |
| `AIMONSTER_API_KEY` | your router key (`aim-…`, shown by `aimonster` at start) | your Groq key ([console.groq.com/keys](https://console.groq.com/keys), no card) |
| `AIMONSTER_MODEL` | `auto` (or `auto:coding`, `auto:fast`, `auto:smart`…) | `openai/gpt-oss-120b` |

With the [AI Monster](../../router/README.md) (`npx github:zmlsaggg/AIMonster`), every free key you add is used in turn: when one provider hits its limit, the next one answers, so your app never stops. Pointing straight at one provider works too, but you will hit its rate limit sooner. Any provider from the [directory](../../README.md#provider-directory) with an OpenAI-compatible base URL can replace Groq.

```bash
export AIMONSTER_BASE_URL=http://localhost:4000/v1
export AIMONSTER_API_KEY=aim-...
export AIMONSTER_MODEL=auto
```

## Install

```bash
pip install dspy
```

## Code

```python
import os
import dspy

lm = dspy.LM(
    "openai/" + os.environ.get("AIMONSTER_MODEL", "auto"),
    api_base=os.environ.get("AIMONSTER_BASE_URL", "http://localhost:4000/v1"),
    api_key=os.environ["AIMONSTER_API_KEY"],
)
dspy.configure(lm=lm)

qa = dspy.Predict("question -> answer")
print(qa(question="What is the capital of Tunisia?").answer)
```

## Which free model?

With the router, `auto` picks the best free model available right now; use `auto:coding` for agents that call tools, `auto:fast` for quick steps, `auto:long` for long documents. Without the router, see [the best free picks](../../README.md#-start-here-the-best-free-picks-right-now).
