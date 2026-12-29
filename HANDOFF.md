# 群星 4.6.2 模组闪退排查交接

## 1. 当前总目标与验收标准

排查并修复 E 盘 Ethics and Civics Infinity 在群星 4.6.2 下的闪退风险，以脚本检查、原版对照、单模组初始化和关键开局及事件实测为准。当前 46 项检查通过，标准原版初始化已通过，单模组实机尚未验收。

## 2. 已完成改动清单

本轮从 Git `a0d9ed97` 的干净工作树继续。以下 5 个脚本尚未提交，前次 24 文件清单中有 4 个本次继续修改。具体命令与对照见 [2026-12-30 修改日志](docs/任务日志/2026-12-30_修改日志.md)。

| 路径 | 关键符号及改动 |
|---|---|
| `common/scripted_effects/msi_dsai_effects.txt` | `msi_dsai_seed_plan_spawn_one_seed_effect`、`build_arkship_effect`、`create_pre_ftl_homeworld`（后两项省略相同前缀）校验星系、设计和载体。联络、合邦选国与移交后结算核实实际方舟及殖民地 |
| `events/msi_dsai_origin_events.txt` | `msi_dsai_seed_plan.2` 成功计数、最多十次尝试、空国家清理、来源标记，`.30` 重验资格 |
| `common/scripted_triggers/msi_dsai_triggers.txt` | 新增 `msi_dsai_seed_from_root`、`msi_dsai_seed_owned_arkship`、`msi_dsai_seed_can_merge` |
| `common/on_actions/msi_dsai_on_actions.txt` | 年度脉冲接通 `msi_dsai_seed_plan.11` |
| `events/ethic_rebuild_red_origin.txt` | `red_origin.6015` 删除两处错误引用的石质显示名 |
| `docs/任务日志/2026-12-30_火种计划复查附件/seed-regression.cjs`、同目录 `results.json` | 新增 29 项脚本模拟与检查、脱敏验证摘要 |
| `docs/任务日志/2026-12-30_修改日志.md`、`HANDOFF.md` | 当日记录与本次交接 |

### 上轮清单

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

上轮的[修改日志与排查对话](docs/任务日志/2026-12-29_修改日志.md)已存入本工作区。[附件目录](docs/任务日志/2026-12-29_4.6.2闪退风险排查附件/) 包含 `changes.json`、`original/` 原文件、`lib.cjs` 解析器、`scan.cjs` 数据库和引用扫描、`depth.cjs` 调用图、`verify.cjs` 静态和区划模拟检查及 `smoke.ps1` 启动工具。结果在 `baseline.json`、`trial.json`、`chains-pre.json`、`chains-post.json`、`verification.json`。独立启动配置在 `run-before/`、`run-control/`、`run-simple/` 和 `run-after/`。前次修改已进入本轮起始版本。

## 3. 已运行验证与真实结果

- 2026-12-30 在历史附件的临时副本上运行 `node scan.cjs trial`、`node depth.cjs post`、`node verify.cjs`，指向当前 E 盘工作树。输出 `Passed: 17 / 17 | files changed: 24`，24 指历史清单。760 份模组资源中 523 份 TXT，对照 850 份原版，516 个直接事件调用、271 个 on-action 条目无引用错误。新增 29 项脚本回归和 Git 检查通过。命令与限制见当日日志。
- 火种建舰链仍为 4 层，原版游牧初始化可展开至 5 层。旧混载日志曾有 `CRITICAL: Max effects post init recursive depth of 5 reached and there are at least 189 effects left!`。单模组新日志尚待验证。
- 12 月 29 日四次直启及 30 日 00:15 经 Steam 转发独立目录的启动均在新日志前退出，`stellaris.exe 0xc0000005`，偏移 `0x0000000001e6e145`。00:18 经标准 Steam 和 Paradox 启动器、不附加 `-userdir`、默认用户目录、0 个模组，00:30:22 写入 `Startup real time: 711643 ms`。原版 49 条错误记录均为版本或帝国、物种设计，0 条 CRITICAL。此对照只能证明标准启动能完成初始化。00:18:42 的 `CoreMessaging.dll c0000602` 是启动器异常，游戏继续运行。未目视确认主菜单。
- 未打开旧档或开始新局。桌面读取仅显示图片占位符，工具随后提示 `user input was detected in this window; call get_window_state before continuing`。原版进程未被强制结束。已在启动器退出后按单行事务恢复测试期间关闭的目标开关，SQLite 复查通过，`dlc_load.json` 与临时关闭前的单模组快照逐字节一致。当前播放集 5 项中只开目标，另一播放集 26 项全开。

## 4. 未完成事项与下一步第一条指令

1. 完整阅读本文件、[12 月 30 日日志](docs/任务日志/2026-12-30_修改日志.md)、[验证摘要](docs/任务日志/2026-12-30_火种计划复查附件/results.json)和本轮 5 个游戏脚本。第一条检查命令为 `Get-Process -Name stellaris,steam -ErrorAction SilentlyContinue`。核对新进程启动时间、`time.log` 与 `game.log`，上次测试是 00:18:30 启动的零模组实例。若仍在运行，确认没有用户正在游戏再正常退出，不能凭磁盘配置推断已加载模组。禁止强制结束用户游戏。
2. 用 Steam 正常启动群星，不加独立目录参数，确认仅本地 E 盘目标启用，选择“开始游戏”，不要点“继续”。核实初始化完成、主菜单及新日志，和 49 条原版对照比较，特别检查火种、合邦、方舟、CRITICAL、无效作用域。新测试局跑过 2200.01.10，检查 5 支火种与新国家人口、方舟归属、联络和合邦前后资产。流浪星球核对开局、36 区划满额改造、停泊、氦闪。
3. 复测红色起源首都系多殖民地、双方停战宣称、土著转型及首次接触。若要再改脚本，先保留当前修改，重新运行两组 Node 检查和 Git 差异检查。实机完成前不要宣称闪退已消失。

## 5. 关键约束与已排雷结论

- 目标是 E 盘实际加载的 Git 工作树。F 盘同名项目是另一份代码。不要用旧版《开局闪退分析报告.md》直接覆盖当前模组。切勿清空工作树或覆盖原始备份。
- 原版安装在 `E:\GAME\steamapps\common\Stellaris`。未改安装、DLL、登录或存档。测试用的模组开关已经恢复。不要为恢复测试环境随意替换 DLL、修改登录或绕过平台启动。
- 混载旧日志只能作为线索。31 个与原版同号的事件、两个议员和一项科技的不同数值重定义尚保留。禁止机械批量改号或把全部旧字段视作致命错误。
- 旧备份用于历史对照。此前用户修改包含 `common/decisions/msi_dsai_decisions.txt` 等文件，原样备份在 `docs/任务日志/2026-12-29_4.6.2闪退风险排查附件/original`。回滚前要确认没有后续编辑。隐私路径、个人信息、访问凭据、未经脱敏的完整日志均不得写入交接或回复。
