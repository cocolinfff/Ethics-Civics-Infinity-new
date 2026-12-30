# msi_dsai 模组开发技能包

> 这份文档是“联合政府会议”面板从 5 国扩到 8 国、以及一次加载期闪退排查全过程的经验沉淀。
> 全部条目都来自实测事故与修复记录，不是推测。照做能少踩坑，尤其是第 1 节的三条保命规则。

**适用场景**：改本模组的脚本文件、排查闪退、加成员国、调面板、写本地化、做图标。
**不适用**：原版机制研究（那是另一套文档的事）。

---

## 1. 脚本编辑的保命三条

### 1.1 中文文本一律走“先写 UTF-8 文件，再由脚本读取”

**为什么**：PowerShell 5 按系统 ANSI 读脚本文件，脚本体内写的中文字符串/注释会变成乱码写进目标文件。本对话实测踩了 4 次：

| 事故 | 位置 | 后果 |
|---|---|---|
| 主席 buff 段落注释 | `static_modifiers` 第 396–399 行 | 整段乱码 + 多出一行残片 |
| 主席 buff 同步注释 | `effects` 第 1271 行 | 单行乱码 |
| 首都联合主权注释 | `effects` 第 74 行 | 单行乱码 |
| 议席逻辑注释 | `init` 第 80 行 | 单行乱码 |

**做法**：

```powershell
# 第一步：用 write 工具写一个 UTF-8 小文件，内容是正确中文
#   fix_comment.txt  ->  一行或几行正确中文
# 第二步：脚本里用 UTF-8 读取，再按行替换/插入
$fix = [System.IO.File]::ReadAllLines($path, [System.Text.Encoding]::UTF8)
$lines[$idx] = $fix[0]
[System.IO.File]::WriteAllText($target, ([string]::Join("`n", $lines) + "`n"),
    (New-Object System.Text.UTF8Encoding($false)))
```

**铁律**：脚本体内不出现中文字面量。注释写成英文，或者干脆不写。

**复发记录**：2026-11-28 又发现 `common/on_actions/msi_dsai_member_on_actions.txt` 整体乱码，且部分注释行被合并（行尾合并会连带吞掉紧跟的事件挂接）。已整份重写，用 `read` 工具（UTF-8）复核通过。结论：**任何一次脚本读写之后，都要用 `read` 工具重新读一遍目标文件**，不能只看脚本自己的输出是“成功”。

### 1.2 大段替换的结束边界只能靠“目标函数闭合”，禁止从文件末尾反向搜索

**事故现场**：改 `init` 的议席分配块时，脚本这样定位结束行：

```powershell
for ($i = $lines.Count - 1; $i -ge 0; $i--) {
  if ($lines[$i] -match 'msi_dsai_ms_chair_buff_sync = yes') { $end = $i; break }
}
```

文件里 `chair_buff_sync = yes` 出现在三处（init、chair_skip、chair_advance 里各一次），反向搜索抓到最后一个——结果把 `effects` 第 84 到 888 行整段删掉，约 800 行内容丢失，包括殖民地统计、满意度同步、8 个授予函数、释放、按选中移交、主席顺延。

**正确做法**：

1. 先用 `grep` 找到目标函数定义行号；
2. 用括号计数从定义行往下找到闭合行；
3. 替换区间 = `[定义行, 闭合行]`；
4. 替换完立刻验证：括号计数、函数清单、读上下文。

**备选**：整段用 write 写成独立文件，再按“函数名 + 闭合”边界插入，不碰其他行。

### 1.3 插入 `}` 只能紧跟事件内容，不能跨注释块

**事故现场**：补回被误删的事件闭合括号时，锚点选在注释块首行之前，`}` 落进了两行 `####` 之间。共 7 处：

```
############################################################
# 面板“移交主权”按钮的指引
}                                  ← 错误的位置
############################################################
```

括号计数是平衡的，审计器不报错，但结构上把上一事件的闭合混进了下一事件的注释头，后续维护极易连注释一起误删。

**正确形态**：

```
}                                  ← 紧跟事件最后一个字段
############################################################
# 注释
############################################################
country_event = { ... }
```

**校验**：`grep -B1 -A1 "^\s*}"`，人工看有没有 `}` 夹在 `#` 行之间。

---

## 2. 每次改完必须做的五重校验

改任何脚本文件后，按顺序跑这五项，一项不过就是没改完：

| # | 校验 | 命令 / 方法 | 通过标准 |
|---|---|---|---|
| 1 | 括号计数 | `([regex]::Matches($c,'\{')).Count` 与 `\}` 对比 | 数量相等 |
| 2 | 函数清单 | `grep "^msi_dsai_ms_\w+ = \{"` | 预期函数一个不少、不多 |
| 3 | 上下文读取 | `read` 插入点前后 20 行 | 结构肉眼正确 |
| 4 | 乱码扫描 | 匹配 `锛鏄鎴鑱銆鍊` 或连续 `鍥介` | 计数 0 |
| 5 | 官方审计 | `stellaris_mod_audit` | 0 error（`@` 变量误报除外） |

**第 2 项最容易被跳过**。800 行删除事故里，括号计数一直平衡，因为删的是完整函数——只有函数清单能发现。

---

## 3. 审计器的盲区：它不报，引擎照样崩

`stellaris_mod_audit` 是括号 + 引用 + 资源检查，**查不出语义错误**。本对话实测两个盲区：

### 3.1 块外裸语句 → 加载期闪退（最坑）

`msi_ms.46` 的 8 个候选选项里，`NOT = { msi_dsai_ms_blocked_N = yes }` 被写在了 `trigger = { ... }` 的右括号之后：

```
		trigger = {
			NOT = { ... }
		}                                      ← trigger 提前闭合
			NOT = { msi_dsai_ms_blocked_1 = yes }   ← 裸语句，不属于任何块
		hidden_effect = { ... }
```

**后果**：进主菜单前闪退，`EXCEPTION_ACCESS_VIOLATION`，地址固定 `0x7FF701E3F0C7`，error.log 里 0 条 msi 脚本错误。

**教训**：审计 0 错误 ≠ 能进游戏。块内语句必须真的在块内。

### 3.2 括号位置错误

见 1.3，括号计数平衡但位置错，审计不报。

### 3.3 `@` 脚本变量误报

本地脚本变量（`@msi_dsai_ms_sat_loyal` 等）定义在 `scripted_variables` 之外的写法会被报成“never defined”。这是既有误报，不是错。

---

## 4. 崩溃诊断的完整流程

### 4.1 先看日志，别猜

| 路径 | 内容 |
|---|---|
| `E:\Documents\Paradox Interactive\Stellaris\logs\error.log` | 脚本错误、缺失本地化、无效引用 |
| `...\logs\setup.log` | 加载顺序（static_modifier → opinion → event namespace → planet class） |
| `...\crashes\<时间戳>\exception.txt` | 异常类型、地址、栈（无符号化） |
| `...\crashes\<时间戳>\error.log` | 崩溃前的错误快照 |
| `...\crashes\<时间戳>\meta.yml` | 版本、mod 列表 |

**关键认知**：`setup.log` 记录“最后加载了什么”，不记录“崩在哪”。崩溃发生在日志最后一行之后。

### 4.2 判断崩溃阶段

| 现象 | 阶段 | 排查方向 |
|---|---|---|
| 进主菜单前闪退 | 加载期 | 数据文件解析（事件、脚本、GUI、本地化） |
| 主菜单正常、开局闪退 | 初始化 | on_game_start 事件、init 效果 |
| 开面板闪退 | 运行期 | custom_gui、option、effectButtonType |
| 某操作后闪退 | 运行期 | 具体效果函数 |

### 4.3 二分法：用 `.bak` 停用文件

进主菜单前闪退时，改名测试（可逆、快）：

1. 停用整个 `events\msi_dsai_member_events.txt` → 能进？
   - 能进 = 事件文件是源头；
   - 仍崩 = 换其他文件（`scripted_effects`、`static_modifiers`、`interface`、本地化）。
2. 能进后，恢复文件但删掉一半内容（先 desc 块、再单个事件），逐层收窄。
3. 收窄到具体事件后，逐行比对触发块与选项块——**重点看有没有块外裸语句**。

**本对话的实测序列**：

```
停用整个事件文件        -> 能进（确认范围）
恢复 + 删 desc 块       -> 仍崩（排除 desc）
恢复 + 删 46/47         -> 能进（收窄到两个事件）
比对 46 的 option       -> 发现 NOT 在 trigger 外
```

### 4.4 同地址重复崩溃的含义

多次崩溃的 `exception.txt` 地址完全一致（`0x7FF701E3F0C7`），说明走的是同一条固定路径（同一处解析/UI 初始化），不是随机内存问题。

### 4.5 缺失本地化的信号

`error.log` 里 `Missing modifier localization: msi_dsai_pm_ms_member_6`、`Missing localization key` 这类条目明确指向缺失的 key。界面上显示原始键名（`msi_dsai_ms_desc_name_6`）也是同一问题的表现。

---

## 5. custom_gui 面板实战要点

### 5.1 结构固定

```
country_event = {
    id = msi_ms.10
    custom_gui = "msi_dsai_ms_panel"      # 事件级指定面板
    ...
    option = { custom_gui = "msi_dsai_ms_opt_1" }   # 选项模板
    option = { ... }
}
```

面板 `.gui` 里每个模板要保持 31 个原版骨架控件名（`window`、`background`、`close_button` 等），少一个就可能崩。

### 5.2 选项文本是死的

`option` 的 `name` 只能指向静态本地化 key，**不能**按变量拼出“合众联邦”这种动态内容。想让面板显示动态数据，只能走 `desc` 的 `success_text` + `trigger` 组合。

### 5.3 面板里的按钮与事件选项要分工

```gui
effectButtonType = {
    name = "msi_dsai_ms_btn_transfer"
    position = { x = ... y = ... }
    spriteType = "GFX_..."  
    effect = "msi_dsai_ms_btn_transfer"
}
```

对应的 `common/button_effects/` 里定义 `potential` / `allow` / `effect`。`effectButtonType` 适合不需要结束当前事件的纯界面动作。它执行脚本效果时不会自动关闭事件窗口，因此不适合直接承载“进入子菜单、完成操作后返回原面板”这一类流程。需要切换事件时，应使用原生 `option`，在选项效果中结束当前流程，再由子事件的 `after` 只打开一份新的会议窗口。

本项目的联合政府会议曾经把四个操作放在 `effectButtonType` 上，结果点击后旧窗口仍在，刷新时会出现叠加或不更新。修复后，操作入口全部改为事件选项，`.gui` 中不再保留这些操作的 `effectButtonType`。

### 5.4 用 `allow` 控制灰显，用 `fail_text` 说人话

```txt
allow = {
    custom_tooltip = {
        fail_text = msi_dsai_ms_fail_blocked
        hidden_trigger = { ... }
    }
}
```

按钮灰显时悬停显示 `fail_text`，比点了没反应强。

### 5.5 需要选目标的操作走两段式

制裁：点“制裁成员国”→ 结束当前会议并打开 `msi_ms.47` → 显示候选选项 → 选完执行效果并只重开一次会议面板。拉拢、移交主权和更换议席也沿用这个流程。

### 5.6 静态文本坐标可调

面板标题之类的静态控件可以靠 `position = { x = ... y = ... }` 精确挪位，改完截图确认。

---

## 6. 满意度与变量系统的坑

### 6.1 动态变量名不能当 `sat_change` 的参数

`msi_dsai_ms_sat_change = { VAR = msi_dsai_ms_sat_3 VALUE = 30 }` 里的 `VAR` 必须是写死的变量名，不能写 `msi_dsai_ms_sat_$N$`。8 国就得写 8 个分支。

### 6.2 `check_variable` 的 value 可以跟变量名比较

判定“第一席是不是主席”可以写：

```txt
check_variable = { which = msi_dsai_ms_seat_1 value = msi_dsai_ms_chair }
```

这比额外再开一个 flag 变量省事。

### 6.3 克隆函数的陷阱：`remove` 列表会被一起改

从“五号授予”克隆出“六号授予”时，脚本这样写：

```powershell
$b = $block.Replace("msi_dsai_pm_ms_member_5", "msi_dsai_pm_ms_member_6")
```

结果 remove 列表也变了：

| 函数 | 应有 | 实际 |
|---|---|---|
| `assign_6` 移除列表 | 1、2、3、4、5 | 1、2、3、4、6（漏 5） |
| `assign_7` 移除列表 | 1–6 | 1、2、3、4、7（漏 5、6） |
| `assign_8` 移除列表 | 1–7 | 1、2、3、4、8（漏 5、6、7） |

**修复**：统一改成“移除 1 到 8 全部，再加挂自身”。**校验**：克隆后必须逐函数读 remove 列表，不能只看 `add_modifier` 对不对。

### 6.4 同步模式：先全清，再按当前挂

主席增益、满意度档位都走这个模式：

```
remove_modifier = 旧全部
if = { limit = { 当前状态 = N } add_modifier = 新 }
```

好处是幂等——重复调用不会叠加错位。

### 6.5 轮值主席必须受活动议席约束

**事故**：8 国全员轮换主席（每年 +1、10 年一换），而活动议席只有 3 席。`chair_skip` 只跳过“首都割据地块封锁”，不检查是否在席，于是第一次轮换后主席有 5/8 概率落到席外成员国——玩家看到“主席不是执行委员会成员”。

**修复三件套**：

1. 触发器 `msi_dsai_ms_chair_in_seat`：判断当前主席是否等于 seat_1/2/3 之一（`check_variable` 的 value 可以直接写另一个变量名）；
2. `chair_skip` 的跳过条件改成 `OR = { 首都封锁; NOT = { chair_in_seat } }`；
3. `chair_advance` 在 8 次顺延之后加兜底：仍不在席就落到 `seat_1`，再同步主席增益。

**通用教训**：任何“按编号轮换”的机制，都要先确认它的取值范围与真正有资格的集合一致。3 席对 8 国这种规模差，必然在轮换中暴露。

---

## 7. 本地化与编码

### 7.1 UTF-8 BOM 必须

`localisation` 下的 `.yml` 全部要 BOM。写入时用 `New-Object System.Text.UTF8Encoding($true)`，写完检查首字节 `EF BB BF`。

### 7.2 逐行格式校验

```
^\s*[A-Za-z0-9_.-]+:\d+\s+".*"\s*$
```

不合格式的行只有两种允许存在：文件头（`l_simp_chinese:`）与 `####` 注释行。引号数必须是偶数。

### 7.3 缺失 key 的直观症状

界面上显示 `msi_dsai_ms_desc_name_6` 这种原始键名 = 本地化里没有这个 key。补 key 即可，不用改代码。

### 7.4 中英同步

改一处中文，英文对应文件同步改。改完两个文件都跑审计。

### 7.5 删除/新增的连锁点

加一个 key 后，检查所有引用点：事件 desc、按钮 fail_text、static_modifiers 的 `icon`、gfx 的 `texturefile`、本地化中英两份。

---

## 8. 图标与 DDS

### 8.1 DDS 生成参数（实测）

| 尺寸 | 文件大小 | 说明 |
|---|---|---|
| 72×72 | 20864 字节 | 面板名册卡片大图 |
| 60×60 | 14528 字节 | 主权修正图标、行内引用 |
| 32×32 | 4224 字节 | 小图 |

格式统一 A8R8G8B8 无压缩，DDS 头 128 字节。

### 8.2 生成方式

PowerShell 用 `System.Drawing` 画图 + `WriteDds` 写文件，脚本放 mod 根目录（`msi_dsai_gen_member_icons_678.ps1` 是现成模板）。生成后放：

```
gfx/interface/icons/msi_dsai/ms_member_N.dds / _large.dds / _small.dds
```

### 8.3 gfx 注册

`interface/msi_dsai_member_gfx.gfx` 里每个尺寸都要一个 `spriteType`：

```
spriteType = {
    name = "GFX_msi_dsai_ms_member_6_large"
    texturefile = "gfx/interface/icons/msi_dsai/ms_member_6_large.dds"
}
```

漏一个 `_large` 就是面板空白格。

### 8.4 预览

生成后导出 PNG 到 `_icon_analysis/`（临时目录），用 read_image 看效果，迭代后再写回 DDS。

---

## 9. 扩展一个成员国：八类文件清单

照着 8 国扩展走一遍，一个都不能漏：

| # | 文件 | 要改什么 |
|---|---|---|
| 1 | `common/scripted_effects/msi_dsai_member_effects.txt` | init 变量、recount 统计、sat_sync 档位、assign 函数、release、assign_selected、chair_skip 阈值、cleanup |
| 2 | `common/scripted_triggers/msi_dsai_member_triggers.txt` | in_seat_N、selected_is_chair_N、sat_N_loyal、blocked_N |
| 3 | `common/button_effects/msi_dsai_member_panel_buttons.txt` | btn_select_N、btn_manage_N |
| 4 | `common/static_modifiers/msi_dsai_member_country_modifiers.txt` | 4 档满意度修正、pm_ms_member_N、主席 buff |
| 5 | `common/on_actions/msi_dsai_member_on_actions.txt` | 不需要改（事件 id 复用），确认即可 |
| 6 | `events/msi_dsai_member_events.txt` | 简报行、name/intro/ethic/colonies/chair 段、选择/管理选项、更换议席候选、制裁候选 |
| 7 | `interface/msi_dsai_member_gfx.gfx` + `gfx/interface/icons/msi_dsai/` | 3 个尺寸的 spriteType + 3 张 DDS |
| 8 | `localisation/simp_chinese|english/...` | 名称、简介、思潮、满意度档位、主权修正、本地化 key |

**验收**：新开局点开面板，8 国名册、思潮、满意度、主席标记、授予/收回/更换/制裁全部走一遍。

---

## 10. 文件边界与协作约定

### 10.1 只改自己的文件

- 新建文件一律 `msi_dsai_` 前缀。
- 用户手改过的文件、其他创作者的资源（`trait_backup_hiddenenergy.dds` 等）一个字都不动，发现问题只报告。
- 创意工坊目录（`E:\GAME\steamapps\workshop\content\281990`）只读。

### 10.2 临时文件用完即清

`.bak`、`patch_*.ps1`、`loc_*.txt`、`fix_*.txt`、`seat_block*.txt` 这些排查辅助文件，功能落地后删掉。保留会污染目录，也容易被误当成正式文件。

### 10.3 汇报格式

改完必须说清三件事：

1. 改了哪些文件（相对路径）；
2. 审计结果（错误数、`@` 误报要说明）；
3. 未验证项（“未进游戏验证”）。

---

## 11. 最后一条：先问再猜

以下几类事情本对话踩过坑，遇到先停下来确认：

- 文件是否属于“用户手改过”——不确定就问；
- 理念/起源的类型（决定放哪个文件、名字加哪种颜色码）——用户标注，不推断；
- “修正”还是“效果”——用户标注，不推断；
- 大段删除后是否需要恢复——先备份原文件到 `.bak` 再动手。

---

## 12. 4.6 事件与效果的语法红线（本轮实测）

这些是全在加载期把游戏打崩过的写法，每一条都有实测崩溃记录。

### 12.1 `news_event` 这个事件类型不存在

Stellaris 4.6 原版 `events/` 里 **0 处** `news_event`。事件类型只有 `country_event`、`planet_event`、`pop_event`、`fleet_event`、`ship_event`、`carrier_event`、`system_event`、`observer_event`。

本轮把“成员国解体”定义成 `news_event`，进主菜单前必崩：`EXCEPTION_ACCESS_VIOLATION`，error.log 里没有任何指向该文件的解析错误。

**规则**：新闻式事件用 `country_event` + `picture` 即可，不要发明事件类型。

### 12.2 效果里的引用必须真的存在

两类引用缺失都会崩在加载期，而且日志往往不给具体文件：

| 场景 | 写法 | 结果 |
|---|---|---|
| 调用了不存在的 scripted effect | `msi_dsai_ms_rebel_check = { N = 1 }`（函数已删） | 加载崩溃 |
| 效果里触发不存在的事件 | `news_event = { id = msi_ms.51 }`（事件已删） | 加载崩溃 |
| 按钮/决定里引用不存在的事件 | `country_event = { id = msi_ms.52 }` | 不崩（警告级） |

**规则**：停用文件做二分时，**引用同一文件的东西必须一起停**，否则“缺引用”本身会变成新的崩因，把排查带偏。

### 12.3 `homeworld` 只接受 yes / no

```
homeworld = this      # 报错：accepts only yes or no as values
homeworld = yes       # 正确：把当前星球标记为新国家的首都
```

写 `create_country` 时，在星球作用域里先写 `homeworld = yes`，再 `create_country`。

### 12.4 负数脚本变量不能写成 `-@x`

```
VALUE = -@msi_dsai_ms_sat_woo        # 报错：Failed to parse ... as an event target
VALUE = @msi_dsai_ms_sat_woo_neg     # 正确：预定义 @msi_dsai_ms_sat_woo_neg = -15
```

引擎会把 `-@...` 当成事件目标去解析。扣数值一律先定义负值脚本变量。

### 12.5 `create_country` 的最小可用写法（原版示例提炼）

```
homeworld = yes
create_country = {
    name = "NAME_XXX"
    species = random
    type = adversary
    auto_delete = no
    flag = {
        icon = { category = "zoological" file = "flag_zoological_10.dds" }
        background = { category = "backgrounds" file = "new_dawn.dds" }
        colors = { "red" "black" "null" "null" }
    }
    effect = {
        declare_war = {
            target = event_target:xxx
            name = { key = "NAME_XXX_WAR" }
            attacker_war_goal = "wg_plunder"
        }
    }
}
```

战争目标选 `wg_plunder`（对任意国家可用）；`wg_independence` 属于附庸类，新国家不是附庸时用不了。

---

### 12.6 星球遍历一律用 `every_owned_colony`

**用户设定（2026-11-29）**：本项目所有“遍历自家殖民地”的脚本，统一写 `every_owned_colony` / `random_owned_colony` / `any_owned_colony`，不再使用 `every_owned_planet` / `random_owned_planet` / `any_owned_planet`。

理由：

- `*_owned_colony` 只给已殖民星球，语义直接，不需要再补 `limit = { is_colony = yes }` 这层过滤；
- 主权修正、叛军夺星、舰队停靠、满意度统计这些场景要的都是殖民地，不是荒芜行星或空间站；
- 一旦用了 `*_owned_planet`，就得手写 `is_colony = yes` 兜底，漏写就会把非殖民地也算进来。

例外（必须保留行星语义）：找荒芜行星、气态巨行星这类“非殖民地目标”时，用 `random_planet_within_border` 等行星选择器，不能换成 colony。

审计器不报这类问题，只能靠人读；本项已列入动工前必读清单。

---

### 12.7 `random < 0.x` 不是触发器

4.6 里 **没有** `random` 这个 trigger，原版 0 处使用。写在 `limit = { }` 里会得到：

```
Error in scripted trigger, cannot find: random
```

这条报错会打断整个 scripted effect 的执行，后面的内容全部不生效，但**不会**让游戏崩溃，只表现为“功能无声消失”。

正确的概率写法（在效果侧）：

```txt
every_owned_colony = {
    limit = { has_modifier = msi_dsai_pm_ms_joint }
    random_list = {
        20 = { set_owner = ... }
        80 = { }
    }
}
```

`random_list` 是 effect，能在星球作用域内逐个判定。概率与 `random < 0.2` 等价。

### 12.8 `create_country` 必须站在星球上

`create_country` 需要 **planet scope**。写在国家作用域会报：

```
Creating a country that needs at least one colony requires this effect to be in a planet scope
```

报错后建国静默失败，后续 `set_owner = event_target:新国家` 找不到目标，转移跳过；而 `remove_modifier` 照常执行——于是**主权凭空消失，地还在玩家手里**。这个症状很好认：主权修正没了、没新国家、没战争。

两个必须遵守的点：

1. **建国与转移放在同一支里**：`if = { limit = { exists = event_target:新国家 } ...转移... }`，建国失败就不转移，避免主权被剥掉。
2. **新国家用 `last_created_country` 抓**，不要用外层 `save_event_target_as` 中转：

```txt
random_owned_colony = {
    limit = { has_modifier = msi_dsai_pm_ms_member_$N$ }
    create_country = { ... }
    last_created_country = { save_event_target_as = msi_rebel_new }
}
```

### 12.9 叛军建国模板（实测跑通）

```txt
# 1. 判断有无可夺的殖民地
if = {
    limit = { any_owned_colony = { has_modifier = msi_dsai_pm_ms_member_$N$ } }
    # 2. 在随机一颗主权殖民地上建国（planet scope）
    random_owned_colony = {
        limit = { has_modifier = msi_dsai_pm_ms_member_$N$ }
        create_country = {
            name = random
            species = root.species          # 沿用原国主流物种
            type = default                  # 普通国家；adversary 会带特殊政体
            auto_delete = no
            flag = random
            authority = auth_democratic
            civics = random
            ethos = random
            effect = { shift_ethic = ethic_fanatic_militarist }   # 建国后改思潮
        }
        last_created_country = { save_event_target_as = msi_rebel_new }
    }
    # 3. 所有主权殖民地归新国家
    if = {
        limit = { exists = event_target:msi_rebel_new }
        every_owned_colony = {
            limit = { has_modifier = msi_dsai_pm_ms_member_$N$ }
            set_owner = event_target:msi_rebel_new
            set_controller = event_target:msi_rebel_new
            remove_modifier = msi_dsai_pm_ms_member_$N$
        }
        event_target:msi_rebel_new = {
            declare_war = {
                target = event_target:msi_rebel_old_owner
                name = { key = "NAME_MSI_REBEL_WAR" }
                attacker_war_goal = "wg_independence"
            }
        }
    }
}
```

要点：`homeworld` 不要写。原版 `homeworld` 只出现在 `create_species` 的参数里，当独立 effect 用是非法写法。建都在 planet scope 内由 `create_country` 自己处理。

### 12.10 面板列表的状态行用“互斥两行”实现

`success_text` 是**按顺序全部拼接**，不能在同一位置二选一。要让某一行在两种状态间切换，就把两行写成相邻的一对，各自带互斥条件：

```txt
success_text = {
    text = msi_dsai_ms_ov_line_1
    check_variable = { which = msi_dsai_ms_selected value = 0 }
    NOT = { check_variable = { which = msi_dsai_ms_dead_1 value = 1 } }
}
success_text = {
    text = msi_dsai_ms_ov_line_dead_1
    check_variable = { which = msi_dsai_ms_selected value = 0 }
    check_variable = { which = msi_dsai_ms_dead_1 value = 1 }
}
```

拼接顺序天然保证位置固定，两条只会命中一条。

### 12.11 判读“功能无声消失”的三步

遇到“本该发生的事没发生”，按这个顺序查：

1. **看 `error.log` 的运行期段**（不是加载段）：搜 `Error in scripted trigger`、`Wrong scope for effect`、`Creating a country`。这类错误不崩游戏，只在日志里留一行，很容易漏。
2. **找被跳过的语句**：效果链一旦报错就中断，报错点之前的语句生效、之后的全部不生效。用日志里的行号定位中断位置。
3. **确认作用域**：`set_owner`、`create_country`、`declare_war` 各有作用域要求，作用域错时静默失败。

---

## 13. 加载期崩溃的二分法（本轮实战记录）

### 13.1 症状特征

- 崩在进主菜单之前，`EXCEPTION_ACCESS_VIOLATION`，多次崩溃地址一致；
- `error.log` 里没有本模组文件的解析错误，只有别的模组的老问题；
- `setup.log` 最后一条是行星类型加载，之后十几秒无日志即崩。

这种形态说明是**数据解析期**的问题，靠日志定位不到，只能二分。

### 13.2 本轮有效的切分顺序

1. 停整份事件文件 → 能进：范围锁在事件；
2. 恢复事件，停 01:09 前后每一批改动（十六份修正 → 决议 → 本地化 → 事件 52 → 事件 49/51）；
3. 停效果文件里两组新代码（满意度年度增长 / 叛乱）→ 能进；
4. 恢复增长 → 能进；恢复叛乱入口 → 崩；拆到“调用缺失”→ 能进；恢复极简检查函数 → 崩；
5. 摘新闻分支、保留事件 51 → 仍崩；查原版发现 `news_event` 不存在 → 改成 `country_event`。

### 13.3 三条判读经验

- **“删调用能进”不等于调用无害**：也可能是被调用的定义本身有错，删掉调用只是绕开；
- **“加回能进”才算结论**：每一步都以“恢复后能进”为确认标准，不靠推断；
- **二分时注意缺口反噬**：停用 A 后引用 A 的 B 会变成新崩因，必须一起停（见 12.2）。

---

## 14. 记忆与检查制度（用户设定，2026-11-29）

### 14.1 记忆文件位置

项目记忆统一放在 `docs/` 下，人读与检查以这里为准：

| 文件 | 内容 |
|---|---|
| `docs/msi_dsai_project_memory.md` | 术语表、上下文资产、动工前必读清单（自 `.mem/config.md` 迁入） |
| `docs/msi_dsai_modding_skills.md` | 本文，13 节技能与红线 |
| `docs/msi_dsai_news_writing_notes.md` | 通讯社消息体写作方法（事件文本用，含模板与自检清单） |

`.mem/config.md` 保留为写作插件的运行配置（档位、自动维护区），内容与 `docs/msi_dsai_project_memory.md` 同步；两处不一致时以 `docs/` 为准。

### 14.2 每次动工前必须过一遍

1. 读 `docs/msi_dsai_project_memory.md` 的“动工前必读清单”；
2. 读本文件第 12 节语法红线；
3. 读本文件第 2 节五重校验；
4. 先审计拿基线，再动手。

### 14.3 事故处理

违反红线（例如用 `news_event`、写 `-@变量`、引用不存在的事件）按事故处理：先回滚到能启动的状态，再按第 13 节二分法定位，最后把新踩到的坑补进第 12 节。

---

## 怎么用这份文档

新会话开始时，先读这一份。遇到闪退先看第 4 节；改脚本前看第 1、2 节；加成员国照第 9 节的清单走；改完跑第 2 节的五项校验。

**下一步**：把这份文档加入你的常规流程——每次改完脚本，先跑五重校验，再回复用户“已改完”。

---

## 15. 联合政府会议与星球主权移交实战

### 15.1 复杂会议操作优先使用事件选项

会议面板里的“拉拢成员国”“移交主权”“制裁成员国”和“更换议席”都需要结束当前事件，再进入另一个事件。入口应使用原生 `option`，不要用 `effectButtonType` 直接替代事件跳转。子事件完成、取消或返回时，只允许通过一个 `after = { country_event = { id = msi_ms.10 } }` 打开会议窗口。

事件入口还应检查 `has_active_event`，避免同一国家重复堆叠会议事件。`.gui` 需要保留原版事件窗口的固定控件和可见关闭按钮，不能为了隐藏旧窗口而删掉骨架控件。

### 15.2 议席更换必须先同步状态

议席更换前先清理失效或重复议席，再确认轮值主席仍在活动议席内。存在空席时优先补空席，满席时只替换选中的非主席成员。支付影响力和凝聚力后，统一刷新议席、当前选中成员和满意度。这样可以避免“候选人可以选，但议席变量没有正确替换”的半完成状态。

### 15.3 主权修正采用幂等同步

星球主权移交时，先移除联合政府直辖修正和八个成员国主权修正，再添加当前归属对应的一个修正。收回主权、行星易主、成员国退出和旧存档修复都调用同一套清理逻辑。重算殖民地数量时，再按 `msi_dsai_ms_owner` 校正修正。未设置、非法或超出范围的归属统一回到联合政府直辖，避免前任主权修正残留。

### 15.4 在选择界面显示当前殖民地数量

显示数量前先在会议所在国作用域执行 `msi_dsai_ms_recount_colonies = yes`。国家变量可以由事件本地化直接读取，例如成员国一的选项文本使用 `[Root.Owner.msi_dsai_ms_planets_1]`，联合政府直辖使用 `[Root.Owner.msi_dsai_ms_planets_joint]`。`carrier_event` 只负责保存当前星球目标，计数变量仍由会议所在国维护。

主权选择界面应把数量写进每个成员国选项、收回主权选项和直辖选项。星球列表使用独立的 `seen`、`count`、`total` 和 `offset` 变量分页，选项名称从 `event_target` 读取实际星球名，不能把国家计数变量误当成星球列表索引。

### 15.5 这类改动的最低验证集

至少完成以下检查。先用项目解析器检查事件、效果、触发器、决议、按钮和 GUI，再跑模组扫描。随后运行火种计划、原语、红色和平和流浪星球四组回归脚本。最后执行 `git diff --check`，并确认中英文本地化都有 BOM、键名成对、数量文本同步。静态检查通过仍不等于实机点击验证，日志中必须明确记录尚未完成的实机步骤。

### 15.6 开局特殊殖民地要在回调前设置排除标记

`on_colonized` 可能在起源方舟初始化过程中进入成员国殖民地分配事件。只在 `initialize_arkship_starbase_effect` 之后设置 `home_arkship`，可能错过这次回调。开局载体标记应在初始化前设置，并在联合政府专属的起源分支给殖民地写专用星球标记。分配事件按该星球标记排除开局方舟，后续殖民地不会带此标记，仍正常询问主权归属。
