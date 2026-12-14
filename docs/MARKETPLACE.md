# 上架清单

上架目标：[awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin)（dsh-market 的目录来源）。

## 已准备

- GitHub 仓库：`https://github.com/DanMo661/dsh-tps-aurora`，公开，根 `package.json` 同时声明 `dsh.bundle.patch` 与 `dsh.client`，可直接走 GitHub 源安装。
- 商店图标：`assets/icon-180.png`（180×180 PNG，来自仓库的 `icon.svg`）。
- 商店截图：`screenshots.json` 指向 `assets/screenshot-1.png`（1600×900 实机拼图）、`assets/screenshot-2.png`（334 tok/s 极光档实拍）、`assets/screenshot-3.png`（269 tok/s 紫档实拍）、`assets/screenshot-4.png`（compact + 上下文黄色档实拍，保留总 token）。四张都只用真实运行截图素材。
- 目录投稿条目：`marketplace/DanMo661__dsh-tps-aurora.yml`，与 awesome-dsh-plugin 要求的 `data/plugins/<owner>__<repo>.yml` 内容一致，分类 `ui`。
- 插件详情页和 README 都有截图、阈值、花费口径与已知限制。

## 还差什么

awesome-dsh-plugin 的投稿 CI 要求仓库**创建满 1 天**；不要用提交空 commit 或改时间的方式绕过。GitHub 返回的仓库创建时间是 `2026-12-14T14:20:00Z`，最早可提 PR 的时间是 `2026-12-15T14:20:00Z`（北京时间 12-15 22:20，东京时间 23:20）。满 24 小时后：

1. fork `awesome-dsh-plugin/awesome-dsh-plugin`。
2. 在 `data/plugins/DanMo661__dsh-tps-aurora.yml` 放上本仓库 `marketplace/DanMo661__dsh-tps-aurora.yml` 的内容（只加这一个文件，不改生成的 README）。
3. 开 PR；不需要在客户端 PR 里放截图，下一次夜间构建会读取本仓库的 `screenshots.json` 和 `icon`。

没有 npm 凭据，所以本次不发布 npm；`dsh.bundle` + `dsh.client` 已足够从 GitHub 安装。如果之后要发 npm，再把 `private` 改为 `false` 并登录发布。

## 待确认

- 仓库满 24 小时后提交 PR；
- 如果维护者要求修改描述、分类或截图，只改本仓库和对应条目。
