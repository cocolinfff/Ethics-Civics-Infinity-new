# 项目记忆：联合政府模组（Ethics and Civics Infinity）

> **2026-11-29 迁入**：本文是 `.mem/config.md` 的项目知识部分（术语表、上下文资产、动工约定）的完整镜像。
> `.mem/config.md` 保留为游戏外写作插件的运行配置（档位、自动维护区），内容与本文同步；
> **人读、复用、检查一律以本文为准**，发现两处不一致时以本文为准并回写。

---

## 一、术语表

| 术语 | 统一写法 | 禁用写法 | 来源 | 置信度 |
|---|---|---|---|---|
| 整文件覆盖 | 同名同路径文件整文件替换本体 | 把覆盖当成合并 | 4.6 适配报告 §四；本次实测 38 处 | 高 |
| 同 ID 重定义 | 后加载的同名对象块覆盖本体定义 | 把新文件里的重定义当成新增 | 4.6 适配报告 §三；本次实测 2892 处 | 高 |
| 绝对伦理 | `ethic_absolute_*`，8 档，category_value 0/1/2 与 4/5/6 | `ethic_extreme_*`、任意自造档名 | 本体 `common/ethics/00_ethics.txt`；本次实测 | 高 |
| 迭代效果旧名 | `every_owned_species`、`every_system_within_border` | `every_owned_pop_species`、`every_owned_sector`、`every_system_colony` | 4.6 崩溃排查指南；本体 4.6 零命中 | 高 |
| 总督技能静态修正 | `skill_<class>_colony_governor` | `skill_<class>_planet_governor` | 改动大全 §10；本体 `00_static_modifiers.txt` | 高 |
| 巨企 DLC 判定 | `has_megacorp_dlc` / `has_not_megacorp_dlc` | `has_megacorp` / `has_not_megacorp` | 改动大全 §10；本体 4.6 旧键零命中 | 高 |
| 派系内联路径 | `pop_faction_types/demands/outraged` 等 | `pop_faction_types/demand_faction_outraged`、`paragon/global_faction_demands` | 改动大全 §10；本体 4.6 目录结构 | 高 |
| 战争进入钩子 | `on_war_entered`（THIS 国家 / FROM 对方战争领袖） | `on_entering_war` | 改动小结 §9.3；本体 4.6 `00_on_actions.txt` 无旧键 | 高 |
| 目标化变量名 | `变量名@目标`（4.6 新语法） | 当作未定义的 `@脚本变量` 报错 | 改动小结 §7.1；本 mod 实测在用 | 中 |
| 需求列表语义 | 块内裸 `value` 并列即 AND | 把裸 `value` 与 `OR` 当“或” | 适配报告 §三.7 | 高 |
| 绝对伦理档写法 | civic `possible.ethics` 的 `OR`/`NOR` 组里，`value` 一并列入对应轴的 `ethic_absolute_*` | 只列 regular/fanatic 两档、给绝对档另造 tooltip 键 | 用户设定 2026-11-25 | 高 |
| 英文本地化值内引号 | `\"`（ASCII 正反双引号与弯引号 `“”` 统一转义） | 值内裸 `"`、`“`、`”` | 用户设定 2026-11-28；原版 `extreme_frontiers_l_english.yml` 同写法 | 高 |
| 本地化引号规范（全量） | 英文文件值内 `"`/`“`/`”`/`“”` 一律写 `\"`；中英文 `“”` 一律改常规双引号 `“”` | 英文值内裸引号；任意语言保留 `“”` | 用户设定 2026-11-28 | 高 |
| 本地化换行写法 | `\n`（单反斜杠 + n） | `\\n`（双反斜杠 + n） | 用户设定 2026-11-28；本次全目录清零 | 高 |
| 事件类型 | `country_event` / `carrier_event` / `planet_event` / `pop_event` / `fleet_event` / `ship_event` / `system_event` / `observer_event` | `news_event`（4.6 原版零处，用了加载崩） | 2026-11-29 实测崩溃；原版 `events/` 全量检索 | 高 |
| 首都标记效果 | `homeworld = yes`（行星作用域） | `homeworld = this`（报“只接受 yes 或 no”） | 2026-11-29 实测 error.log | 高 |
| 负数脚本变量 | `@变量_neg = -15`，引用 `@变量_neg` | `VALUE = -@变量`（引擎当事件目标解析，报错） | 2026-11-29 实测 error.log | 高 |
| 叛军战争目标 | `wg_plunder`（对任意国家可用） | `wg_independence`（附庸类，新国家用不了） | 原版 `common/war_goals/` 定义比对 | 高 |
| 星球遍历（殖民语义） | `every_owned_colony` / `random_owned_colony` / `any_owned_colony` | `every_owned_planet` / `random_owned_planet` / `any_owned_planet`（需手写 `is_colony = yes` 兜底） | 用户设定 2026-11-29 | 高 |
| 行星遍历（荒芜等非殖民地目标） | `random_planet_within_border` 等行星选择器 | 换成 colony 选择器 | 用户设定 2026-11-29（例外条款） | 高 |
| 概率判定（效果侧） | `random_list = { 20 = { … } 80 = { } }` | `limit = { random < 0.2 }`（4.6 无 `random` trigger，报 cannot find: random） | 2026-11-29 实测 error.log | 高 |
| 建国作用域 | `create_country` 必须在 planet scope（`random_owned_colony` / `every_owned_colony` 内） | 在国家作用域建国（报 requires planet scope，且静默失败） | 2026-11-29 实测 error.log | 高 |
| 抓取新建国家 | `last_created_country = { save_event_target_as = X }` | 外层 `save_event_target_as` 中转（作用域切换失败导致目标为空） | 同期实测 | 高 |
| 建国后改思潮 | `effect = { shift_ethic = ethic_xxx }` | `homeworld = yes` 之类自造效果 | 原版 `00_fallen_empire.txt` 用法 | 高 |
| 领地转移顺序 | 建国成功后再 `set_owner`；用 `if = { exists = event_target:X }` 包住 | 先 `remove_modifier` 后转移（建国失败时主权凭空消失） | 2026-11-29 实测 | 高 |
| 面板状态行切换 | 两条相邻 `success_text` 各带互斥条件（`dead_N value = 0` / `= 1`） | 企图在同一 `success_text` 内做二选一 | 2026-11-29 实战 | 高 |
| 殖民地载体 | `carrier`：殖民地载体二选一 planet / ship（船殖民地＝游牧方舟） | 把 carrier 当事件类型、或当成行星本身 | 4.6 原版 README“colony carrier”+ `carrier_is_type` 28 处 | 高 |
| 殖民状态判定 | `is_colony = yes` | `is_colonized`（原版 0 处） | 4.6 本体实测 533 vs 0 | 高 |
| 行星归属判定 | `is_owned_by = <国家>`、`has_owner` | `is_owned`（0 处）、`has_controller`（0 处） | 4.6 本体实测 | 高 |
| 行星迭代器 | `every_owned_planet` / `every_system_planet` / `every_galaxy_planet` / `every_planet_within_border` | `every_planet`、`random_planet`（均 0 处） | 单词边界实测 | 高 |
| 殖民地类型读改写 | `has_designation`、`colony_type`、`set_colony_type` | `has_colony_type`、`change_colony_type`（均 0 处） | 4.6 本体实测 | 高 |
| 人口规模 | 行星 `pop_amount`、国家 `count_owned_pop_amount` | `num_pops`（0 处）、`count_pop_group`（0 处）、把 `planet_num_pops` 当触发器 | 4.6 本体实测 | 高 |
| 行星修正挂载 | `add_modifier` / `remove_modifier` / `has_planet_modifier` | `add_planet_modifier`、`remove_planet_modifier`（均 0 处） | 4.6 本体实测 | 高 |
| 长句规范 | 单句 25～50 字、2～3 分句；长在段落不在句子（整段 150～260 字） | 单句超 60 字、靠分号串联长句 | 原版 12278 句 + 本模组 1619 句统计 | 高 |
| 事件文体 | 五种择一：政府报告 / 学术报告 / 宗教布道 / 新闻公告 / 行政档案 | 一篇里混用多种文体 | `SKILL.md`（msi-society-event-writer） | 高 |
| 破折号两用 | 行首单个 `—` 做效果列表符；句中 `——` 只做同位语补充 | 句中 `——` 做解释或转折 | 原版实测 + `SKILL.md` | 高 |
| 半文言边界 | 只用于宗教 / 灵性语境；分号密度压到每万字 10 以内 | 公文、新闻用半文言；靠分号串联 | `forceofwill` 实测分号 32.7/万字（原版 1.6） | 高 |

---

## 二、上下文资产

- **版本基线**：Corona Borealis v4.6.0 (3d1a)，游戏目录 `E:\GAME\steamapps\common\Stellaris`。
- **学习文档**：`E:\华章\QQ数据\310501564\FileRecv\群星4.6 Modding改动大全.md`、`群星 4.6 Modding 改动小结.md`、`4.6适配报告.md`。
- **4.6 修复前整份备份**：`E:\Documents\Paradox Interactive\Stellaris\mod_backup_eci_46_20261125`（在 mod 目录之外，不会被启动器加载）。
- **审计中间产物**：`C:\Users\31050\AppData\Local\Temp\eci_audit\`。
- **游戏日志目录**：`E:\Documents\Paradox Interactive\Stellaris\logs`（用户 2026-11-27 授权，可直接读取 error.log / setup.log / game.log）。
- **崩溃目录**：`E:\Documents\Paradox Interactive\Stellaris\crashes\<时间戳>\`（exception.txt 给崩溃地址，meta.yml 给模组快照）。
- **2026-11-25**：完成一轮 4.6 适配，48 个文件改动，语法审计 0 error。
- **2026-11-28**：两个群友定制典范领袖（AM-001 / 苏）获取链建成，代码在 `events/msi_dsai_am001_events.txt`、`events/msi_dsai_su_events.txt`、`common/anomalies/msi_dsai_paragon_anomalies.txt`、`common/archaeological_site_types/msi_dsai_paragon_sites.txt`、`common/scripted_effects/msi_dsai_paragon_effects.txt`、`common/scripted_triggers/msi_dsai_paragon_triggers.txt`、`common/traits/msi_dsai_paragon_traits.txt`、`common/on_actions/msi_dsai_paragon_on_actions.txt`；文本并入 `localisation/{simp_chinese,english}/replace/传奇领袖文本覆盖_l_*.yml`。
- **2026-11-28**：两领袖文本做去 AI 味重写（各 31 个 key），校验 0 格式错误、`\\n` 0 处、`\"` 79 处。
- **2026-11-28**：两获取链时机调整为开局 10~30 年（AM-001）与开局 20 年（苏，境内荒芜行星，无则每 5 年重试）。
- **2026-11-29**：联合政府面板系统完成度——八成员国、四档满意度、轮值主席（受活动议席约束）、利益让渡、制裁、思潮改革、移交星球主权（面板选星球 → 选成员国）、叛乱与解体、已消亡状态、逐国被拉拢/被制裁修正、满意度年度回升。
- **2026-11-29**：加载期崩溃排查结论见 `docs/msi_dsai_modding_skills.md` 第 12、13 节。
- **2026-11-29**：事件文本写作规范见 `docs/msi_dsai_news_writing_notes.md`（通讯社消息体：电头、导语、引语、记者现场、未完成收尾）。
- **2026-11-29**：`docs/学习笔记/04_原版planet与colony用法.md` 完成（763 行 / 12 章）——planet / colony / carrier 三层关系、迭代器与触发器全表、“原版 0 处”易错名对照、colony_type 选择机制与 `@stickiness`、自动化三目录、殖民 on_action 钩子、5 个可抄模板。
- **2026-11-29**：同上笔记第五章扩充为 `carrier_event` 专项比对——定义 1115 : 14、调用 774 : 1；`planet_event` 14 个定义全 `hide_window` 无窗口能力；`pre_triggers` 实测只有 `carrier_event`（208）与 `country_event`（3）在用；三类事件字段对照表；载体边界实测含恒星（`nomads.4500`）。
- **2026-11-29**：`docs/学习笔记/05_长句文本风格与行文规范.md` 完成（317 行 / 12 章）——原版 vs 本模组句法基线（原版平均 30.1 字、60+ 字占 3.6%；模组 41～45 字、占 14～21%）、长句三条结构公式、SKILL 五种文体、长句骨架七条、禁用清单与实测命中率、破折号两用、半文言适用边界、四组改写对照、12 条自检。

---

## 三、动工前必读清单（用户设定，2026-11-29）

**每一条 mod 制作任务开工前，必须先读一遍 `docs/msi_dsai_modding_skills.md`，并按下列顺序过一遍：**

1. **读技能包**：`docs/msi_dsai_modding_skills.md`（13 节 + 本文件）。
2. **核对红线**：第 12 节的五条语法红线（事件类型、引用存在性、`homeworld`、负数变量、`create_country` 写法）。
3. **核对术语**：本文件第一节术语表，尤其禁用写法一列。
4. **改动前审计**：先跑一次 `stellaris_mod_audit` 拿基线，改完再跑一次比对。
5. **改动后五重校验**：括号平衡、函数清单、上下文、乱码扫描、审计（技能包第 2 节）。
6. **涉及本地化**：写文件后必须用 read 工具复核编码与引号，中文一律经 UTF-8 文本文件写入，不在脚本里写中文字面量。
7. **涉及新事件**：只允许 `country_event` / `carrier_event` / `planet_event` 等既有类型；新增事件必须同时在本地化补齐 title / desc / 每个 option 的 name。
8. **涉及新效果调用**：先确认被调用的 scripted effect / 事件存在，再写调用；停用测试时引用方必须一起停。
9. **汇报格式**：改完列出“改了什么 / 校验结果 / 待用户验证的动作”。

**违反上述任意一条（例如用了 `news_event`、写了 `-@变量`、引用了不存在的事件），按事故处理：先回滚，再按第 13 节二分法定位。**
