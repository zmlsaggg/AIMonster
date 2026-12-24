# Prompt catalog data sources

Last import: 2026-12-24. Both source collections are bundled as local files; the browser does not call either project at runtime.

## prompts.chat

- Repository: https://github.com/f/prompts.chat
- Upstream data file: https://github.com/f/prompts.chat/blob/main/prompts.csv
- Prompt-text license: CC0 1.0 Universal
- Attribution: Fatih Kadir Akın and contributors
- Usable entries bundled: 3,253.

The upstream CSV is split into six parts named `prompts-chat-2026-12-24-01.csv` through `-06.csv` to keep individual static files manageable. The prompt text and contributor fields are retained. The app adds display categories based on the prompt title, text and type. Six blank or very short source rows are omitted.

## PromptTensor Prompt Bank v1.0.1

- Repository: https://github.com/PromptTensor/prompttensor-promptbank
- Upstream data file: https://github.com/PromptTensor/prompttensor-promptbank/blob/main/data/prompts_public.jsonl
- Version DOI: https://doi.org/10.5281/zenodo.18665254
- License: Creative Commons Attribution 4.0 International (CC BY 4.0)
- Attribution: PromptTensor
- Entries bundled: 6,913 English prompts (6,906 CC BY 4.0 and 7 CC0 1.0).

Only rows with an explicit CC BY 4.0 or CC0 1.0 license value are imported. 127 records whose row-level value is blank, unknown, internal, or ambiguous are omitted. The original, unmodified prompt text and metadata for eligible rows are preserved. The filtered JSONL is split into three files named `prompttensor-v1.0.1-01.jsonl` through `-03.jsonl`. Prompt text, prompt IDs, domains, intent labels, difficulty, constraints and license metadata are retained. For the Library UI, display titles and categories are derived from the dataset taxonomy; the original prompt text is not rewritten.

## Combined catalog

- Total usable prompts: 10,166.
- The catalog is searchable locally and is available without a third-party API after the static data has been loaded.
- Every prompt card displays the collection, attribution/author and license, with a link to the upstream data file.
- The datasets retain their own licenses. The overall AI Monster application license does not replace or override these dataset licenses.

## Refreshing the datasets

When updating the catalog, import the source files from the upstream repositories, verify their current license files and dataset versions, update the source counts and file list in `prompts.json`, and keep the original prompt text intact. Do not mix the two source licenses into one blanket license.
