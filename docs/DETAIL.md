# 极光 TPS · 说明

输入框下方的两枚原生统计胶囊被替换为带色阶的 TPS 与缓存命中，并在 TPS 旁多出一枚本会话估算花费徽章。

## 读数

- **TPS**：`sessionStats.decodeTokens ÷ (sessionStats.decodeMs / 1000)`，整条会话口径。按显示出来的四舍五入整数判档：<70 红，≥70 黄，≥120 绿，≥180 蓝，≥250 紫，>300 极光。
- **极光**：>300 tok/s 时出现流动渐变、柔光、三颗星屑；从非极光档跨入时加一圈扩散光环。系统开启「减少动态效果」时关闭动画。
- **缓存命中**：`cacheReadTokens ÷ (uncachedInputTokens + cacheReadTokens + cacheWriteTokens)`，按一位小数的显示值判档：≥95% 绿，≥85% 黄，其余红。
- **本会话花费**：`tokenUsage` 的四个桶按模型单价估算。取 `modelSelection.lastUsed`（尚无请求时回退 `next`）。
  - DeepSeek 用官方人民币价目（元/百万 token）：`deepseek-flash` 空闲 1 / 0.02 / 4，`deepseek-v4-pro` 空闲 4.5 / 0.15 / 13.5（未命中输入 / 缓存命中 / 输出）。官方 UTC 周一至周五 01–04、06–10 时段翻倍（未处理中国法定节假日）。
  - 其他内置模型用 models.dev 美元价 × 7.2 折算；未列出的模型显示 `≈ —`。
  - 金额始终是**估算**：整条会话只用一个最近模型单价，不按轮分模型、不按请求拆分时段。实际以官方账单为准。悬浮徽章可看到价目与模型。

## 实现

- 客户端 bundle 通过 `ctx.slots.register` 覆盖 `conversation.composer.dock` 的 `activity`（order 0）与 `usage`（order 1），id/order 与原生条目一致，并显式使用 `priority: -1`（priority 越低越优先渲染）越过原生 priority 0 的同格条目。
- 只读公开 Session 投影：`sessionStats`、`tokenUsage`、`modelSelection`。
- CSS 注入与 locale 字典注册都在 `ctx.effect` 中完成；样式同时带 `body[data-ds-dark-theme]` 覆盖。
- Host 半边 `index.js` 为空 `apply`，不新增 Host 服务。
