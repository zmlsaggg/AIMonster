// Only integrations with a working sign-in and real AI Monster Router tools are listed here.
(() => {
  "use strict";
  const TYPES = { connector: "Connected service" };
  const P = (id, name, by, desc, url, tags, builtin, note) => ({
    id, name, by, desc, type: "connector", url, tags, builtin, note
  });
  const plugins = [
    P("google-drive", "Google Drive", "Google", "Search files, read documents and spreadsheets, and create new files in your Drive.", "https://drive.google.com/", ["Files", "Docs", "Data"], "gdrive", "Uses the built-in Google Drive connection. Google Docs and Sheets can be read through Drive export; direct Gmail and Calendar actions are not currently supported."),
    P("google-sheets", "Google Sheets", "Google", "Read spreadsheets from your Google Drive. Sheets are exported as CSV for the assistant.", "https://sheets.google.com/", ["Google", "Data"], "gdrive", "Uses the same Google Drive account and permissions. Spreadsheet contents are read-only."),
    P("github", "GitHub", "GitHub", "Read repositories, inspect issues, commit reviewed changes and open pull requests.", "https://github.com/", ["Code", "Development"], "github", "Uses GitHub sign-in in AI Monster Connections. Changes require approval before being committed."),
    P("vercel", "Vercel", "Vercel", "Inspect projects and deployments, and deploy websites with your connected Vercel account.", "https://vercel.com/", ["Web", "Deploy"], "vercel", "Uses the Vercel CLI device sign-in. Deployments and other write actions require approval."),
    P("yandex-disk", "Yandex Disk", "Yandex", "Browse cloud folders, read files, create folders and upload edited files.", "https://disk.yandex.com/", ["Files", "Cloud"], "yandex", "Uses Yandex OAuth in AI Monster Connections. File writes require approval.")
  ];
  window.MonsterPluginCatalog = { version: 2, types: TYPES, plugins };
})();
