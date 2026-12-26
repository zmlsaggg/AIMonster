(() => {
  "use strict";
  const sequences = {
    error:    [[494,0],[392,.13],[311,.29]],
    chat:     [[523,0],[659,.12],[784,.25]],
    update:   [[659,0],[784,.12],[988,.25]],
    success:  [[523,0],[659,.11],[784,.22]],
    plugin:   [[587,0],[740,.12],[880,.25]],
    transfer: [[523,0],[659,.11],[784,.22],[1047,.34]],
    swarm:    [[440,0],[554,.12],[659,.24]]
  };
  let audio = null, master = null, stack = null, unlocked = false, pendingSound = null;
  const actions = new Map();
  function unlockAudio() {
    if (unlocked) return;
    unlocked = true;
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      audio ||= new Context();
      const resumed = audio.state === "suspended" ? audio.resume() : Promise.resolve();
      resumed.then(() => {
        if (pendingSound) { const kind = pendingSound; pendingSound = null; play(kind); }
      }).catch(() => {});
    } catch { /* Audio is an enhancement; notifications still work without it. */ }
  }
  document.addEventListener("pointerdown", unlockAudio, { once: true, passive: true });
  document.addEventListener("keydown", unlockAudio, { once: true });
  function play(kind = "success") {
    if (!unlocked) { pendingSound = kind; return false; }
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return false;
      audio ||= new Context();
      if (audio.state === "suspended") audio.resume().catch(() => {});
      master ||= (() => {
        const gain = audio.createGain();
        gain.gain.value = 0.58;
        const compressor = audio.createDynamicsCompressor();
        compressor.threshold.value = -18;
        compressor.knee.value = 18;
        compressor.ratio.value = 3;
        gain.connect(compressor);
        compressor.connect(audio.destination);
        return gain;
      })();
      const notes = sequences[kind] || sequences.success;
      const start = audio.currentTime + 0.025;
      for (const [frequency, offset] of notes) {
        const at = start + offset, duration = 0.28;
        for (const [ratio, volume, type] of [[1,0.13,"sine"],[2.006,0.022,"triangle"]]) {
          const osc = audio.createOscillator(), envelope = audio.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(frequency * ratio, at);
          envelope.gain.setValueAtTime(0.0001, at);
          envelope.gain.exponentialRampToValueAtTime(volume, at + 0.018);
          envelope.gain.exponentialRampToValueAtTime(0.0001, at + duration);
          osc.connect(envelope);
          envelope.connect(master);
          osc.start(at);
          osc.stop(at + duration + 0.025);
        }
      }
      return true;
    } catch { return false; }
  }
  function ensureStack() {
    if (stack?.isConnected) return stack;
    stack = document.createElement("div");
    stack.className = "notification-stack";
    stack.setAttribute("aria-live", "polite");
    stack.setAttribute("aria-relevant", "additions");
    document.body.append(stack);
    return stack;
  }
  function inPage(kind, title, body, options) {
    const card = document.createElement("section");
    card.className = "notification-card notification-" + kind;
    card.setAttribute("role", "status");
    const mark = document.createElement("span");
    mark.className = "notification-mark";
    mark.setAttribute("aria-hidden", "true");
    mark.textContent = kind === "error" ? "!" : kind === "chat" ? "✓" : kind === "update" ? "↻" : kind === "swarm" ? "✳" : "✓";
    const copy = document.createElement("div");
    copy.className = "notification-copy";
    const heading = document.createElement("b");
    heading.textContent = title;
    const detail = document.createElement("p");
    detail.textContent = body || "";
    copy.append(heading);
    if (body) copy.append(detail);
    card.append(mark, copy);
    if (typeof options.onClick === "function") {
      const action = document.createElement("button");
      action.type = "button";
      action.className = "notification-action";
      action.textContent = options.actionLabel || "Open";
      action.addEventListener("click", () => {
        dismiss();
        try { options.onClick(); } catch { /* Navigation must not break the UI. */ }
      });
      card.append(action);
    }
    const close = document.createElement("button");
    close.type = "button";
    close.className = "notification-close";
    close.setAttribute("aria-label", "Dismiss notification");
    close.textContent = "×";
    close.addEventListener("click", dismiss);
    card.append(close);
    function dismiss() {
      clearTimeout(timer);
      card.classList.remove("is-visible");
      setTimeout(() => card.remove(), 220);
    }
    ensureStack().append(card);
    requestAnimationFrame(() => card.classList.add("is-visible"));
    const timer = setTimeout(dismiss, options.duration || (kind === "chat" || kind === "swarm" ? 12000 : 7200));
    return card;
  }
  function notify(kind, title, body = "", options = {}) {
    if (options.sound !== false) play(kind);
    let system = null;
    if (document.hidden && "Notification" in window && Notification.permission === "granted") {
      try {
        system = new Notification(title, { body, icon: "assets/monster-mark.png", tag: options.tag || "aimonster-" + kind });
        if (typeof options.onClick === "function") {
          system.onclick = () => {
            try { window.focus(); options.onClick(); } catch {}
            system.close();
          };
        }
      } catch { /* Permission or platform may reject system notifications. */ }
    }
    if (!document.hidden || !system) return inPage(kind, title, body, options);
    return system;
  }
  window.MonsterNotifications = { play, notify };
})();