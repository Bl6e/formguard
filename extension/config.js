// ============================================================================
// FormGuard Configuration — 上线前只需修改下面 2 行 Gumroad 信息即可收款！
// ============================================================================
(function (root) {
  const FormGuardConfig = {
    // 1. 在 Gumroad 创建商品后，从商品设置页复制 Product ID 填在这里：
    GUMROAD_PRODUCT_ID: "gjq3eknJzjztCthuDoYJlQ==",

    // 2. 在 Gumroad 创建商品后，复制商品购买链接填在这里：
    GUMROAD_CHECKOUT_URL: "https://972377544787.gumroad.com/l/formguard-pro",

    // 免费版保留最近草稿条数（超过自动淘汰最旧的非置顶草稿）
    FREE_LIMIT: 10,

    // Pro 买断版最大保留条数
    PRO_LIMIT: 500,

    // 最短记录字数（避免记录无意义的 1-2 个字符）
    MIN_TEXT_LENGTH: 3,

    // 同输入框合并更新的时间窗口（毫秒，默认 30 分钟）
    MERGE_WINDOW_MS: 30 * 60 * 1000,

    // 单条草稿最大字符数（防止超大粘贴撑爆本地存储）
    MAX_DRAFT_CHARS: 20000
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = FormGuardConfig;
  } else {
    root.FormGuardConfig = FormGuardConfig;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
