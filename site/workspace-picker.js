(() => {
  "use strict";
  const api = window.MonsterApi;
  if (!api) return;
  const MAX_FILES = 4000;
  const SKIP = /(^|\/)(?:\.git|node_modules|\.next|dist|build|coverage|vendor|\.venv|venv|__pycache__)(\/|$)/i;
  const SECRET = /(^|\/)(?:\.env(?:\..*)?|secrets?\.|credentials?\.|id_rsa|id_ed25519|.*\.(?:pem|key|p12|pfx))$/i;
  const el = (tag, cls, value) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (value !== undefined) n.textContent = value;
    return n;
  };
  const cleanPath = (value) => {
    const path = String(value || "").replace(/\\/g, "/");
    return path && !path.startsWith("/") && !path.split("/").some(part => !part || part === "." || part === "..") && !SKIP.test(path) && !SECRET.test(path);
  };
  const decodeResult = (value) => {
    if (typeof value !== "string") return value;
    try { return JSON.parse(value); } catch { return value; }
  };
  let modal, list, crumb, hint, useButton, cancelButton, branchInput, tabs, currentMode = "github";
  let resolver = null, selectedRepo = null, driveId = "root", drivePath = "", yandexPath = "/";
  let modeRequest = 0;
  const requestIsCurrent = (request, mode) => request === modeRequest && mode === currentMode && Boolean(modal?.open);
  let driveItems = [], yandexItems = [];
  let accountsCache = null;

  let accountsLoading = null;
  async function tools(refresh = false) {
    if (refresh) accountsCache = null;
    if (accountsCache) return accountsCache;
    accountsLoading ||= api.accountTools().finally(() => { accountsLoading = null; });
    accountsCache = await accountsLoading || [];
    return accountsCache;
  }
  async function run(name, args = {}) {
    const available = await tools();
    if (!available.some(tool => tool.function?.name === name)) {
      throw new Error("Connect " + ({github:"GitHub",gdrive:"Google Drive",yandex:"Yandex Disk"}[name.split("_")[0]] || "this account") + " in Connections first, then reopen the workspace chooser.");
    }
    const result = await api.runAccountTool(available, name, args, () => true);
    return decodeResult(result);
  }
  async function runText(name, args) {
    const available = await tools();
    if (!available.some(tool => tool.function?.name === name)) throw new Error("The connected account does not expose " + name + ".");
    const result = await api.runAccountTool(available, name, args, () => true);
    return typeof result === "string" ? result : String(result ?? "");
  }
  function ensureModal() {
    if (modal) return;
    modal = el("dialog", "workspace-picker");
    const shell = el("div", "workspace-picker-shell");
    const header = el("div", "workspace-picker-head");
    const titleWrap = el("div");
    titleWrap.append(el("h2", "", "Choose a workspace"), el("p", "", "Open a repository or a cloud folder. Files are read only when the agent needs them."));
    const close = el("button", "iconbtn", "×");
    close.type = "button"; close.setAttribute("aria-label", "Close workspace chooser");
    close.addEventListener("click", () => finish(null));
    header.append(titleWrap, close);
    tabs = el("div", "workspace-picker-tabs");
    for (const [mode, label] of [["github","GitHub"],["drive","Google Drive"],["yandex","Yandex Disk"]]) {
      const button = el("button", "", label); button.type = "button"; button.dataset.mode = mode;
      button.addEventListener("click", () => switchMode(mode));
      tabs.append(button);
    }
    crumb = el("div", "workspace-picker-crumb");
    list = el("div", "workspace-picker-list");
    const footer = el("div", "workspace-picker-foot");
    hint = el("span", "muted", "Choose a source to continue.");
    branchInput = el("input", "workspace-picker-branch"); branchInput.placeholder = "Branch name";
    branchInput.autocomplete = "off"; branchInput.spellcheck = false; branchInput.hidden = true;
    useButton = el("button", "btn p", "Use this workspace"); useButton.type = "button"; useButton.disabled = true;
    useButton.addEventListener("click", choose);
    cancelButton = el("button", "btn", "Cancel"); cancelButton.type = "button";
    cancelButton.addEventListener("click", () => finish(null));
    footer.append(hint, branchInput, cancelButton, useButton);
    shell.append(header, tabs, crumb, list, footer);
    modal.append(shell);
    modal.addEventListener("cancel", event => { event.preventDefault(); finish(null); });
    modal.addEventListener("click", event => { if (event.target === modal) finish(null); });
    document.body.append(modal);
  }
  function finish(value) {
    modeRequest++;
    if (!modal) return;
    if (modal.open) modal.close();
    const done = resolver; resolver = null;
    if (done) done(value);
  }
  function status(message, busy = false) {
    list.replaceChildren(el("div", busy ? "workspace-picker-busy" : "workspace-picker-empty", message));
    useButton.disabled = true;
    hint.textContent = message;
  }
  function updateTabs() {
    tabs.querySelectorAll("button").forEach(button => {
      const active = button.dataset.mode === currentMode;
      button.setAttribute("aria-pressed", String(active));
    });
    branchInput.hidden = currentMode !== "github" || !selectedRepo;
    useButton.disabled = currentMode === "github" ? !selectedRepo : false;
  }
  function itemButton(icon, name, description, onClick) {
    const button = el("button", "workspace-picker-item");
    button.type = "button";
    const mark = el("span", "workspace-picker-icon", icon);
    const copy = el("span", "workspace-picker-copy");
    copy.append(el("b", "", name), el("small", "", description || ""));
    button.append(mark, copy);
    button.addEventListener("click", onClick);
    return button;
  }
  async function switchMode(mode) {
    currentMode = mode;
    selectedRepo = null;
    driveId = "root"; drivePath = ""; yandexPath = "/";
    const request = ++modeRequest;
    updateTabs();
    await loadMode(request, mode);
  }
  async function loadMode(request = ++modeRequest, mode = currentMode) {
    updateTabs();
    if (mode === "github") return loadGithub(request);
    if (mode === "drive") return loadDriveFolder(driveId, drivePath, request);
    return loadYandexFolder(yandexPath, request);
  }
  async function loadGithub(request = modeRequest) {
    const mode = "github";
    status("Loading your repositories…", true);
    crumb.replaceChildren(el("span", "", "Your repositories"));
    try {
      const repos = decodeResult(await run("github_list_repos"));
      if (!requestIsCurrent(request, mode)) return;
      if (!Array.isArray(repos) || !repos.length) {
        status("No repositories were returned. Check the GitHub connection and repository permissions.");
        return;
      }
      list.replaceChildren();
      repos.forEach(repository => {
        list.append(itemButton(repository.private ? "PR" : "GH", repository.repo, (repository.private ? "Private" : "Public") + " · " + (repository.description || repository.default_branch || "Repository"), () => {
          selectedRepo = repository;
          branchInput.value = repository.default_branch || "main";
          branchInput.hidden = false;
          hint.textContent = "The Agent will read files on demand and commit changes to a separate branch.";
          useButton.disabled = false;
          list.querySelectorAll(".workspace-picker-item").forEach(button => button.classList.remove("selected"));
          eventlessSelect(repository.repo);
        }));
      });
      hint.textContent = repos.length + " repositories · choose one, then select a branch";
    } catch (error) { if (requestIsCurrent(request, mode)) status(error.message); }
  }
  function eventlessSelect(repoName) {
    const selected = [...list.querySelectorAll(".workspace-picker-item")].find(button => button.querySelector("b")?.textContent === repoName);
    selected?.classList.add("selected");
  }
  async function makeGithubWorkspace(repository, branch) {
    const repoName = repository.repo;
    const raw = await runText("github_list_files", { repo: repoName, branch });
    const paths = raw.split(/\r?\n/).map(x => x.trim()).filter(cleanPath).slice(0, MAX_FILES);
    if (!paths.length) throw new Error("This repository has no eligible text files, or its tree could not be read.");
    const files = new Map();
    paths.forEach(path => files.set(path, () => runText("github_read_file", { repo: repoName, branch, path })));
    const remote = {
      type: "github", label: "GitHub " + repoName, shortLabel: "GitHub", repo: repoName, branch,
      async apply(changes) {
        const payload = changes.map(([path, content]) => ({ path, content }));
        const response = decodeResult(await run("github_commit_files", { repo: repoName, branch, message: "AI Monster Agent workspace update", files: payload }));
        return "Committed " + response.files + " file(s) to " + response.branch + ". " + (response.commit || "");
      }
    };
    return { files, name: repoName + " · " + branch, remote };
  }
  async function loadDriveFolder(folderId, pathLabel, request = ++modeRequest) {
    const mode = "drive";
    driveId = folderId; drivePath = pathLabel;
    status("Loading Google Drive folder…", true);
    crumb.replaceChildren(el("span", "", pathLabel || "My Drive"));
    try {
      const response = decodeResult(await run("drive_list_folder", { folder_id: folderId || "root" }));
      if (!requestIsCurrent(request, mode)) return;
      driveItems = Array.isArray(response?.files) ? response.files : [];
      list.replaceChildren();
      driveItems.forEach(file => {
        const folder = file.mimeType === "application/vnd.google-apps.folder";
        list.append(itemButton(folder ? "DIR" : "FILE", file.name, folder ? "Folder" : file.mimeType + (file.size ? " · " + file.size + " bytes" : ""), () => {
          if (folder) { const next = ++modeRequest; loadDriveFolder(file.id, pathLabel ? pathLabel + "/" + file.name : file.name, next); }
        }));
      });
      hint.textContent = driveItems.length + " items · choose a folder to browse or use the current folder";
      useButton.disabled = false;
    } catch (error) { if (requestIsCurrent(request, mode)) status(error.message); }
  }
  async function collectDrive(folderId, prefix, files, metadata, folders, depth = 0) {
    if (depth > 10 || files.size >= MAX_FILES) return;
    const response = decodeResult(await run("drive_list_folder", { folder_id: folderId }));
    const entries = Array.isArray(response?.files) ? response.files : [];
    for (const file of entries) {
      if (files.size >= MAX_FILES) break;
      const path = prefix ? prefix + "/" + file.name : file.name;
      if (!cleanPath(path)) continue;
      if (file.mimeType === "application/vnd.google-apps.folder") {
        folders.set(path, file.id);
        await collectDrive(file.id, path, files, metadata, folders, depth + 1);
      } else {
        files.set(path, () => runText("drive_read_file", { file_id: file.id }));
        metadata.set(path, { id: file.id, mimeType: file.mimeType, folderId: file.parents?.[0] || folderId, name: file.name });
      }
    }
  }
  async function makeDriveWorkspace() {
    const files = new Map(), metadata = new Map(), folders = new Map([["", driveId]]);
    await collectDrive(driveId, "", files, metadata, folders);
    if (!files.size) throw new Error("This Google Drive folder contains no eligible files.");
    const remote = {
      type: "drive", label: "Google Drive " + (drivePath || "My Drive"), shortLabel: "Drive",
      async apply(changes) {
        let saved = 0;
        const createdFolders = new Map(folders);
        async function ensureFolder(relative) {
          if (!relative) return driveId;
          if (createdFolders.has(relative)) return createdFolders.get(relative);
          const parts = relative.split("/");
          const parentPath = parts.slice(0, -1).join("/");
          const parent = await ensureFolder(parentPath);
          const folder = decodeResult(await run("drive_create_folder", { name: parts.at(-1), folder_id: parent }));
          createdFolders.set(relative, folder.id);
          return folder.id;
        }
        for (const [path, content] of changes) {
          const parts = path.split("/");
          const name = parts.pop();
          const parentPath = parts.join("/");
          const original = metadata.get(path);
          const parentId = original?.folderId || await ensureFolder(parentPath);
          const outputName = original ? name + ".aimonster" : name;
          await run("drive_create_file", { name: outputName, content, folder_id: parentId });
          saved++;
        }
        return "Created " + saved + " file copy/copies in Google Drive. Original files were left untouched because this connection uses the limited Drive file scope.";
      }
    };
    return { files, name: "Google Drive · " + (drivePath || "My Drive"), remote };
  }
  function normalizeYandexPath(path) {
    const clean = String(path || "/").replace(/^disk:/, "");
    return clean.startsWith("/") ? clean.replace(/\/+$/, "") || "/" : "/" + clean.replace(/\/+$/, "");
  }
  async function loadYandexFolder(path, request = ++modeRequest) {
    const mode = "yandex";
    yandexPath = normalizeYandexPath(path);
    status("Loading Yandex Disk folder…", true);
    crumb.replaceChildren(el("span", "", yandexPath === "/" ? "Disk" : yandexPath));
    try {
      const response = decodeResult(await run("yadisk_list", { path: yandexPath }));
      if (!requestIsCurrent(request, mode)) return;
      yandexItems = Array.isArray(response) ? response : [];
      list.replaceChildren();
      yandexItems.forEach(item => {
        const full = normalizeYandexPath(item.path);
        const folder = item.type === "dir";
        const name = full.split("/").pop() || full;
        list.append(itemButton(folder ? "DIR" : "FILE", name, folder ? "Folder" : (item.size ? item.size + " bytes" : "File"), () => {
          if (folder) { const next = ++modeRequest; loadYandexFolder(full, next); }
        }));
      });
      hint.textContent = yandexItems.length + " items · choose a folder to browse or use the current folder";
      useButton.disabled = false;
    } catch (error) { if (requestIsCurrent(request, mode)) status(error.message); }
  }
  async function collectYandex(folderPath, basePath, files, folders, depth = 0) {
    if (depth > 10 || files.size >= MAX_FILES) return;
    const entries = decodeResult(await run("yadisk_list", { path: folderPath }));
    if (!Array.isArray(entries)) return;
    folders.add(normalizeYandexPath(folderPath));
    for (const item of entries) {
      if (files.size >= MAX_FILES) break;
      const full = normalizeYandexPath(item.path);
      const rel = full.slice(basePath === "/" ? 1 : basePath.length + 1);
      if (!cleanPath(rel)) continue;
      if (item.type === "dir") {
        folders.add(full);
        await collectYandex(full, basePath, files, folders, depth + 1);
      } else {
        files.set(rel, () => runText("yadisk_read_file", { path: full }));
      }
    }
  }
  async function makeYandexWorkspace() {
    const files = new Map(), folders = new Set();
    const basePath = normalizeYandexPath(yandexPath);
    await collectYandex(basePath, basePath, files, folders);
    if (!files.size) throw new Error("This Yandex Disk folder contains no eligible files.");
    const remote = {
      type: "yandex", label: "Yandex Disk " + basePath, shortLabel: "Yandex Disk",
      async apply(changes) {
        let saved = 0;
        const known = new Set(folders);
        async function ensureFolders(relative) {
          const parts = relative.split("/").filter(Boolean);
          let path = basePath;
          for (const part of parts) {
            path = (path === "/" ? "" : path) + "/" + part;
            if (!known.has(path)) {
              await run("yadisk_create_folder", { path });
              known.add(path);
            }
          }
        }
        for (const [relative, content] of changes) {
          const parts = relative.split("/"), name = parts.pop(), parent = parts.join("/");
          if (parent) await ensureFolders(parent);
          const target = (basePath === "/" ? "" : basePath) + "/" + relative;
          await run("yadisk_write_file", { path: target, content });
          saved++;
        }
        return "Saved " + saved + " file(s) to " + remote.label + ".";
      }
    };
    return { files, name: "Yandex Disk · " + basePath, remote };
  }
  async function choose() {
    useButton.disabled = true;
    const mode = currentMode, request = modeRequest, repository = selectedRepo;
    try {
      let workspace;
      if (mode === "github") {
        if (!repository) return;
        const branch = branchInput.value.trim() || repository.default_branch || "main";
        status("Loading repository tree…", true);
        workspace = await makeGithubWorkspace(repository, branch);
      } else if (mode === "drive") {
        status("Reading folder structure…", true);
        workspace = await makeDriveWorkspace();
      } else {
        status("Reading folder structure…", true);
        workspace = await makeYandexWorkspace();
      }
      if (!requestIsCurrent(request, mode)) return;
      finish(workspace);
    } catch (error) {
      if (requestIsCurrent(request, mode)) { status(error.message); useButton.disabled = false; }
    }
  }
  function open() {
    ensureModal();
    const request = ++modeRequest;
    currentMode = "github"; selectedRepo = null; driveId = "root"; drivePath = ""; yandexPath = "/";
    accountsCache = null;
    updateTabs();
    return new Promise(resolve => {
      resolver = resolve;
      modal.showModal();
      tools(true).catch(() => {});
      loadMode(request, currentMode);
    });
  }
  window.MonsterWorkspacePicker = { open };
})();