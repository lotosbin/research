# 03 · 对远景的改进实践（索引）

> 规则：研究目录只留索引，正文放进对应项目自己的 spec。
> 本文把「这场工作坊 → 我们该怎么改」逐条对上；正文落点见每条末尾。

## 一句话

这场工作坊和我们的 `agent-delivery-contract` skill 同源（都是 Lauren Tan 的方法），
但它把三件我们**还没做**的事说透了：**属性测试 / 模糊测试、散文税、可观测性即触发器**。

## 对照表

| 工作坊的论点 | 我们的现状 | 缺口 / 行动 |
|---|---|---|
| 别自动化糟糕的闭环（03:04） | `agent-delivery-contract` 已写「内循环健康四条」 | 无缺口 |
| trust, but verify（证据包） | skill 已有「交付五项证据包 + 五步验收」 | 无缺口 |
| 把规则搬进 lint / 断言 / 结构 | skill 已有「纠错三阶递进」；check-all 31 套件 | 无缺口 |
| **验证要上规模：fuzzing + 属性测试**（09:52） | 现有 check-*.js 全是「例子断言」（固定输入） | **缺口 1 → 已落 spec**：`gamer/game/jiuzhou-wxgame/docs/specs/property-testing-20261219.md` |
| **散文（规则/skill/AGENTS.md）很贵**（13:38） | SKILL.md / AGENTS.md 越写越多，从没算过每条值不值 | **缺口 2**：做一次散文清点（见下） |
| **可观测性 = 触发器**（21:08） | 有每小时 SOP 巡检；没有「业务指标异常 → 起 agent」 | **缺口 3**：后台登录态恢复后再做，现在做不了 |
| 先做产品，别建工厂（26:10） | `company-vision.md` 的决策五闸、90 天只认四个数 | 一致，无需改动 |

## 缺口 1 · 属性测试（已落五色玉匣 spec）

五色玉匣的背包 / 战斗 / 灵都是**纯函数模型**（`model.js` / `combat.js` / `spirit.js`），
加一份 `scripts/check-property.js` 成本最低：

- 随机生成 1 万条操作序列（tap / harvest / mergeBy / recycle / buy / upgrade …）
- 断言不变量：`qi >= 0`、`stamina ∈ [0, STAMINA_MAX]`、格子数 ≤ `capacityOf(g)`、
  掉落物品 id 都在 content 里、任意序列不抛异常
- 纳入 `scripts/check-all.js`

正文：`/Volumes/StorageMacMini/liubinbin/Yuanjingtech/gamer/game/jiuzhou-wxgame/docs/specs/property-testing-20261219.md`
（索引软链：`game/spec/wxgame/core/property-testing-20261219.md`）

## 缺口 2 · 散文税清点（待做，0.5h）

照她的做法：把 `agent-delivery-contract/SKILL.md`、`AGENTS.md`、`sop/*.prose` 里每一条规则分三类——

1. 能被机器检查 → 搬进 check 脚本，删掉这句话；
2. 只是复述代码/类型 → 删；
3. 真的只能靠判断 → 留，但要短。

验收：输出一份清单（条数 / 每条的“保留-改检查-删”判断），删掉的那部分 diff 可见。

## 缺口 3 · 可观测性（现在做不了）

SOP 巡检在跑，但**业务指标**（小程序 DAU / 广告收入 / 公众号阅读）拿不到（后台登录态过期）。
等登录态恢复，再谈「指标阈值 → 触发 agent」。

## 明确不做

- 不再收藏「软件工厂」课程 / 工具：这场 30 分钟已经是完整版。
- 不上 pstack（Cursor / Claude Code 插件）——我们用的是 Alma + herdr，不换工具。
- 不在产品还没用户的时候谈「建工厂」。
