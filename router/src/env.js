// Settings are read from AIMONSTER_*; the older FREE_LLM_* names keep working. Imported before anything reads them.
for (const [name, value] of Object.entries(process.env)) {
  if (name.startsWith('AIMONSTER_')) process.env['FREE_LLM_' + name.slice('AIMONSTER_'.length)] = value;
}
