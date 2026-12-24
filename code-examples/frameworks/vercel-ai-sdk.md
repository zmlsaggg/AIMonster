# Vercel AI SDK with free LLM APIs

> Last checked: November 29, 2026. Free tiers change often: the live list is on [free-llm.com](https://free-llm.com).

Run Vercel AI SDK on free models only: no credit card, no paid OpenAI key.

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
npm install ai @ai-sdk/openai-compatible
```

## Code

```javascript
import { generateText } from "ai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

const freellm = createOpenAICompatible({
  name: "aimonster",
  baseURL: process.env.AIMONSTER_BASE_URL ?? "http://localhost:4000/v1",
  apiKey: process.env.AIMONSTER_API_KEY,
});

const { text } = await generateText({
  model: freellm(process.env.AIMONSTER_MODEL ?? "auto"),
  prompt: "Suggest a name for a weather app.",
});
console.log(text);
```

## Notes

`streamText`, tools and `useChat` in Next.js work the same way. On Vercel, the router must be reachable from the internet (run it on a small VPS), or point the base URL at one provider directly.

## Which free model?

With the router, `auto` picks the best free model available right now; use `auto:coding` for agents that call tools, `auto:fast` for quick steps, `auto:long` for long documents. Without the router, see [the best free picks](../../README.md#-start-here-the-best-free-picks-right-now).
