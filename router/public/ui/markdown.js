// Small, dependency-free Markdown renderer for model answers.
// parse() returns plain data ([tag, props, ...children]); render() builds DOM nodes with
// textContent only, so model output can never inject HTML.
(() => {
  "use strict";
  const LINK = /^https?:\/\//i;
  const INLINE = /(`+)([\s\S]*?[^`])\1(?!`)|\*\*(?=\S)([\s\S]*?\S)\*\*|~~(?=\S)([\s\S]*?\S)~~|\[([^\]\n]+)\]\(([^\s)]+)\)|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])|(?<![\w*])\*(?=[^\s*])([^*\n]*[^\s*])\*(?![\w*])|(?<!\w)_(?=[^\s_])([^_\n]*[^\s_])_(?!\w)/;

  function inline(text) {
    const out = [];
    while (text) {
      const m = INLINE.exec(text);
      if (!m) { out.push(text); break; }
      if (m.index) out.push(text.slice(0, m.index));
      if (m[2] !== undefined) out.push(["code", {}, m[2].trim() || m[2]]);
      else if (m[3] !== undefined) out.push(["strong", {}, ...inline(m[3])]);
      else if (m[4] !== undefined) out.push(["del", {}, ...inline(m[4])]);
      else if (m[5] !== undefined) out.push(LINK.test(m[6]) ? ["a", { href: m[6] }, ...inline(m[5])] : m[0]);
      else if (m[7] !== undefined) out.push(["a", { href: m[7] }, m[7]]);
      else out.push(["em", {}, ...inline(m[8] ?? m[9])]);
      text = text.slice(m.index + m[0].length);
    }
    return out;
  }

  const FENCE = /^ {0,3}(`{3,}|~{3,})\s*([^\s`]*)/;
  const HEADING = /^ {0,3}(#{1,6})\s+(.+?)\s*#*$/;
  const ITEM = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/;
  const RULE = /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/;
  const TABLE = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)+\|?\s*$/;
  const cells = (row) => row.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));

  function parse(source) {
    return blocks(String(source ?? "").replace(/\r\n?/g, "\n").split("\n"));
  }
  function blocks(lines) {
    const out = [];
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      let m;
      if (!line.trim()) { i++; continue; }
      if ((m = FENCE.exec(line))) {
        const body = [], close = new RegExp("^ {0,3}" + m[1][0] + "{" + m[1].length + ",}\\s*$");
        for (i++; i < lines.length && !close.test(lines[i]); i++) body.push(lines[i]);
        i++;
        out.push(["pre", { lang: m[2] }, body.join("\n")]);
      } else if ((m = HEADING.exec(line))) {
        out.push(["h" + m[1].length, {}, ...inline(m[2])]); i++;
      } else if (RULE.test(line)) {
        out.push(["hr", {}]); i++;
      } else if (/^\s*>/.test(line)) {
        const body = [];
        for (; i < lines.length && /^\s*>/.test(lines[i]); i++) body.push(lines[i].replace(/^\s*> ?/, ""));
        out.push(["blockquote", {}, ...blocks(body)]);
      } else if (line.includes("|") && TABLE.test(lines[i + 1] || "")) {
        const head = cells(line), rows = [];
        for (i += 2; i < lines.length && lines[i].includes("|"); i++) rows.push(cells(lines[i]));
        out.push(["table", {},
          ["thead", {}, ["tr", {}, ...head.map((c) => ["th", {}, ...inline(c)])]],
          ["tbody", {}, ...rows.map((r) => ["tr", {}, ...head.map((_, n) => ["td", {}, ...inline(r[n] || "")])])]]);
      } else if ((m = ITEM.exec(line))) {
        const indent = m[1].length, ordered = /\d/.test(m[2]), items = [];
        const list = [ordered ? "ol" : "ul", ordered ? { start: parseInt(m[2], 10) } : {}];
        while (i < lines.length) {
          const next = ITEM.exec(lines[i]);
          if (next && next[1].length <= indent + 1 && next[1].length >= indent) {
            if (/\d/.test(next[2]) !== ordered || RULE.test(lines[i])) break;
            items.push([next[3]]); i++;
          } else if (!lines[i].trim()) {
            // A blank line only continues the list when an item or indented text follows it.
            const after = lines[i + 1] || "";
            const sibling = ITEM.exec(after);
            if (!/^\s{2,}\S/.test(after) && !(sibling && sibling[1].length === indent && /\d/.test(sibling[2]) === ordered)) break;
            items[items.length - 1].push(""); i++;
          } else if (/^\s/.test(lines[i]) && lines[i].search(/\S/) > indent) {
            const strip = Math.min(lines[i].search(/\S/), indent + m[2].length + 1);
            items[items.length - 1].push(lines[i].slice(strip)); i++;
          } else break;
        }
        for (const body of items) {
          const inner = blocks(body);
          list.push(["li", {}, ...(inner[0]?.[0] === "p" ? [...inner[0].slice(2), ...inner.slice(1)] : inner)]);
        }
        out.push(list);
      } else {
        const body = [line]; i++;
        while (i < lines.length && lines[i].trim() && !FENCE.test(lines[i]) && !HEADING.test(lines[i]) && !ITEM.test(lines[i]) && !RULE.test(lines[i]) && !/^\s*>/.test(lines[i]) && !(lines[i].includes("|") && TABLE.test(lines[i + 1] || ""))) body.push(lines[i++]);
        const p = ["p", {}];
        body.forEach((l, n) => { if (n) p.push(["br", {}]); p.push(...inline(l.trim())); });
        out.push(p);
      }
    }
    return out;
  }

  function build(doc, node) {
    if (typeof node === "string") return doc.createTextNode(node);
    const [tag, props, ...children] = node;
    if (tag === "pre") {
      const box = doc.createElement("div"); box.className = "codeblock";
      const bar = doc.createElement("div"); bar.className = "codebar";
      const lang = doc.createElement("span"); lang.textContent = props.lang || "";
      const copy = doc.createElement("button"); copy.type = "button"; copy.className = "copy-code"; copy.textContent = "Copy";
      const pre = doc.createElement("pre"), code = doc.createElement("code");
      code.textContent = children[0]; pre.append(code); bar.append(lang, copy); box.append(bar, pre);
      return box;
    }
    const element = doc.createElement(tag);
    if (tag === "a") { element.href = props.href; element.target = "_blank"; element.rel = "noopener noreferrer"; }
    if (tag === "ol" && props.start > 1) element.start = props.start;
    element.append(...children.map((child) => build(doc, child)));
    if (tag !== "table") return element;
    const wrap = doc.createElement("div"); wrap.className = "tw"; wrap.append(element);
    return wrap;
  }
  function render(target, source) {
    target.replaceChildren(...parse(source).map((node) => build(target.ownerDocument, node)));
  }
  (typeof window === "undefined" ? globalThis : window).MonsterMarkdown = { parse, render };
})();
