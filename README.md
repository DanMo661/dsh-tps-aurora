# 极光 TPS（dsh-tps-aurora）

给 DeepSeek Harness 输入框下方的状态条换一套「仪表」：
带色阶的 TPS、带色阶的缓存命中率，以及一枚贴着 TPS 的本会话花费徽章。
轮次/步骤、总 token、上下文占用也统一成同一套圆角胶囊。
超过 300 tok/s 时，TPS 徽章会变成流动的极光并冒出星屑。

![极光 TPS 实机效果](assets/screenshot-1.png)

*封面里的两条状态条分别截自运行中的 DSH：334 tok/s 的极光档与 269 tok/s 的紫档。`screenshots.json` 指向四张图，dsh-market 的详情轮播会读取它们。*

仓库：<https://github.com/DanMo661/dsh-tps-aurora> · 版本 0.1.0

## 它做了什么

- 通过公开的 `conversation.composer.dock` slot 替换原生 `activity` / `usage` 两格（同 id、同 order，显式 `priority: -1` 压过原生的 0），不改聊天正文，也不靠 DOM 选择器硬改文字。
- TPS 是**最近 20 个已完成采样**的 token 加权解码速率：`decodeTokens ÷ (decodeMs / 1000)`，所以 100 轮以后也不会被旧历史拖住；悬浮提示里同时给出 `sessionStats` 的全会话平均，首次安装/清空缓存还没有采样时先回退全程。
- 缓存命中取 `tokenUsage` 投影：`cacheReadTokens ÷ (uncachedInputTokens + cacheReadTokens + cacheWriteTokens)`。
- 本会话花费取 `tokenUsage` 与最近一次请求的 `modelSelection.lastUsed`，按模型单价估算；金额前带 `≈`，悬浮可看所用单价与计费口径。
- 轮次/步骤与总 token 是中性软胶囊（hover 有统计说明）；原生上下文占用控制保留点击展开明细，套上同款胶囊外壳并按占用率上色。
- 中文和英文文案都走客户端 locale 服务；明暗主题各有一套颜色变量。极光渐变在 200% 背景宽度上走完整的一周，首尾色标相同，循环处不重播。

## 色阶

TPS 按显示出来的数字（四舍五入到整数）从高到低判档：

| TPS | 效果 |
|---:|---|
| > 300 | 极光渐变 + 柔光 + 三颗闪烁星屑；首次越线有一圈扩散光环 |
| ≥ 250 | 紫色 |
| ≥ 180 | 蓝色 |
| ≥ 120 | 绿色 |
| ≥ 70 | 黄色 |
| < 70 | 红色 |

缓存命中按 `tokenUsage` 算出的一位小数百分比判档：

| 缓存命中 | 颜色 |
|---:|---|
| ≥ 95% | 绿色 |
| ≥ 85% 且 < 95% | 黄色 |
| < 85% | 红色 |

上下文占用沿用原生 ContextMeter 的口径（`projectedTokens ?? pressureTokens` ÷ `contextWindow`，四舍五入百分比）：≤50% 绿，>50% 且 <70% 黄，≥70% 红；红色档的胶囊外圈会轻轻脉冲提醒。阈值在 `client.js` 顶部的 `CONTEXT_WARN_PERCENT` / `CONTEXT_DANGER_PERCENT`。

## 简洁 / 详细

跟随原生 `ui-chat.performanceUsage` 设置，并实时响应切换：

- **detailed**：轮次/步数 + TPS + 本会话花费 + 总 token + 缓存命中 + 上下文，全套显示。
- **compact**：收起轮次/步数；保留 TPS、本会话花费、总 token、缓存命中与上下文。总 token 留存——它和花费、缓存一起把这一会话的成本/收益讲完整，不算噪声。

![compact 实拍：268 tok/s · 本会话 ≈¥2.58 · 76.4M tok · 缓存命中 99.5% · 上下文 51%（黄）](assets/screenshot-4.png)

## TPS 的窗口

TPS 的近期窗口不读被分页或上下文压缩裁掉的 Chat 节点。它盯住 `sessionStats` 的累计 `decodeTokens` / `decodeMs`：每次这两个数增加，就把增量记成一条 `{tokens, ms, steps}` 采样，只保留最新 20 条，再把它们分别求和相除。它不是最近 20 轮的平均值，也不是整会话平均。

这样一条 100 轮的会话里，新产出的几步仍然会明显改变读数；悬浮的 `全程平均` 才是从会话开头累计的值。采样存在 per-session 的 `localStorage` 里，刷新页面后可接着用；首次安装、清空缓存或刚把插件装进一个老会话时，在第一条新采样出现前显示的是全程平均。

## 花费口径（估算）

- DeepSeek 模型：按 [DeepSeek 官方定价页](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/) 的人民币价（元 / 百万 token）计。空闲/高峰按 UTC 周一至周五的官方时段判断，高峰价翻倍；**未处理中国法定节假日**。
- 其他已在价目里的模型（GLM、MiMo 等）：按 models.dev 的美元挂牌价乘固定汇率 `$1 ≈ ¥7.2` 折算。
- 价目是内置在 `client.js` 的 `PRICES` 表里的静态快照。价格调整后需要改表。
- **估算模型只有一个**：一整条会话的 token 都按最近一次请求的模型单价计算。若会话中途换过模型，或横跨高峰/空闲时段，数字只是近似，不代表官方账单；当前模型没有价目时显示 `≈ —`。
- 上下文压缩不会丢失旧 token，因为 `tokenUsage` 本身就是整条会话的累计投影。

## 安装 / 重新加载

在 DSH 的插件页走「添加插件 → 本地目录路径」即可；在具备 `plugin_manager` 工具的环境里也可以用 `install_bundle` 指向本目录。更新本地文件后，在插件页把这一行开关重新提交（或调用 `set_plugin`）即可触发 HMR，不需要重启 DSH。

依赖只在 DSH 0.3.0-rc.2 桌面端验证过。它是一个纯客户端 bundle：Host 半边的 `index.js` 只有空 `apply`，配置入口不需要额外依赖。

上架材料（`screenshots.json`、180px 商店图标、awesome-dsh-plugin 条目）已备好；目录要求仓库创建满 24 小时后才能提 PR，进度见 [`docs/MARKETPLACE.md`](docs/MARKETPLACE.md)。

## 验证

```powershell
node tests/logic.test.mjs
```

覆盖 TPS 色阶边界（69/70、119/120、179/180、249/250、300→>300）、缓存命中阈值、上下文 50/70 阈值、最近 20 个采样的 TPS 窗口、别名归一、花费计算和峰谷判断。

## 已知限制

- 第一版不保留原生统计胶囊的点击弹窗；信息与口径放在胶囊的悬浮提示里。
- 没有给未知模型抓取实时价格；价目表是内置静态数据。
