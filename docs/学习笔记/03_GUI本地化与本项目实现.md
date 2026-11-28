# 03 GUI / 本地化 / 本项目实现速查

> 来源：`Stellaris_GUI_编写参考 (1).md`（4.5.2 编写、仍适用于 4.6 的元素字典，1487 行）+ 语法大全第 14 章 + 本 mod 的 interface/、common/button_effects/、localisation/ 实样。

## 一、界面三层结构

| 层 | 文件 | 作用 |
|---|---|---|
| 贴图注册 | `interface/*.gfx` | 把 .dds 注册成 `GFX_xxx` 精灵（不注册 = 紫方块/空白） |
| 布局 | `interface/*.gui` | `guiTypes` 容器树：窗口→容器→控件 |
| 逻辑 | `common/button_effects/*.txt` | 按钮的 `effect="名"` 在这里定义成脚本效果（触发器 + 效果），是"纯数据 UI"的关键 |

### 1.1 .gfx 最小写法

```txt
spriteTypes = {
    spriteType = {
        name = "GFX_CVB_setting_button"
        texturefile = "gfx/interface/CVB_setting/CVB_setting_button.dds"
        effectFile = "gfx/FX/buttonstate_onlydisable.shader"
        noOfFrames = 3            # 按钮三态图（普通/悬停/按下）
    }
    corneredTileSpriteType = {    # 九宫格可拉伸底图
        name = "GFX_CVB_setting_scroll_bg"
        size = { x = 12 y = 12 }
        texturefile = "gfx/interface/CVB_setting/CVB_setting_scroll_bg.dds"
        borderSize = { x = 4 y = 4 }
    }
}
```

硬规则：`name` 必须 `GFX_` 开头；`texturefile` 用正/反斜杠都行、从 mod 根目录算；分帧图给 `noOfFrames`；动画/扫描光在参考文档里有 animation 写法；`alwaysTransparent = yes` 用于不挡点击的背景层。

### 1.2 .gui 最小写法（取自本 mod `interface/设置面板.gui`）

```txt
guiTypes = {
    containerWindowType = {
        name = "CVB_mod_settings_ui"
        size = { width = 1600 height = 900 }
        moveable = yes
        orientation = center
        origo = center                     # 以中心为原点定位

        background = {
            name = "background"
            quadTextureSprite = "GFX_CVB_setting_background"
            position = { x = 0 y = 0 }
        }
        buttonType = {
            name = "close"
            quadTextureSprite = "GFX_CVB_text_close_button"
            Orientation = "UPPER_RIGHT"
            clicksound = "back_click"
            shortcut = "ESCAPE"
        }
        instantTextBoxType = {
            name = "alien_message"
            font = "malgun_goth_24"
            text = "CVB_settings_intro"
        }
    }
}
```

控件类型（详见参考文档第 8 章）：`containerWindowType` 窗口、`containerType` 子容器、`iconType` 图片、`instantTextBoxType` 静态文本、`textBoxType` 可滚动文本、`buttonType`/`effectButtonType` 按钮、`OverlappingElementsBoxType` 叠层、`scrollbarType` 滚动条、`listboxType` 列表。
关键属性：`position` / `size`（像素，支持 `{ width/height }` 或 `{ x/y }` 两种写法）、`orientation`、`origo`、`moveable`、`spriteType`/`quadTextureSprite`、`font`、`clicksound`、`shortcut`。
参考文档强调的几条坑（务必对照原文档）：
1. **图标最终显示尺寸由 scale 决定，不是 size**；
2. 可拉伸底图必须用 **九宫格精灵**（`corneredTileSpriteType` + `borderSize`），否则拉伸变形；
3. 按钮三态需要 `noOfFrames = 3` + 对应 shader；
4. **事件窗口必须包含 31 个固定名称的控件**、区划条目也有固定控件名，改名/删控件会导致窗口不显示；
5. 界面不缩放：1080p 调好的坐标到 4K/2K 会偏，至少测 1920×1080 与 2560×1440。

### 1.3 动态 UI：custom_gui + button_effects

事件里写 `custom_gui = "界面名"` 即可把 .gui 里定义的窗口挂到事件上；按钮点击走 `effect="button_effect 名"`，在 `common/button_effects/xxx.txt` 里定义：

```txt
# common/button_effects/设置面板.txt 的模式
difficulty_a_effect = {
    potential = { ... }
    effect = { set_variable = { which = Game_difficulty value = 1 } ... }
}
difficulty_a_box_effect = {        # 只做高亮框，不改状态
    potential = { hidden_trigger = { FROM = { ... } } }
    effect = { }
}
```

工程铁律：**.gui 里每个 `effect="名"` 都必须有同名 button_effect 定义**，否则按钮点了没反应且不报错（上一轮修了 28 个未定义名）。同理 `custom_gui` 引用的窗口必须存在，否则事件打开空/报错。

### 1.4 DDS 规格

UI 图标用 .dds；带透明 DXT5（BC3），无透明 DXT1；尺寸按 vanilla 同类素材（理念 28×28、科技/建筑 52×52 或 128×128、事件图 450×150~1280×720）；需要缩小显示时生成 mipmap；sRGB。PNG 只是源图，游戏读 DDS（本 mod 里 426 张与 DDS 同名的 PNG 是导出源图，发布包可删）。

## 二、本地化（中文 Mod 半条命）

目录/文件名：`localisation/simp_chinese/xxx_l_simp_chinese.yml`（旧式扁平根目录也能读，新项目别用）。**UTF-8 with BOM**，BOM 缺失 = 方块字/乱码/裸键。

```yml
l_simp_chinese:
 CVB_civic_desc:0 "他们相信：文明真正的疆域，是它能记住多远。\n\n§Y档案值§!每月 +1。"
 CVB_event.001.a:0 "§H启动§!星列自动化（£energy£ 100）"
 CVB_dyn:0 "[Root.GetName]的[This.GetName]：$CVB_value$"
 CVB_pop_desc:0 "§Y[pop_cat_civilian.GetName]§! 对此感到不安。"
```

规则：`key:0 "文本"`（冒号后数字是版本号，写 0）；英文双引号成对，正文内引号用中文引号；`\n` 换行；`§Y/§H/§R/§G/§B …§!` 颜色；`£energy£` 资源图标；`$KEY$` 引用另一条本地化；`[Root.GetName]/[This.GetName]/[Owner.GetName]` 脚本化名字。缺 key 玩家会看到裸键名，用 `toggle_string_id` 定位。
命名：事件 `<id>.name/.desc/.a`，理念/科技 `对象ID_desc`，修正 `前缀_modifier_语义`，工具提示 `前缀_tooltip_语义`。
动态文本：`common/scripted_loc` 的 `defined_text` + `localization_key`，每个分支都要有兜底。

本 mod 本地化现状：29 个 yml / 约 8,497 条 key；`main_2_l_simp_chinese.yml` 是 421KB 的原版中文整包覆盖；`CVB_fixtext_l_simp_chinese.yml` 是上一轮把硬编码中文 fail_text 迁出来新建的。

## 三、本项目（晨曦：宇宙之忆）的脚本实样与惯例

### 3.1 文件地图（想改什么去哪）

| 想改 | 去哪 |
|---|---|
| 开局奖励/主线 | `events/新主线.txt`、`common/on_actions/CVB_action.txt` |
| 方舟舰船/槽位 | `common/ship_sizes/常规舰船.txt`、`section_templates/`、`starbase_buildings/` |
| 科罗迪亚主线 | `events/CVB_Korodia.txt`、`common/megastructures/` |
| 星球/区划/岗位 | `common/planet_classes/`、`districts/`、`zones/`、`pop_jobs/` |
| 科技/飞升 | `common/technology/Sss_tech.txt`、`ascension_perks/` |
| 界面 | `interface/*.gui` + `common/button_effects/*.txt`（必须成对改） |
| 本地化 | `localisation/simp_chinese/CVB_*.yml`（注意 BOM 与重复 key） |

### 3.2 on_actions（钩子编织）

```txt
# common/on_actions/CVB_action.txt —— 注意注释写明各钩子的作用域
on_game_start_country = { events = { CVB_new_event.1 } }
on_ship_built        = { events = { CVB_Stardust_in_the_mortal_world_event.6 CVB_Korodia.10 } }
on_ship_disabled     = { events = { The_Starship_Never_Forget_ship.003 The_Key_of_Korodia_Ark.001 } }
on_ship_destroyed_perp = { events = { CVB_Stardust_in_the_mortal_world_event.4 } }
```

on_actions 是**合并**语义：不能删除/修改原版条目里的内容，只能新增同名条目并入自己的事件。

### 3.3 scripted_effects（可复用效果 + 巨构/氛围物）

```txt
# common/scripted_effects/CVB_effects.txt
CVB_starlit_citadel_start_effect = {
    capital_scope.solar_system = {                 # 作用域链：首都→星系
        spawn_megastructure = {
            type = deep_space_citadel_0
            owner = event_target:CVB_country
            planet = star
            graphical_culture = event_target:CVB_country
            orbit_distance = trigger:inner_radius
            orbit_angle = 0
        }
    }
}
```
事件/按钮里直接 `CVB_starlit_citadel_start_effect = yes` 调用。文件里还大量使用 `create_ambient_object`（3D 氛围效果）、`optimize_memory`、`event_target:` 单例（`event_target:CVB_country` 全包引用 57 次）。

### 3.4 科技（3 阵营科技线，4.6 写法）

```txt
# common/technology/Sss_tech.txt
EU_Technology_LV0 = {
    cost = 6000
    area = engineering
    tier = 5
    category = { EU_category }
    is_custom_tech_1 = yes          # 自定义标记（配合 UI/筛选）
    is_reverse_engineerable = no
    weight = 10
    prerequisites = { "tech_zero_point_power" }
    potential = { }
    modifier = { }
    technology_swap = {             # 4.6 的科技互换写法
        name = EU_Technology_LV0
        inherit_icon = yes
        trigger = { OR = { is_ai = yes } }
        modifier = { }
    }
    ai_weight = { factor = 0 }
}
```

### 3.5 事件与命名空间

```txt
namespace = CVB_WQ_event
carrier_event = { id = CVB_WQ_event.002  is_triggered_only = yes  hide_window = yes
    immediate = { every_country = { create_message = { type = "STAR_DESTROYED" localization = "..." days = 30 target = root ... } } }
}
```
本 mod 的命名空间/区段：`CVB_new_event`（开局）、`CVB_Korodia`（科罗迪亚）、`Prequel_plot`（前传局势）、`The_Key_of_Korodia_Ark`、`The_Starship_Never_Forget_ship`、`Sss_event`（星列援助）、`CVB_WQ_event`、`CVB_Stardust_in_the_mortal_world_event`。

### 3.6 本 mod 的命名与目录惯例（照做）

- 对象/文件前缀：`CVB_`（少数历史文件用 `Sss_`、`ZX_`、`EU_Technology_` 或中文名，属历史包袱）。
- flag/变量：`CVB_` 或语义名（`has_CVB_mod` 是留给外部 MOD 的探测标记）。
- 一个类别一个文件（`common/districts/Brilliant_City_districts.txt` 等），大文件按功能再拆。
- 中文文件名能用、启动器能读，但**新增文件建议用英文前缀**，避免打包/跨平台问题。
- 缺图标不会崩（error.log 一行 "Did not find an icon"），别为占位图标卡进度。

### 3.7 动这个 mod 前的检查（结合 FIXES.md 的教训）

1. 先整包备份；改动文件先复制到 `_fix_backup/`。
2. 检查 0 字节/全 NUL 文件（曾导致界面、本地化整块消失）。
3. 改 .gui 必须同步补/删 button_effects 定义，别留悬空 `effect=`。
4. 新增对象检查三处一致：对象 ID、本地化 key、`GFX_` sprite 名。
5. yml 保持 UTF-8+BOM+LF，引号成对，不写裸键。
6. 不要整文件覆盖原版（本 mod 已覆盖 29 个 `ship_sizes/00_*.txt` 等，冲突面很大）；新增内容另建 `CVB_*.txt`。
7. 事件加 `is_triggered_only = yes`，挂 `on_actions`，不要每日轮询。
8. 发布前把 `_quarantine/`、`_fix_backup/`、`废弃/`、美术源文件（*.png 同名、*.xcf/*.psd/*.bak）移出包。
