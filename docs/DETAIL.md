# 极光 TPS · 说明

输入框下方的状态条统一成同一套圆角胶囊：带色阶的 TPS、带色阶的缓存命中、本会话估算花费、轮次/步骤、总 token 和上下文占用。

## 读数

- **TPS**：最近 20 个已完成采样的 token 加权解码速率：`decodeTokens ÷ (decodeMs / 1000)`。采样由 `sessionStats` 累计 `decodeTokens` / `decodeMs` 的增长量折叠而来，不受分页或上下文压缩影响；每条采样带自己的 `steps` 增量，窗口和单个会话绑定。悬浮同时给 `sessionStats` 的全程平均。按显示出来的四舍五入整数判档：<70 红，≥70 黄，≥120 绿，≥180 蓝，≥250 紫，>300 极光。
- **极光**：>300 tok/s 时出现流动渐变、柔光、三颗星屑；从非极光档跨入时加一圈扩散光环。背景图宽 200%，位置从 0% 走到 200% 正好回到同色首尾，循环无缝。系统开启「减少动态效果」时关闭动画。
- **缓存命中**：`cacheReadTokens ÷ (uncachedInputTokens + cacheReadTokens + cacheWriteTokens)`，按一位小数的显示值判档：≥95% 绿，≥85% 黄，其余红。
- **轮次/步骤、总 token**：中性软胶囊；hover 可看轮次/步骤统计口径、输入/输出/缓存命中的 token 明细。compact 模式只收起轮次/步数，总 token 保留。
- **上下文占用**：仍是原生 ContextMeter 的按钮，点击展开原生气泡；样式换成同款胶囊，按占用率上色：≤50% 绿，>50% 且 <70% 黄，≥70% 红（红档轻脉冲）。compact 下保留。
- **compact / detailed**：读取 `ui-chat` 的 `performanceUsage` 配置并订阅变更。detailed 全套显示；compact 收起轮次/步数，保留 TPS、本会话花费、总 token、缓存命中与上下文。
- **本会话花费**：`tokenUsage` 的四个桶按模型单价估算。取 `modelSelection.lastUsed`（尚无请求时回退 `next`）。
  - DeepSeek 用官方人民币价目（元/百万 token）：`deepseek-flash` 空闲 1 / 0.02 / 4，`deepseek-v4-pro` 空闲 4.5 / 0.15 / 13.5（未命中输入 / 缓存命中 / 输出）。官方 UTC 周一至周五 01–04、06–10 时段翻倍（未处理中国法定节假日）。
  - 其他内置模型用 models.dev 美元价 × 7.2 折算；未列出的模型显示 `≈ —`。
  - 金额始终是**估算**：整条会话只用一个最近模型单价，不按轮分模型、不按请求拆分时段。实际以官方账单为准。悬浮徽章可看到价目与模型。

## 实现

- 客户端 bundle 通过 `ctx.slots.register` 覆盖 `conversation.composer.dock` 的 `activity`（order 0）与 `usage`（order 1），id/order 与原生条目一致，并显式使用 `priority: -1`（priority 越低越优先渲染）越过原生 priority 0 的同格条目。
- 只读公开 Session 投影：`sessionStats`、`tokenUsage`、`modelSelection`、`contextPressure`；并从 `configForms` 的 `ui-chat` 读取 `performanceUsage` 的实时值。近期 TPS 的采样保存在 per-session 的 `localStorage`（`dsh-tps-aurora:rolling:v1:<sessionId>`），刷新后可延续；首次使用且无采样时回退 `sessionStats` 全程平均。
- CSS 注入与 locale 字典注册都在 `ctx.effect` 中完成；样式同时带 `body[data-ds-dark-theme]` 覆盖。
- Host 半边 `index.js` 为空 `apply`，不新增 Host 服务。
