(function () {
  const Core = globalThis.FormGuardCore;
  const Config = globalThis.FormGuardConfig;
  if (!Core || !Config) return;

  let lastFocusedEl = null;
  const timers = new WeakMap();

  function getFieldMeta(el) {
    return {
      type: el.tagName === "INPUT" ? el.type || "text" : el.tagName.toLowerCase(),
      autocomplete: el.getAttribute("autocomplete") || "",
      name: el.getAttribute("name") || "",
      id: el.id || "",
      placeholder: el.getAttribute("placeholder") || "",
      ariaLabel: el.getAttribute("aria-label") || ""
    };
  }

  function isTrackableElement(el) {
    if (!el || el.nodeType !== 1) return false;
    const tag = el.tagName;
    const isEditable =
      tag === "TEXTAREA" ||
      tag === "INPUT" ||
      el.isContentEditable ||
      el.getAttribute("contenteditable") === "true";
    if (!isEditable) return false;
    return !Core.isSensitiveField(getFieldMeta(el));
  }

  function readElementText(el) {
    if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
      return el.value || "";
    }
    return el.innerText || el.textContent || "";
  }

  function getFieldKey(el) {
    const key =
      el.id ||
      el.getAttribute("name") ||
      el.getAttribute("aria-label") ||
      el.getAttribute("placeholder") ||
      el.tagName.toLowerCase();
    return key.slice(0, 80);
  }

  function saveDraft(el) {
    const text = readElementText(el);
    if (text.trim().length < Config.MIN_TEXT_LENGTH) return;

    chrome.storage.local.get(["drafts", "proLicense"], (result) => {
      if (chrome.runtime.lastError) return;
      const isPro = Boolean(result.proLicense && result.proLicense.active);
      const updated = Core.upsertDraft(
        result.drafts || [],
        {
          url: window.location.href,
          title: document.title || window.location.hostname,
          fieldKey: getFieldKey(el),
          text,
          updatedAt: Date.now()
        },
        {
          isPro,
          freeLimit: Config.FREE_LIMIT,
          proLimit: Config.PRO_LIMIT,
          minTextLength: Config.MIN_TEXT_LENGTH,
          mergeWindowMs: Config.MERGE_WINDOW_MS,
          maxDraftChars: Config.MAX_DRAFT_CHARS
        }
      );
      chrome.storage.local.set({ drafts: updated });
    });
  }

  function scheduleSave(el) {
    if (!isTrackableElement(el)) return;
    lastFocusedEl = el;
    const prev = timers.get(el);
    if (prev) clearTimeout(prev);
    timers.set(
      el,
      setTimeout(() => saveDraft(el), 600)
    );
  }

  document.addEventListener("input", (event) => scheduleSave(event.target), true);
  document.addEventListener(
    "focusin",
    (event) => {
      if (isTrackableElement(event.target)) {
        lastFocusedEl = event.target;
      }
    },
    true
  );

  function setNativeValue(el, text) {
    if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
      const proto =
        el.tagName === "TEXTAREA"
          ? window.HTMLTextAreaElement.prototype
          : window.HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
      if (setter) setter.call(el, text);
      else el.value = text;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    }
    if (el.isContentEditable) {
      el.focus();
      el.innerText = text;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      return true;
    }
    return false;
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message && message.type === "FORMGUARD_RESTORE") {
      const target =
        (document.activeElement && isTrackableElement(document.activeElement)
          ? document.activeElement
          : lastFocusedEl) ||
        document.querySelector("textarea, [contenteditable='true'], input[type='text']");

      if (target && isTrackableElement(target)) {
        const ok = setNativeValue(target, message.text || "");
        target.focus();
        sendResponse({ ok });
      } else {
        sendResponse({ ok: false, reason: "No active text input found on this page." });
      }
    }
  });
})();
