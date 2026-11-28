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

**复发记录**：2026-11-28 又发现 `common/on_actions/msi_dsai_member_on_actions.txt` 整体乱码，且部分注释行被合并（行尾合并会连带吞掉紧跟的事件挂接）。已整份重写，用 `read` 工具（UTF-8）复核通过。结论：**任何一次脚本读写之后，都要用 `read` 工具重新读一遍目标文件**，不能只看脚本自己的输出是「成功」。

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

### 5.3 面板里的按钮用 `effectButtonType`

```gui
effectButtonType = {
    name = "msi_dsai_ms_btn_transfer"
    position = { x = ... y = ... }
    spriteType = "GFX_..."  
    effect = "msi_dsai_ms_btn_transfer"
}
```

对应的 `common/button_effects/` 里定义 `potential` / `allow` / `effect`。`effect` 里执行脚本**不会关闭面板**，这是“选国→操作→重开面板”不用反复弹窗的关键。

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

制裁：点“制裁成员国”→ 打开 `msi_ms.47` → 8 个候选选项（排除发起国/主席/有障碍地块的国家）→ 选完执行效果并重开面板。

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

**事故**：8 国全员轮换主席（每年 +1、10 年一换），而活动议席只有 3 席。`chair_skip` 只跳过「首都割据地块封锁」，不检查是否在席，于是第一次轮换后主席有 5/8 概率落到席外成员国——玩家看到「主席不是执行委员会成员」。

**修复三件套**：

1. 触发器 `msi_dsai_ms_chair_in_seat`：判断当前主席是否等于 seat_1/2/3 之一（`check_variable` 的 value 可以直接写另一个变量名）；
2. `chair_skip` 的跳过条件改成 `OR = { 首都封锁; NOT = { chair_in_seat } }`；
3. `chair_advance` 在 8 次顺延之后加兜底：仍不在席就落到 `seat_1`，再同步主席增益。

**通用教训**：任何「按编号轮换」的机制，都要先确认它的取值范围与真正有资格的集合一致。3 席对 8 国这种规模差，必然在轮换中暴露。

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

## 怎么用这份文档

新会话开始时，先读这一份。遇到闪退先看第 4 节；改脚本前看第 1、2 节；加成员国照第 9 节的清单走；改完跑第 2 节的五项校验。

**下一步**：把这份文档加入你的常规流程——每次改完脚本，先跑五重校验，再回复用户“已改完”。
