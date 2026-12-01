# FormGuard 小白 RM 0 启动保姆级上架手册（马来西亚学生专版）

本手册全程 **RM 0 成本**，不需要公司注册（免 SSM），不需要买服务器，不需要自己写代码。按下面 5 步照做即可上线收美元。

---

## 第 1 步：30 秒在电脑上亲眼试用你的插件

1. 打开 **Edge**（地址栏输入 `edge://extensions`）或 **Chrome**（地址栏输入 `chrome://extensions`）。
2. 打开页面角落的 **「开发人员模式 / Developer mode」** 开关。
3. 点击 **「加载解压缩的扩展 / Load unpacked」**，选中本项目的 `extension` 文件夹：
   `C:\Users\Depril\.gemini\antigravity\scratch\formguard-extension\extension`
4. 随便打开一个网页输入框（如 Reddit、Gmail、在线表单）打几句话，停 1 秒，点浏览器右上角的绿色盾牌 **FormGuard** 图标——你会看到文字已自动保存在本地，点 **Restore** 可一键恢复！

---

## 第 2 步：RM 0 开通 Gumroad 收款（绑马来西亚个人银行，免 SSM）

1. 访问 [gumroad.com](https://gumroad.com) 注册免费账号。
2. 进入 **Settings → Payouts**：
   - 账号类型选 **Individual（个人）**。
   - 国家选 **Malaysia**，填写与你 IC（身份证）一致的真实姓名，绑定你的 **Maybank / CIMB / Public Bank** 等个人储蓄卡即可（免 SSM、免月费，仅成交扣 10%）。
3. 点击 **Products → New Product**：
   - 名称：`FormGuard Pro — Lifetime License`
   - 类型：`Digital product`
   - 定价：`$9`（约 RM 40，一次性买断）
   - 在商品设置中务必勾选开启 **Generate a unique license key per sale（自动生成授权码）**。
   - 顺手把 `dist/formguard-v1.0.0.zip` 也作为附件传上去（方便没用商店的买家直接下载）。
4. 发布商品后，复制两样东西：
   - **Product ID**（商品编辑页下方或 API 信息里可见）
   - **商品购买链接**（例如 `https://yourname.gumroad.com/l/formguard-pro`）
5. 用记事本打开 `extension/config.js`，把这两项替换掉第 6 行和第 9 行（同时顺手把 `site/index.html` 里的 `https://yourname.gumroad.com/l/formguard-pro` 换成你的真实链接）。
6. 在项目文件夹打开终端，运行一行命令重新打包：
   ```powershell
   node scripts/package-zip.mjs
   ```
   打包好的 `dist/formguard-v1.0.0.zip` 就已经绑定好你的收款账号了！

---

## 第 3 步：RM 0 部署免费官网与隐私政策页（商店审核必填）

1. 注册/登录免费 [GitHub](https://github.com) 账号，新建一个公开仓库（例如 `formguard`）。
2. 把本项目所有文件上传（Push）到这个仓库。
3. 进入仓库的 **Settings → Pages**：
   - Source 选 **Deploy from a branch** → 选择 `main` 分支 → 点击 Save。
   - 几分钟后你会获得免费网址：
     - 官网：`https://<你的GitHub用户名>.github.io/formguard/site/`
     - 隐私政策页：`https://<你的GitHub用户名>.github.io/formguard/site/privacy.html`（下一步上架商店必填）

---

## 第 4 步：RM 0 免费上架 Microsoft Edge 应用商店（与 Chrome 安装包 100% 通用）

1. 访问 [Microsoft Partner Center — Edge Add-ons](https://partner.microsoft.com/en-us/dashboard/microsoftedge/overview)，用个人微软账号免费注册开发者（**$0 / RM 0，完全免费**）。
2. 点击 **Create new extension** → 上传 `dist/formguard-v1.0.0.zip`。
3. 直接复制下面写好的英文 SEO 上架文案：
   - **Store Title**: `FormGuard — Auto-Save & Form Recovery (Typio & Lazarus Alternative)`
   - **Short Description**: `Never lose typed text again. 100% local, privacy-first Manifest V3 auto-save and instant form recovery for every website.`
   - **Privacy Policy URL**: 填入第 3 步生成的 `privacy.html` 网址。
   - **Permissions Justification（审核说明）**:
     `Uses chrome.storage.local solely to save user text drafts locally on the device. Host permission for api.gumroad.com is used only when the user manually activates an optional Pro license key.`
4. 截 2 张你在第 1 步试用插件的清晰截图上传，点击提交审核（通常 2–5 个工作日过审）。

---

## 第 5 步：开启 AI 每日自动获客雷达 + 利润滚雪球

1. 只要你把项目传上了 GitHub，`.github/workflows/daily-radar.yml` 就会**每天早上 9:00（马来西亚时间）自动免费运行**，把 Reddit 上抱怨“写了一半网页刷新全丢了 / 求 Typio 替代品”的最新帖子汇总到 `automation/daily-leads.md`。
2. 你每周只需花 **1 小时** 打开 `automation/daily-leads.md`，挑 3–5 个最相关的帖子，用里面的温和参考话术回复并附上你的 Edge 商店或 Gumroad 链接（不要刷屏，真诚帮忙）。
3. **0 元滚雪球解锁 Chrome 商店**：等收到第一笔 $9（约 RM 40）进账后，拿出其中 **$5（约 RM 22）** 注册 [Chrome Web Store Developer](https://chrome.google.com/webstore/devconsole)，把同一个 `dist/formguard-v1.0.0.zip` 原封不动传上去，从此享受 Edge + Chrome 双商店全球自然搜索被动流量！
