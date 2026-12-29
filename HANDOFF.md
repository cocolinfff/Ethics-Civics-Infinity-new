# 群星 4.6.2 模组闪退排查交接

## 1. 当前总目标与验收标准

排查并修复 E 盘 Ethics and Civics Infinity 在群星 4.6.2 下的闪退风险，验收以修复前后对照、脚本检查通过、正常游戏环境能仅加载目标模组并实测关键开局和事件为准。静态与分支模拟已经通过，实机验收受游戏进程在产生日志前崩溃阻塞。

## 2. 已完成改动清单

截至 2026-12-29，实际目标是 `E:\Documents\Paradox Interactive\Stellaris\mod\Ethics and Civics Infinity`，以下 24 个文件均以该目录为基准。只有第 2 个文件为新增。

| 序号 | 相对路径 | 关键符号及改动 |
|---|---|---|
| 1 | `common/governments/03_civic_governments.txt` | 从本机原版补回 gov_grim_council、gov_mortal_empire、gov_band_blood、gov_sacrificial_megachurch |
| 2 | `common/personalities/02_pre_ftl_personalities.txt` | 保留 pre_ftl_splintered 的 primitive 条件，增加 eci_primitive |
| 3 | `common/ideologies/tenets/msi_culture_tenets.txt` | tenet_wind_of_magic 六处误拼改用 has_valid_civic 检查来源国策 civic_wind_of_magic |
| 4 | `common/scripted_triggers/原版trigger扩写.txt` | can_fill_specialist_job_trigger 移除孤立 else，保留已有岗位限制 |
| 5 | `common/inline_scripts/pop_faction_types/demands/msi_dsai_revolutionary.txt` | any_owned_species 中 has_living_standard 补 country = prev |
| 6 | `common/inline_scripts/pop_faction_types/demands/msi_dsai_socialists.txt` | 同上 |
| 7 | `common/inline_scripts/pop_faction_types/demands/msi_dsai_pioneer.txt` | 同上 |
| 8 | `common/inline_scripts/pop_faction_types/demands/msi_dsai_totalitarian.txt` | 同上 |
| 9 | `common/inline_scripts/pop_faction_types/demands/msi_dsai_isolationist.txt` | 同上，五份共 79 处 |
| 10 | `common/war_goals/ethic_war_goals.txt` | wg_imperial_war 停战结算使用两次有界的 every_system_within_border |
| 11 | `common/scripted_effects/msi_dsai_effects.txt` | 火种创建、建舰及合邦。去掉调度包装和重复恒星基地初始化，检查本轮目标，合邦改用 integrate_country_effect，禁止裸删载人方舟 |
| 12 | `events/msi_dsai_origin_events.txt` | msi_dsai_seed_plan.2 每天调度一次，首都就绪后独立执行初始人口、原版游牧初始化和领袖生成。.30 核查合邦目标 |
| 13 | `events/ethic_rebuild_red_origin.txt` | red_origin.1991、8194、8195 按 previous_union 限定合格星系并遍历一次。819 使用首都殖民地领袖，MIA 改有效枚举 |
| 14 | `common/scripted_effects/msi_dsai_wandering_planet.txt` | msi_wp_urbanize 先验证后补建，msi_wp_restore_zone 检查主城区、区划集和槽位 |
| 15 | `common/decisions/msi_dsai_decisions.txt` | 停泊校验载体转移，成功才拆空舰并发奖励。城市化、要塞化检查舰体和恒星基地 |
| 16 | `events/origin_events.txt` | 合并 ethic_wander_planet.001 初始化到 .0，保留 .1 剧情。先换首都，后删旧星。修正氦闪、舰毁、土著起源舰队清理和 taking_care_of_god.4/.5 创建设计检查 |
| 17 | `events/civics_events.txt` | eci_civic_firing_torch.3 限实体行星，ethic_star_worship.3 调用与定义同步改为 colony_event |
| 18 | `common/scripted_effects/革命风暴.txt` | revolution_storm_remove 在星系内执行后续两个遍历效果 |
| 19 | `events/msi_dsai_civic_events.txt` | 领袖纪念命名经恒星基地的 ship 作用域调用 set_name |
| 20 | `common/starbase_buildings/新增恒星基地建筑.txt` | 去除 arkship_msi_dsai_prismatic_wall 重复副本，保留魔法建筑文件定义 |
| 21 | `common/scripted_triggers/msi_dsai_triggers.txt` | 去除 msi_dsai_normal_starbase_design、msi_dsai_magic_station_weight 同内容副本 |
| 22 | `common/start_screen_messages/000_ethic_start_screen_messages.txt` | 移除无定义的 gov_business_empire、gov_commercial_republic 两个分支 |
| 23 | `common/decisions/星球决议.txt` | decision_poets_of_adversity 在 owner 检查游牧身份，工业投资费用使用带参数的区划数 |
| 24 | `common/script_values/msi_dsai_script_values.txt` | 新增 eci_industrial_investment_district_count，使用 num_districts 和 type = any |

本轮的[修改日志](docs/任务日志/2026-12-29_4.6.2闪退风险排查.md)和[排查对话](docs/任务日志/2026-12-29_4.6.2闪退风险排查_对话.md)已存入本工作区。[附件目录](docs/任务日志/2026-12-29_4.6.2闪退风险排查附件/) 包含 `changes.json`、`original/` 原文件、`lib.cjs` 解析器、`scan.cjs` 数据库和引用扫描、`depth.cjs` 调用图、`verify.cjs` 静态和区划模拟检查及 `smoke.ps1` 启动工具。结果在 `baseline.json`、`trial.json`、`chains-pre.json`、`chains-post.json`、`verification.json`。独立启动配置在 `run-before/`、`run-control/`、`run-simple/` 和 `run-after/`。未提交 Git。

## 3. 已运行验证与真实结果

- 已读《群星4.6 Modding改动大全.md》和《4.6适配报告.md》，结合原版 4.6.2 (9281) 代码及引擎文档复核。参考文件在 `复查.md` 中列明。
- 在 `docs/任务日志/2026-12-29_4.6.2闪退风险排查附件` 执行 `node scan.cjs trial`、`node depth.cjs post`、`node verify.cjs`。最终退出码均为 0，结果 `Passed: 17 / 17 | files changed: 24`。760 个模组文本资源中有 523 个 TXT，对照 850 个原版文件。516 个直接事件调用与 266 个 on-action 条目未报错。旧脚本模拟复现容量和槽位写入错误，修后 7 个边界模型通过。
- 在目标 Git 工作树对修改清单执行 `git -c core.whitespace=cr-at-eol diff --check` 通过。新增人格文件单独解析。既有 CRLF 格式保留。
- 原日志有 `CRITICAL: Max effects post init recursive depth of 5 reached and there are at least 189 effects left!`。命中路径已降至 4 层，原版游牧初始化本身仍可静态展开到 5 层，未获新的游戏日志确认。
- 4 次独立启动均在游戏输出脚本日志前退出。Windows 应用程序事件 1000 记录 `stellaris.exe 0xc0000005`，故障偏移 `0x0000000001e6e145`。空模组、简化启动参数、修复前后单模组配置结果相同。进程退出码曾为 `-1073741819`。原日志时间仍为 2026-12-27 22:34:48。无法确认进程已读到模组列表，更无法断言启动故障由模组造成。

## 4. 未完成事项与下一步第一条指令

1. 先完整阅读本文件、`docs/任务日志/2026-12-29_4.6.2闪退风险排查.md`、附件中的 `changes.json`、`verification.json` 和表中相关脚本。首条检查命令为 `Get-Process -Name stellaris,steam -ErrorAction SilentlyContinue`。确认能否通过用户日常使用的正常游戏启动环境进入原版主菜单，优先看新日志和 Windows 应用程序事件。不要重复同一组已失败的直启命令。
2. 只有原版正常生成新日志后，再单独启用 E 盘本地模组，在新测试局跑过 2200.01.10。对比火种计划 5 天生成、合邦的方舟和人口、流浪星球开局、满 36 区划改造、停泊及氦闪。核实种子国家清理和舰船殖民地状态，检查是否再出现相同 CRITICAL 和区划错误。
3. 再检查红色起源首都系多殖民地、停战相互宣称、土著转型与第一次接触。若复现，保留新生成的日志和异常地址，按最小组合复测。若修改脚本，重跑上述三条 Node 命令和 Git 检查。

## 5. 关键约束与已排雷结论

- 目标是 E 盘实际加载的 Git 工作树。F 盘同名项目是另一份代码。不要用旧版《开局闪退分析报告.md》直接覆盖当前模组。切勿清空工作树或覆盖原始备份。
- 原版安装在 `E:\GAME\steamapps\common\Stellaris`。未改安装、DLL、客户端、启用列表或用户存档。不要为恢复测试环境随意替换 DLL、修改登录或绕过平台启动。
- 混载旧日志只能作为线索。31 个与原版同号的事件、两个议员和一项科技的不同数值重定义尚保留。禁止机械批量改号或把全部旧字段视作致命错误。
- 已有的用户修改包含 `common/decisions/msi_dsai_decisions.txt` 等文件，原样备份在 `docs/任务日志/2026-12-29_4.6.2闪退风险排查附件/original`。回滚前要确认没有后续编辑。隐私路径、个人信息、访问凭据、未经脱敏的完整日志均不得写入交接或回复。
