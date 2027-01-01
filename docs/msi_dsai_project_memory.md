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
| 事件同 ID 覆盖 | **事件按文件名排序，靠前的文件覆盖靠后的**（前盖后）；覆盖原版事件须用 `0000_` / `!!!!!!!_` 等排前前缀 | 按"后加载覆盖前"处理，覆盖文件排在 `forceofwill_events.txt` 之后就完全不生效 | 用户设定 2026-12-04；实建 `events/0000_msi_dsai_forceofwill_events_overwrite.txt` | 高 |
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
| 理念文本三层 | `civic_xxx_desc`（社会性格）+ `civic_tooltip_xxx_effects`（机制）+ 自动 modifier tooltip | 把修正数值手写进 effects（会重复显示） | 原版 124 条 desc 实测 + AGENTS.md | 高 |
| 理念 desc 长度 | 35～55 字、1～2 句，骨架「这个 XX + 信奉什么 + 什么结果」 | 超 60 字、混机制名、第二人称「你」 | 原版均值 35.2 字、本模组 47.8 字 | 高 |
| 理念概念链接 | desc 开头 `['concept_xxx']`（本模组 42% 在用） | 塞在句中、key 未定义 | 本模组实测 172/406；原版 0 条，属自创写法 | 中 |
| 理念 effects 条目 | 1～4 条，顺序「限制 → 收益 → 代价」 | 超过 6 条、合并成一句 | 原版均 1.7 条、本模组 2.5 条 | 高 |
| 理念文本四层（取代上条「三层」） | 名字 / 描述 / 效果行（`civic_tooltip_*_effects`）/ 前置条件行 | 只记三层、把【修正】写进效果行 | 07 全量口径 984 键实测 | 高 |
| 理念并句 | 一段 desc 写两句（原版 40% 两句、34% 一句） | 用逗号把两句粘成一句（模组 74% 一句成段） | 07 实测 264 段 vs 371 段 | 高 |
| 理念 desc 长度口径 | 均长 45.8 字（原版）/ 50.6（模组），写作区间 35～55 | 超 60 字 | 07 全量 264 段；06 的单文件口径 35.2 字已作废 | 高 |
| 概念标签适用范围 | 只给六类理念：主题理念 / 政治结构 / 次主题理念 / 国民文化 / 宗教教义 / 独特技术 | 企业理念、格式塔理念、原版覆盖版也硬挂 | 用户设定 2026-11-30；实测 172/406 挂、234 不挂 | 高 |
| demand 的 potential 语义 | 决定该条诉求是否出现在派系界面；同 title 的多条 demand 不会自动合并 | 以为同 title 的几个 demand 只显示一条 | 原版 `common/pop_faction_types/99_documentation.txt` 第 83 行；原版 14 个派系文件同 faction 内同 title 重复 0 组 | 高 |
| 派系诉求档位互斥 | 同一派系内同 title 的多条 demand，potential 必须两两互斥；低档用 `NOT = { 高档条件 }` 排除 | 同 title 多条 demand 的 potential 重叠（界面并列显示同一诉求的多个数值档） | 本次实测 `common/pop_faction_types/00_{isolationist,revolutionary,socialists,competitors,pioneer,totalitarian}.txt` | 高 |
| 领袖职业肖像背景 | `paragon_background_selector = "paragon_background_selector"`，4.6 起四个基础职业都写 | 省略该字段（领袖背景肖像不显示） | 原版 `common/leader_classes/00_base_classes.txt`；README 第 47 行；资产在 `gfx/portraits/asset_selectors/paragon_backgrounds.txt` | 高 |
| AI 领袖岗位位置类型 | `ai_location_weight` 的 From 为 colony / ship / galactic_community / federation / ideology；4.6 原版判定用 `is_scope_type = colony` | `is_scope_type = planet`（4.6 殖民地 scope 判定不命中） | 原版 4.6 README 第 132～137 行；原版 `00_base_classes.txt` | 高 |
| 领袖背景权重 | 4.6 起写在 pop category / job 上的 `leader_background_weight`、`leader_background_class_weight`、`leader_background_ethic_weight` | 继续在 ethic / civic / leader class 里写 `leader_background_job_weight`（仍加载，文档标注应避免） | Patch 4.6 Modding 段；原版 README 第 144、290 行 | 高 |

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
- **2026-11-30**：`docs/学习笔记/06_国民理念文本写法.md` 完成（231 行 / 8 章）——理念文本三层结构、desc 骨架与人称、概念链接写法（本模组 42% / 原版 0）、effects 抬头与条目数（原版 1.7 / 模组 2.5）、概念页四段组装、12 条自检。
- **2026-11-30**：`docs/学习笔记/08_国民理念文本写法整合.md` 完成（711 行 / 15 章）——整合 06（速览版）与 07（原版对照版），**以本篇为唯一权威**；数据基线采 07 全量口径（原版 984 键 / 323 个 desc / 去别名后 264 段 442 句），补入 06 独有内容（概念页四段组装、效果行排序、三个短样本）。06、07 保留为原始素材。
- **2026-11-30 变更**：按用户要求删除原两稿（`06_国民理念文本写法.md`、`07_国民理念文本写法.md`），整合稿 `08_国民理念文本写法整合.md` **重编码为 `07_国民理念文本写法.md`**，成为唯一权威版本（706 行 / 15 章）。上文指向 06 与 08 的记录为历史留痕，文件已不存在；现目录为 00～05、06_领袖事件文本格式、07_国民理念文本写法。
- **2026-11-29**：莉莉丝·米娅三十年后续事件建成——`events/msi_dsai_lilith_gift_events.txt`（namespace `msi_dsai_lilith`，`.1` 定时检查领袖 flag `lilith_mia`、`.2` 赠舰）、`common/global_ship_designs/msi_dsai_paragon_designs.txt`（`NAME_Avatar`，`ship_size = large_ship_fallen_empire`，照抄 `NAME_Beta` 配置）。挂钩在用户手写 `events/lilith_mia_events.txt` 的 `lilith_mia.15` 两个 option（HIRE / DISMISS）里，各加 `set_leader_flag = lilith_mia` 与 `country_event = { id = lilith_mia.16 days = 10800 }`。因 `large_ship_fallen_empire` 是 `is_designable = no`，用 `create_ship = { design = NAME_Avatar }` 直接引用全局设计，不经 `create_ship_design`。本地化并入两个 `传奇领袖文本覆盖_l_*.yml`（各 315 key）。
- **2026-11-29（更正上一条）**：莉莉丝赠礼改为 `years = 30` 计时（原 `days = 10800`，`country_event` 调用支持 `years` 参数，原版 `infernals.2531` 等有先例）；舰船改引用原版全局设计 `NAME_Eternal`（`ship_size = massive_ship_fallen_empire`），自建设计文件 `common/global_ship_designs/msi_dsai_paragon_designs.txt` 已删除；本地化移除 `NAME_Avatar`（各 314 key），事件文本改为“永恒”/“the Eternal”。
- **2026-11-29**：计时单位约定——用户说“经过 xx 年”用 `years = xx`，说“经过 xx 日/天”用 `days = xx`，不跨单位换算；规则已写入 `~/.dsh/AGENTS.md`「事件计时的单位按用户说法走」。
- **2026-11-29**：`lilith_mia.17` 按原版典范领袖事件风格重写（样本：`paragon.30` 凝望者、`paragon.31` 飞船）——标题改具象名词「永恒」；desc 改为先叙述发现再引对话；引语缩短；删掉煽情句。改 5 个 key（name/desc/a/b/b.response），中英同步，两文件各 314 key。
- **2026-11-29**：`lilith_mia.17` 二次重写并调整事件格式——`lilith_mia.16` 保存领袖实时引用 `msi_dsai_lilith_leader`；`.2` 加 `trigger = { exists = event_target:msi_dsai_lilith_leader }`、`picture_event_data`（portrait + `room = ethic_spaceship_room`）、`immediate` 设 `gift_shown`；选项 a 加 `custom_tooltip`（`.a.tooltip`，引用 `$NAME_Eternal$`）。标题改「交付 / Handover」。两文件各 315 key。
- **2026-11-29**：按当前中文重译 `lilith_mia.17` 英文 6 个 key（name/desc/a/a.tooltip/b/b.response）——英文标题 Handover，装备词用 energy lances / disruptors / dark matter deflectors；英文文件 315 key、`\\n` 0、`\"` 89。
- **2026-11-29**：用户手改了中文版 `lilith_mia.17`（星港海关恐慌、入港请求、学生旗舰等新内容），英文按新版重译：desc 三段改为海关恐慌 + 入港请求 + 台词；b 改为 “What is this ship?”；b.response 补上“教廷最先进主力舰、舰队长是她的学生、留下旗舰”一段。英文文件 315 key、`\\n` 0、`\"` 85。
- **2026-11-29**：分析本模组手写领袖事件格式（样本 `lilith_mia.15`、`ethic_paragon.51000`、`ethic_easter.3`）——对话正文不加引号；动作/神态用 `§H...§!` 包裹并独立成段（前后 `\n\n`）；`catch_phrase` 是例外，仍用中文引号。据此去掉 AM-001 与苏共 12 个对话类 key 的引号（中文 `“”`、英文 `\"`），两文件各 315 key、`\\n` 0。
- **2026-11-29**：`docs/学习笔记/06_领袖事件文本格式.md` 完成——手写样本 163 key 实测：56 个 desc/response 中 8 个含中文引号且全为术语强调、23 个用 `§H`、7 个 catch_phrase 中 6 个带引号；记录三类段落结构、颜色码分工、段落节奏、与原版 paragon 的差异、7 条自检清单、AM-001/苏 12 key 改写前后对照。
- **2026-11-29**：`msi_dsai_am001.11` 改为第三人称报告体——标题“接触报告 / Contact Report”，主体由“我们”换成“调查组”，按“报告抬头 → 目标位置与外形 → 接驳与首次通讯 → 自述记录 → 承认异常现象 → 调查组建议”组织；台词按用户手写版原样保留，作通讯记录引出；选项改为“安排一次面谈 / 要求提供证据”。4 个 key，中英同步，两文件仍各 315 key。
- **2026-11-29**：按用户手改后的中文重译 `msi_dsai_am001.12` 全部 10 个 key——关键差异：处理速度“四亿倍”译 four hundred million times（旧译 forty thousand 有误）；desc 开头改 “Forget it.”；a.response 补“Do you really not remember?”与“The frequency was terrifying, you know?”；c.response 精简为三句。英文 315 key、`\\n` 0。
- **2026-11-29**：`msi_dsai_su.10` 加人类物种差分文本——事件 desc 拆成两个 triggered 块（`owner = { is_human_species = yes }` → 新 key `msi_dsai_su.10.desc.human`；其余走原 `msi_dsai_su.10.desc`）。差分内容：人类帝国辨认出墙上字是字迹模糊的中文，测年结果比人类文明最早记录更早。两文件各 316 key。
- **2026-11-29**：`msi_dsai_su.11` 同样加人类差分——新 key `msi_dsai_su.11.desc.human`：人类帝国认出休眠舱按人类身形制造、舱门内侧有中文“请按时醒来”、舱壁测年比人类文明更早。同时英文主文本按用户手改后的中文同步（name → Ancient Stasis Pod、desc 重译、a → Bring her back.）。两文件各 317 key。
- **2026-11-29**：`msi_dsai_su.12.desc` 的占位“科学官xxx”改为 `科学官[leader.GetName]`，英文 `Science Officer [leader.GetName]`；写法取自原版考古事件 `arcsite.2000`（fleet_event 中 `leader` 即执行考古任务的科研船领袖）。英文 name/desc 同时按当前中文同步（name → Myriad Years）。两文件各 317 key。
- **2026-11-29**：`msi_dsai_su.13.desc` 按手写风格重写（笔记 06 三条：对话无引号、`§H` 动作独立成段、短句）——加冷气涌出与“看手→抬眼”的动作细节，第二节 `§H` 写“她把这几句话重复了三遍”，收尾沿用留白式短句。英文同步；b 选项改为 Take the data and let her return to stasis.。两文件各 317 key。
- **2026-11-29（用户规则修正）**：**密集分段 + `§H` 动作神态只用于领袖对话事件**（招募窗口、与领袖面谈，如 `lilith_mia.15`、`msi_dsai_am001.12`）；考古阶段、异常、遭遇等普通事件按常规写：2～3 段、叙述连贯、`§H` 0～1 处、台词以转述或短引为主。已据此把 `msi_dsai_su.13.desc` 从 9 段收敛为 3 段；`docs/学习笔记/06_领袖事件文本格式.md` 第五节改为类型对照表，自检清单增至 8 条（首条即判断事件类型）。
- **2026-11-29**：按当前中文重译 `msi_dsai_su.10` 全部 4 个 key（name/desc/desc.human/a），英文同步改为 2～3 段普通事件写法，去掉旧的 `§H` 动作段；human 差分同步（认出中文、字迹模糊、测年更早）。两文件各 317 key。
- **2026-11-29**：按当前中文重译 `msi_dsai_su.11.desc.human`——用户已把中文差分简化为“与主文本同结构、只把雌性哺乳动物换成人类女性”，英文旧版仍带“舱体按人类身形/请按时醒来/测年”三段，已删掉并按新中文重译。两文件各 317 key。
- **2026-12-14**：修复莉莉丝赠舰不能合并舰队。根因：`NAME_Eternal` 是原版堕落帝国专用设计（`is_special_buildable = yes`、`allow_buildable_trigger = is_fallen_empire_spiritualist`），玩家国家名下没有该设计，合并舰队要重建编成时设计不合法。修法（`events/lilith_mia_events.txt` 的 `lilith_mia.17` 选项 a）：先 `add_global_ship_design = "NAME_Eternal"`（原版 `02_machine_age_effects.txt:2415` 堕落帝国觉醒同款），再 `create_fleet`；settings 补 `can_change_composition = yes`（参照 `crisis_events_1.txt:4016` 给玩家的增殖舰队）与 `uses_naval_capacity = no`（照 Shard 龙等原版赠舰惯例）。备注：若仍不能合并，下一层原因是 `massive_ship_fallen_empire` 的 `potential_country = { is_fallen_empire = yes }`，需换舰种或复制舰种。
- **2026-11-30**：`docs/学习笔记/07_国民理念文本写法.md` 完成（540 余行 / 12 章）——原版 264 段 desc 与本模组 371 段的实测基线（均长 45.8 vs 50.6 字、句均 27.3 vs 40.4 字、一句成段 34% vs 74%、两句成段 40% vs 20%）、四层文本分工（名字／desc／`civic_tooltip_*_effects`／前置条件行）、原版四模板与模组六手法、六个概念标签与三种名字颜色壳（`§H§Y` 政治结构／`§E§H` 主题理念／`§Y§E` 次主题）、5.5 变体文本换主语不换事实、81 个同 key 改写对照、六套可直接套的模板（另有 5.2 命名法）、12 条自检与 9 条实测错误（含英文侧残留中文、`$gov_cegacorporation$` 拼错）。统计脚本留在 `.mem/civic_study/`。
- **2026-11-30**：修复星空铁幕与赡养上帝起源的第一次接触无限循环——两个起源把国家切成 `primitive` / `eci_primitive` 时只删了星港舰队、留着星港本体，别国发现后建立第一次接触站点，而这两种类型在 `set_first_contact_starting_stage` 里没有 path，站点卡死并反复触发 `first_contact.1`。改 `events/origin_events.txt` 三处：`eci_origin_galaxy_iron_curtain.0`、`taking_care_of_god.0` 改为 `every_owned_starbase = { ship = { destroy_fleet = this } }` + `every_owned_fleet = { delete_fleet = this }`；`taking_care_of_god.4` 末尾补 `set_country_type = default`（stage 5 建轨道站后不再留卡死窗口）。日志见 `docs/任务日志/2026-11-30_修改日志.md`。
- **2026-11-30**：修复派系界面“同一诉求不同档位重复出现”——6 个派系文件中同 title 的多条 demand 的 potential 未互斥（socialists 两条无 potential、isolationist/revolutionary 的 10 档包含 5 档的 shared_burden、competitors/pioneer/totalitarian 用 `any_owned_species`/`any_owned_pop_group` 存在量词分档、pioneer 与 socialists 的民主档位重叠）。按四条生活水平 DESC 的档位归属重排 potential，低档统一加 `NOT = { 高档条件 }`，并修正 totalitarian 第三档 trigger 的 `normal AND (academic OR normal)` 笔误。日志见 `docs/任务日志/2026-11-30_修改日志.md`。
- **2026-12-01**：领袖职业（leader_classes）4.6 适配——对比原版 4.6 `00_base_classes.txt`/`00_README.txt` 与模组 `领袖类型覆盖.txt`：补 official 的 `can_crew_cultural_envoy`、`can_be_ideology_advocate`，三个职业补 `paragon_background_selector`；`ai_location_weight` 的 `is_scope_type = planet` 全改 `colony`，official 补意识形态岗位（+30、技能加权）与文化使节船（+20）权重；`leader_base_cost.txt` 改为 4.6 的单一 `unity × value:leader_cost`；`leader_base_upkeep.txt` 按 4.6 重写，补 twister 国策减半与蜂巢/机器分支，保留模组无政府主义分支。日志见 `docs/任务日志/2026-12-01_领袖职业4.6适配.md`。
- **2026-12-01**：`docs/学习笔记/09_领袖职业写法.md` 完成（401 行 / 10 章）——职业是什么（能力布尔、资源、上限、兼容、AI、生成偏好五组字段）、四基础职业对照、领袖生成四步顺序（物种→人口组→思潮→职业）、三组新背景权重字段、职业生成的修正器（国家/领袖作用域）、4.6 变更九项与本模组处理、写法规范与九条验收清单。
- **2026-12-12**：企业版信条整合——按原版 `tenet_expanding_the_dialectic` 写法，把 52 对「企业版 + 非企业版 civic」的信条合并为一条：`potential` 用 `OR` 覆盖两版 civic，`swappable_data.swap_type` 按所持 civic 换 `name` / `desc` / `source_civic`；两版共用一套重新设计的非格式塔效果（成长键按物种换算），删除 52 条企业版 tenet 定义（`msi_corporate_tenets.txt` 92 → 40，tenet 总数 455 → 403），本地化零改动。日志见 `docs/任务日志/2026-12-12_企业版信条整合.md`。
- **2026-12-12**：`docs/学习笔记/11_派系系统写法.md` 完成（364 行 / 9 章）——原版 14 个派系文件与 42 个关联 inline_scripts 的结构地图、派系生成条件链（`is_potential`/`valid`/`can_join_pre_triggers`/`can_join_faction`/`pop_ethics_filter`/`attraction`）与“派系不出现”排查顺序、个体机械（`is_individual_machine`）的机器人吸引陷阱与兼容写法、`ideological_swap` 与自定义 `swappable_data` 重复定义的合并处理、诉求（demand）的 `potential`/`trigger` 语义与同 title 多档互斥、`demands/global`/`outraged`/`pleased`/`custodian` 参数与 GalCom flag 覆盖范围；4.6 过期订正（`volunteer_military_service` → `volunteers_only`、`consecrated_quality_*` → `has_planet_flag = consecrated@prev`、`ETHIC_FANATIC` 无效参数、中立思潮 `ETHIC_OPPOSED` 同值、自建派系 GalCom 诉求为死代码）；本模组 14 个派系文件模板化与 200 条诉求封装为 `demands/msi_dsai_*.txt` 的实践与无游戏环境校验方法。
- **2026-12-16**：16 个理念图项的 tenet + 内阁席位效果改造完成；核心约定——截图固定数值保留、其余自定数值 ×4、三档 1:2:3、modifier 小数最多两位。9 个更新信条的新效果加 `is_gestalt = no` 并恢复更新前蜂群/机械分支作格式塔变体，5 个通用信条（超空间、军工业、新民主、雇佣枪、维度崇拜）未拆分；`tenet_hyperspace_specialty` 后改为通用并删除旧蜂群/机械分支，年度检阅亚光速/射速改为 33/66/99%，事件 `.1` 取消格式塔限制。三个独立格式塔变体信条（hive/machine 超空间、machine 解放者）本轮未动。删除 `hyper_relay` 与 `warp_fluctuator` 整文件覆盖，改由 modifier/计数脚本值实现；中继器专属影响力花费需在 `economic_category` 单键补 `generate_mult_modifiers = { cost }` 才会生成。原独立 `msi_dsai_tenet_l_*.yml` 的 35 键/语文本已并入 `localisation/*/replace/意识形态文本覆盖_l_*.yml` 并删除源文件。笔记见 `docs/学习笔记/12_信条效果实现与格式塔兼容.md`，任务日志见 `docs/任务日志/2026-12-16_十六理念信条与内阁席位改造.md`；未进游戏实测。
- **2026-12-30**：联合政府会议机制修复完成。会议操作从 `effectButtonType` 改为会结束当前事件的原生 `option`，子事件只通过 `after` 返回一份会议窗口，并增加活动事件检查。议席更换补上失效议席清理、空席优先补位、非主席替换和费用扣除。主权移交统一采用先清理全部旧主权修正、再添加当前修正的幂等模式，重算殖民地时会修复旧档残留。主权选择界面使用 `msi_dsai_ms_planets_1` 到 `msi_dsai_ms_planets_8` 以及 `msi_dsai_ms_planets_joint` 显示各主权的当前殖民地数量，并保留分页。流浪星球起源的开局方舟在初始化前设置载体标记，并以专用星球标记跳过主权分配弹窗，保留联合政府直辖主权。相关脚本已通过结构解析、模组扫描和回归测试，尚未完成《群星》实机点击验证。笔记见 `docs/msi_dsai_modding_skills.md` 与 `docs/学习笔记/03_GUI本地化与本项目实现.md`，任务日志见 `docs/任务日志/2026-12-30_修改日志.md`。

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

## 四、规则变更（2026-11-29）

- **civic / origin 的 desc 不再追加 `$this_civic_is_ai_produce$`**。旧规则（desc 末尾一律拼接免责声明）已由用户废止；新写的 desc 直接收尾，存量文本保留不动。详见 `~/.dsh/AGENTS.md` 的同名章节。
- **2026-12-16 文件整理：每个子文件夹只保留一个 `msi_dsai_` 文件（用户设定）**：`common/` 下各子文件夹（`decisions`、`on_actions`、`scripted_effects`、`scripted_triggers`、`static_modifiers`）的多个 `msi_dsai_` 文件已按内容分类合并进该文件夹原有的 `msi_dsai_` 文件；`common/governments/**` 与所有 `msi_dsai_tenet_*` 文件不动；`common/inline_scripts/**` 因按文件路径被 `inline_script` 引用而一律不合并。`localisation/<lang>/` 下独立的 `msi_dsai_*.yml` 已按 key 内容拆分并入 `replace/` 对应主题文件（事件→事件文本覆盖、修正/行星/静态修正→修正文本覆盖、决议→星球决议文本覆盖、地块→地块文本覆盖、起源→起源文本覆盖、START_SCREEN→政体文本覆盖、面板 UI/意见/外交→外交文本覆盖），不再保留独立 `msi_dsai_` 本地化文件。后续同规则写入 `~/.dsh/AGENTS.md`：目标文件超过 5000 行时新开文件，不再写入旧文件；没写完的代码块也严格按照格式迁移至新文件。
- **2026-12-16 events 按大类归档（用户设定）**：`events/` 下 `msi_dsai_` 文件按大类合并为 `msi_dsai_civic_events.txt`（理念，原 msi_dsai_events）、`msi_dsai_origin_events.txt`（起源：behemoth_arkship + seed_plan + ley_rift_jobs）、`msi_dsai_leader_events.txt`（领袖：am001 + su）、`msi_dsai_faction_events.txt`（派系：faction_ideology）、`msi_dsai_ascension_events.txt`（飞升：conquer_the_unknown）、`msi_dsai_situation_events.txt`（局势：militaristic_fervor）；`msi_dsai_member_events.txt`（成员国）与 `msi_dsai_tenet_events.txt`（信条，tenet 例外）保持独立。合并保留各来源的 `namespace` 声明与事件 ID；新事件按大类写入对应文件，单文件超过 5000 行时新开 `msi_dsai_<分类>_events_2.txt`（依次 `_3`…），不再写入旧文件；未完代码块同样严格按格式迁移。
- **2026-12-16 注释规范（用户设定）**：脚本、配置、本地化等文件里的 `#` 注释一律用中文书写，遇到英文注释时翻译为中文；只翻译注释，不改代码、键值与格式；用户手改文件不擅自修改。
- **2026-12-18 建筑代码 key 前缀（用户设定）**：建筑的代码定义 key 必须以 `building_` 或 `holding_`（宗主国地产建筑）开头；建筑的本地化 key 与代码 key 一致，同样以此开头，不套用 `msi_dsai_building_` 前缀（可在名称段保留 `msi_dsai`，如 `building_msi_dsai_net_addiction_center`）。建筑图标文件名与建筑 key 同名；已同步写入 `~/.dsh/AGENTS.md`。本轮新建筑已由 `msi_dsai_building_net_addiction_center` 改名为 `building_msi_dsai_net_addiction_center`，图标文件、本地化与引用点同步更新。
- **2026-12-29 任务日志按日期合并（用户设定）**：`docs/任务日志/` 每天只保留一篇修改日志，同一自然日产生的所有任务和修改都写进当天那一篇；当天已有日志时，后续任务直接追加/合并到该篇，不再新建第二篇同日日志。新的一天从当天第一篇任务开始新建，文件名必须带 `YYYY-MM-DD`，当天已有主题式文件名则沿用。日志内按任务分节，写清需求/原因、改动、校验结果与未实测项；附件仍放在当天日志附近并在该篇中引用。同日规则已同步写入 `~/.dsh/AGENTS.md`。
- **2026-12-31 长期记忆同步（用户设定）**：任务日志按自然日合并，每天只维护一篇修改日志，记录当天所有任务与修改；本地化按文件名所代表的分类直接并入已有文件，不为同类内容另建独立本地化文件。开始写入前先按分类查找并更新对应现有文件。
