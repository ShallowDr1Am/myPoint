---
title: 多品牌主题架构
summary: 从 seed token 到 map token，为多条业务线建立一套可推导、可切换、可维护的 Ant Design 视觉系统。
year: 2026
tags: [Ant Design, Design Tokens, Theming]
coverStyle: dark
order: 1
draft: false
---

> 这是一篇占位案例，用真实结构承载后续内容。接下来每周会补一节。

## 约束

- 四条业务线共用一套组件库，但品牌色、圆角、字号尺度各不相同。
- 主题切换必须**运行时可切换**，不能为每个品牌单独打一个包。
- 设计师给的色板只有 1 个主色 + 几个语义色，其余色阶需要**程序推导**，不能手填。

## 关键决策

### 1. 用 seed → map 两层 token，而不是把品牌色散落到组件里

```ts
// 只暴露 seed，其余全部由算法推导
theme.token({
  colorPrimary: seed.brand,
  borderRadius: seed.radius,
  fontSize: seed.fontSize,
})
```

- ✅ 组件里永远只用 `token.colorPrimary`，不知道品牌的存在
- ✅ 换品牌 = 换一个 seed 对象
- ❌ 被淘汰的方案：每个品牌一份 Less 变量文件——四份文件四处漂移，无法保证一致

### 2. 用 OKLCH 推导色阶，而不是 HSL

HSL 的"同亮度"在视觉上并不等亮：黄色刺眼、蓝色发暗。OKLCH 的 L 通道是感知均匀的，推导出来的 10 阶色阶在四条业务线上都"看起来一样重"。

## 结果

| 指标 | 改造前 | 改造后 |
| --- | --- | --- |
| 新品牌接入 | 3 天（手填 60+ 变量） | 0.5 天（填 seed） |
| 主题相关 bug / 季度 | 7 | 1 |
| 组件内硬编码颜色 | 140+ 处 | 0 |

## 下一步

- 把 token 推导逻辑做成一个可交互的 React Island 嵌进这一页
- 补 Before / After 对比图
