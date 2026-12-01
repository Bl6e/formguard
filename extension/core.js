(function (root) {
  const SENSITIVE_AUTOCOMPLETE = new Set([
    "current-password",
    "new-password",
    "one-time-code",
    "cc-number",
    "cc-csc",
    "cc-exp",
    "cc-exp-month",
    "cc-exp-year",
    "cc-name"
  ]);

  const SENSITIVE_PATTERN =
    /(passw(or)?d|passwd|pwd|cvv|cvc|card.?num|credit.?card|debit.?card|otp|2fa|mfa|totp|ssn|social.?sec|pin.?code|secret.?key|api.?key|private.?key)/i;

  const IGNORED_INPUT_TYPES = new Set([
    "password",
    "hidden",
    "checkbox",
    "radio",
    "file",
    "submit",
    "reset",
    "button",
    "image",
    "color",
    "range",
    "date",
    "time",
    "month",
    "week",
    "datetime-local"
  ]);

  function isSensitiveField(meta = {}) {
    const type = String(meta.type || "").toLowerCase().trim();
    if (IGNORED_INPUT_TYPES.has(type)) return true;

    const autocomplete = String(meta.autocomplete || "").toLowerCase().trim();
    if (autocomplete && SENSITIVE_AUTOCOMPLETE.has(autocomplete)) return true;

    const combined = [
      meta.name || "",
      meta.id || "",
      meta.placeholder || "",
      meta.ariaLabel || ""
    ].join(" ");

    return SENSITIVE_PATTERN.test(combined);
  }

  function normalizeUrl(rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      return `${parsed.origin}${parsed.pathname}`;
    } catch {
      return String(rawUrl || "");
    }
  }

  function extractDomain(rawUrl) {
    try {
      return new URL(rawUrl).hostname.replace(/^www\./, "");
    } catch {
      return "unknown";
    }
  }

  function upsertDraft(drafts, incoming, options = {}) {
    const isPro = Boolean(options.isPro);
    const freeLimit = options.freeLimit || 10;
    const proLimit = options.proLimit || 500;
    const minLen = options.minTextLength || 3;
    const mergeWindowMs = options.mergeWindowMs || 30 * 60 * 1000;
    const maxChars = options.maxDraftChars || 20000;

    const text = String(incoming.text || "").slice(0, maxChars);
    if (text.trim().length < minLen) {
      return drafts;
    }

    const now = incoming.updatedAt || Date.now();
    const cleanUrl = normalizeUrl(incoming.url);
    const domain = extractDomain(incoming.url);
    const fieldKey = String(incoming.fieldKey || "field");
    const list = Array.isArray(drafts) ? drafts.map((d) => ({ ...d })) : [];

    const existingIdx = list.findIndex(
      (item) =>
        item.url === cleanUrl &&
        item.fieldKey === fieldKey &&
        now - item.updatedAt <= mergeWindowMs
    );

    if (existingIdx >= 0) {
      list[existingIdx] = {
        ...list[existingIdx],
        text,
        title: incoming.title || list[existingIdx].title || domain,
        updatedAt: now
      };
    } else {
      list.unshift({
        id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
        url: cleanUrl,
        domain,
        title: incoming.title || domain,
        fieldKey,
        text,
        pinned: false,
        createdAt: now,
        updatedAt: now
      });
    }

    list.sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return b.updatedAt - a.updatedAt;
    });

    const limit = isPro ? proLimit : freeLimit;
    if (list.length <= limit) return list;

    const pinned = list.filter((d) => d.pinned);
    const unpinned = list.filter((d) => !d.pinned);
    const remainingSlots = Math.max(0, limit - pinned.length);
    return [...pinned, ...unpinned.slice(0, remainingSlots)];
  }

  function filterDrafts(drafts, { query = "", domain = "all" } = {}) {
    const q = String(query || "").trim().toLowerCase();
    return (drafts || []).filter((item) => {
      if (domain && domain !== "all" && item.domain !== domain) return false;
      if (!q) return true;
      return (
        String(item.text || "").toLowerCase().includes(q) ||
        String(item.domain || "").toLowerCase().includes(q) ||
        String(item.title || "").toLowerCase().includes(q)
      );
    });
  }

  function exportDraftsToMarkdown(drafts) {
    const lines = [
      "# FormGuard Saved Drafts",
      `Exported: ${new Date().toISOString()}`,
      ""
    ];
    for (const item of drafts || []) {
      const dateStr = new Date(item.updatedAt).toISOString();
      const pinTag = item.pinned ? " [PINNED]" : "";
      lines.push(`## ${item.title || item.domain}${pinTag}`);
      lines.push(`- **Domain:** ${item.domain}`);
      lines.push(`- **URL:** ${item.url}`);
      lines.push(`- **Saved:** ${dateStr}`);
      lines.push("");
      lines.push("```text");
      lines.push(item.text);
      lines.push("```");
      lines.push("");
    }
    return lines.join("\n");
  }

  async function verifyGumroadLicense(licenseKey, productId, fetchImpl = fetch) {
    const trimmedKey = String(licenseKey || "").trim();
    if (!trimmedKey) {
      return { valid: false, message: "Please enter a license key." };
    }
    if (!productId || productId === "REPLACE_WITH_YOUR_GUMROAD_PRODUCT_ID") {
      return {
        valid: false,
        message: "Store not configured yet: set GUMROAD_PRODUCT_ID in extension/config.js."
      };
    }

    const body = new URLSearchParams({
      product_id: productId,
      license_key: trimmedKey
    });

    try {
      const response = await fetchImpl("https://api.gumroad.com/v2/licenses/verify", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString()
      });
      const data = await response.json();
      if (response.ok && data && data.success && !data.purchase?.refunded && !data.purchase?.chargebacked) {
        return {
          valid: true,
          email: data.purchase?.email || "",
          message: "Pro license activated! All features unlocked."
        };
      }
      return {
        valid: false,
        message: (data && data.message) || "Invalid or refunded license key."
      };
    } catch (err) {
      return {
        valid: false,
        message: `Network error verifying license: ${err.message}`
      };
    }
  }

  const FormGuardCore = {
    isSensitiveField,
    normalizeUrl,
    extractDomain,
    upsertDraft,
    filterDrafts,
    exportDraftsToMarkdown,
    verifyGumroadLicense
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = FormGuardCore;
  } else {
    root.FormGuardCore = FormGuardCore;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
