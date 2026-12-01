import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const Core = require("../extension/core.js");

test("isSensitiveField strictly blocks passwords, cards, OTP, and tokens", () => {
  assert.equal(Core.isSensitiveField({ type: "password" }), true);
  assert.equal(Core.isSensitiveField({ type: "text", autocomplete: "cc-number" }), true);
  assert.equal(Core.isSensitiveField({ type: "text", autocomplete: "one-time-code" }), true);
  assert.equal(Core.isSensitiveField({ type: "text", name: "card_cvv" }), true);
  assert.equal(Core.isSensitiveField({ type: "text", placeholder: "Enter API key" }), true);

  assert.equal(Core.isSensitiveField({ type: "textarea", name: "essay_body" }), false);
  assert.equal(Core.isSensitiveField({ type: "text", placeholder: "Write your comment..." }), false);
});

test("upsertDraft merges updates within window and enforces free limit", () => {
  const now = 1_700_000_000_000;
  let drafts = [];

  // Same field within 30 minutes should merge instead of duplicate
  drafts = Core.upsertDraft(drafts, {
    url: "https://example.com/apply#step1",
    title: "Job Apply",
    fieldKey: "cover_letter",
    text: "Hello hiring team",
    updatedAt: now
  });
  drafts = Core.upsertDraft(drafts, {
    url: "https://example.com/apply#step2",
    title: "Job Apply",
    fieldKey: "cover_letter",
    text: "Hello hiring team, here is my portfolio.",
    updatedAt: now + 5000
  });
  assert.equal(drafts.length, 1);
  assert.equal(drafts[0].text, "Hello hiring team, here is my portfolio.");

  // Exceeding FREE_LIMIT (10) drops oldest items
  for (let i = 0; i < 15; i++) {
    drafts = Core.upsertDraft(
      drafts,
      {
        url: `https://site${i}.com/form`,
        title: `Site ${i}`,
        fieldKey: `box_${i}`,
        text: `Draft content number ${i}`,
        updatedAt: now + 10000 + i * 1000
      },
      { isPro: false, freeLimit: 10 }
    );
  }
  assert.equal(drafts.length, 10);

  // Pro keeps all items beyond 10
  let proDrafts = [];
  for (let i = 0; i < 15; i++) {
    proDrafts = Core.upsertDraft(
      proDrafts,
      {
        url: `https://site${i}.com/form`,
        title: `Site ${i}`,
        fieldKey: `box_${i}`,
        text: `Pro draft ${i}`,
        updatedAt: now + i * 1000
      },
      { isPro: true, freeLimit: 10, proLimit: 500 }
    );
  }
  assert.equal(proDrafts.length, 15);
});

test("filterDrafts and exportDraftsToMarkdown work accurately", () => {
  const sample = [
    {
      id: "1",
      domain: "reddit.com",
      url: "https://reddit.com/r/college",
      title: "Reddit Post",
      text: "My university essay draft",
      pinned: true,
      updatedAt: 1_700_000_000_000
    },
    {
      id: "2",
      domain: "gmail.com",
      url: "https://gmail.com/mail",
      title: "Email",
      text: "Internship follow-up email",
      pinned: false,
      updatedAt: 1_700_000_010_000
    }
  ];

  assert.equal(Core.filterDrafts(sample, { query: "essay" }).length, 1);
  assert.equal(Core.filterDrafts(sample, { domain: "gmail.com" }).length, 1);

  const md = Core.exportDraftsToMarkdown(sample);
  assert.match(md, /# FormGuard Saved Drafts/);
  assert.match(md, /\[PINNED\]/);
  assert.match(md, /Internship follow-up email/);
});

test("verifyGumroadLicense handles valid, refunded, and unconfigured states", async () => {
  const unconfigured = await Core.verifyGumroadLicense("ABC-123", "REPLACE_WITH_YOUR_GUMROAD_PRODUCT_ID");
  assert.equal(unconfigured.valid, false);

  const mockOk = async () => ({
    ok: true,
    json: async () => ({
      success: true,
      purchase: { email: "buyer@example.com", refunded: false, chargebacked: false }
    })
  });
  const okRes = await Core.verifyGumroadLicense("VALID-KEY", "prod_123", mockOk);
  assert.equal(okRes.valid, true);
  assert.equal(okRes.email, "buyer@example.com");

  const mockRefunded = async () => ({
    ok: true,
    json: async () => ({
      success: true,
      purchase: { email: "buyer@example.com", refunded: true }
    })
  });
  const refRes = await Core.verifyGumroadLicense("REFUND-KEY", "prod_123", mockRefunded);
  assert.equal(refRes.valid, false);
});
