(function () {
  const Core = globalThis.FormGuardCore;
  const Config = globalThis.FormGuardConfig;

  const state = {
    drafts: [],
    isPro: false,
    query: "",
    domain: "all"
  };

  const els = {
    planBadge: document.getElementById("planBadge"),
    openLicenseBtn: document.getElementById("openLicenseBtn"),
    searchInput: document.getElementById("searchInput"),
    domainFilter: document.getElementById("domainFilter"),
    exportBtn: document.getElementById("exportBtn"),
    statusToast: document.getElementById("statusToast"),
    draftList: document.getElementById("draftList"),
    countLabel: document.getElementById("countLabel"),
    clearBtn: document.getElementById("clearBtn"),
    licenseModal: document.getElementById("licenseModal"),
    closeModalBtn: document.getElementById("closeModalBtn"),
    checkoutLink: document.getElementById("checkoutLink"),
    licenseInput: document.getElementById("licenseInput"),
    activateBtn: document.getElementById("activateBtn"),
    licenseStatus: document.getElementById("licenseStatus")
  };

  els.checkoutLink.href = Config.GUMROAD_CHECKOUT_URL;

  function showToast(msg) {
    els.statusToast.textContent = msg;
    els.statusToast.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => els.statusToast.classList.add("hidden"), 2400);
  }

  function formatTimeAgo(ts) {
    const sec = Math.max(1, Math.floor((Date.now() - ts) / 1000));
    if (sec < 60) return `${sec}s ago`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h ago`;
    return `${Math.floor(hr / 24)}d ago`;
  }

  function openModal() {
    els.licenseStatus.textContent = "";
    els.licenseModal.classList.remove("hidden");
  }

  function closeModal() {
    els.licenseModal.classList.add("hidden");
  }

  function updatePlanUI() {
    if (state.isPro) {
      els.planBadge.textContent = "PRO LIFETIME";
      els.planBadge.className = "badge badge-pro";
      els.openLicenseBtn.classList.add("hidden");
      els.searchInput.placeholder = "Search all saved drafts...";
    } else {
      els.planBadge.textContent = `FREE (${Config.FREE_LIMIT} max)`;
      els.planBadge.className = "badge badge-free";
      els.openLicenseBtn.classList.remove("hidden");
      els.searchInput.placeholder = "Search drafts... (Pro)";
    }
  }

  function populateDomainFilter() {
    const domains = [...new Set(state.drafts.map((d) => d.domain))].sort();
    const current = state.domain;
    els.domainFilter.innerHTML = '<option value="all">All Sites</option>';
    for (const d of domains) {
      const opt = document.createElement("option");
      opt.value = d;
      opt.textContent = d;
      els.domainFilter.appendChild(opt);
    }
    els.domainFilter.value = domains.includes(current) ? current : "all";
  }

  function renderDrafts() {
    const filtered = Core.filterDrafts(state.drafts, {
      query: state.isPro ? state.query : "",
      domain: state.isPro ? state.domain : "all"
    });

    els.countLabel.textContent = `${state.drafts.length} draft${state.drafts.length === 1 ? "" : "s"} saved locally`;

    if (filtered.length === 0) {
      els.draftList.innerHTML =
        '<div class="empty-state">No drafts yet.<br/>Start typing on any website and FormGuard will quietly back it up here.</div>';
      return;
    }

    els.draftList.innerHTML = "";
    for (const item of filtered) {
      const card = document.createElement("article");
      card.className = `draft-card${item.pinned ? " pinned" : ""}`;

      const meta = document.createElement("div");
      meta.className = "draft-meta";
      const domainSpan = document.createElement("span");
      domainSpan.className = "domain-pill";
      domainSpan.textContent = `${item.pinned ? "★ " : ""}${item.domain}`;
      const timeSpan = document.createElement("span");
      timeSpan.textContent = `${formatTimeAgo(item.updatedAt)} · ${item.text.length} chars`;
      meta.append(domainSpan, timeSpan);

      const preview = document.createElement("div");
      preview.className = "draft-preview";
      preview.textContent = item.text;

      const actions = document.createElement("div");
      actions.className = "draft-actions";

      const restoreBtn = document.createElement("button");
      restoreBtn.className = "btn-small primary";
      restoreBtn.textContent = "Restore";
      restoreBtn.onclick = () => restoreDraft(item.text);

      const copyBtn = document.createElement("button");
      copyBtn.className = "btn-small";
      copyBtn.textContent = "Copy";
      copyBtn.onclick = async () => {
        await navigator.clipboard.writeText(item.text);
        showToast("Copied to clipboard!");
      };

      const pinBtn = document.createElement("button");
      pinBtn.className = "btn-small";
      pinBtn.textContent = item.pinned ? "Unpin" : "Pin";
      pinBtn.onclick = () => togglePin(item.id);

      const delBtn = document.createElement("button");
      delBtn.className = "btn-small danger";
      delBtn.textContent = "Delete";
      delBtn.onclick = () => deleteDraft(item.id);

      actions.append(restoreBtn, copyBtn, pinBtn, delBtn);
      card.append(meta, preview, actions);
      els.draftList.appendChild(card);
    }
  }

  function restoreDraft(text) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (!tab || !tab.id) return showToast("No active tab found.");
      chrome.tabs.sendMessage(tab.id, { type: "FORMGUARD_RESTORE", text }, (resp) => {
        if (chrome.runtime.lastError || !resp || !resp.ok) {
          navigator.clipboard.writeText(text);
          showToast("No focused input — copied to clipboard instead.");
        } else {
          showToast("Restored into page!");
        }
      });
    });
  }

  function togglePin(id) {
    if (!state.isPro) {
      openModal();
      return;
    }
    state.drafts = state.drafts.map((d) =>
      d.id === id ? { ...d, pinned: !d.pinned } : d
    );
    chrome.storage.local.set({ drafts: state.drafts }, renderDrafts);
  }

  function deleteDraft(id) {
    state.drafts = state.drafts.filter((d) => d.id !== id);
    chrome.storage.local.set({ drafts: state.drafts }, () => {
      populateDomainFilter();
      renderDrafts();
    });
  }

  els.searchInput.addEventListener("input", (e) => {
    if (!state.isPro) {
      e.target.value = "";
      openModal();
      return;
    }
    state.query = e.target.value;
    renderDrafts();
  });

  els.domainFilter.addEventListener("change", (e) => {
    if (!state.isPro) {
      e.target.value = "all";
      openModal();
      return;
    }
    state.domain = e.target.value;
    renderDrafts();
  });

  els.exportBtn.addEventListener("click", () => {
    if (!state.isPro) {
      openModal();
      return;
    }
    const md = Core.exportDraftsToMarkdown(state.drafts);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `formguard-drafts-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Exported Markdown!");
  });

  els.clearBtn.addEventListener("click", () => {
    state.drafts = state.drafts.filter((d) => d.pinned);
    chrome.storage.local.set({ drafts: state.drafts }, () => {
      populateDomainFilter();
      renderDrafts();
      showToast("Cleared unpinned drafts.");
    });
  });

  els.openLicenseBtn.addEventListener("click", openModal);
  els.closeModalBtn.addEventListener("click", closeModal);

  els.activateBtn.addEventListener("click", async () => {
    els.activateBtn.disabled = true;
    els.licenseStatus.textContent = "Verifying license key...";
    const res = await Core.verifyGumroadLicense(
      els.licenseInput.value,
      Config.GUMROAD_PRODUCT_ID
    );
    els.activateBtn.disabled = false;
    els.licenseStatus.textContent = res.message;
    if (res.valid) {
      state.isPro = true;
      chrome.storage.local.set(
        { proLicense: { active: true, key: els.licenseInput.value.trim(), email: res.email } },
        () => {
          updatePlanUI();
          renderDrafts();
          setTimeout(closeModal, 900);
          showToast("FormGuard Pro unlocked!");
        }
      );
    }
  });

  chrome.storage.local.get(["drafts", "proLicense"], (result) => {
    state.drafts = result.drafts || [];
    state.isPro = Boolean(result.proLicense && result.proLicense.active);
    updatePlanUI();
    populateDomainFilter();
    renderDrafts();
  });
})();
