# 04 原版 planet / colony 用法速查

> 来源：**原版 4.6.0 本体文件实测**（`E:\GAME\steamapps\common\Stellaris` 的 `common/` + `events/`），外加原版自带的 4 份 4.6 官方 README：`colony_types/00_README.txt`、`deposits/99_README_DEPOSITS.txt`、`pop_jobs/00_README.txt`、`README_TRIGGERED_MODIFIERS.txt`。
> **统计口径**：本文数字一律是 `grep -rhow` **单词边界**口径的出现次数。别用 `-o` 子串口径——`random_planet` 就是这么被 `find_random_planet` 虚增成 22 的，实际独立出现 **0** 次。

---

## 一、30 秒速览：先记住这 9 条

| # | 事实 | 数字 / 证据 |
|---|---|---|
| 1 | **planet 是"天体"，colony 是"已殖民对象"**，不是同一层概念 | 判定殖民状态用 `is_colony = yes`，533 处 |
| 2 | **4.6 新增 carrier（载体）抽象层**：殖民地的载体二选一，行星或船 | `carrier_is_type = planet` / `= ship`，28 处 |
| 3 | **没有 `every_planet`、没有 `random_planet`**，别凭直觉写 | 单词边界均 0 处；那 149 次是 `every_owned_planet`，22 次是 `find_random_planet` |
| 4 | **行星事件的主力是 `carrier_event`，不是 `planet_event`** | 定义 1115 : 14，调用 774 : 1；`planet_event` 的 14 个全是 `hide_window`，弹不了窗 |
| 5 | 判定"这颗星球归谁"用 `is_owned_by = <国家>`，**没有 `is_owned`** | `has_owner` 705 处、`is_owned_by` 112 处、`is_owned` 0 处 |
| 6 | 殖民地"类型"（designation）共 **101** 个，权重最高者胜 | `common/colony_types/` 6 个定义文件 |
| 7 | `pm_*` 行星修正在原版只是**刷取规则**，真正的数值在 `static_modifiers` | 71 个 `pm_*` 条目，`modifier = "xxx"` 是字符串指针不是数值块 |
| 8 | 想给行星挂一点产出，最轻的载体是 **deposit** | 593 个 `d_*` 定义，`add_deposit` 2018 处 |
| 9 | 4.6 的舒适度 / 住房是按**千级**给量 | `col_capital` 里 `planet_amenities_add = 1000`、`planet_housing_add = 1000` |

---

## 二、planet / colony / carrier 三者是什么关系

一句话：**planet 是地方，colony 是"有人住的地方"，carrier 是"承载殖民地的那个东西"。**

```
country ──owner──▶ colony ──carrier──▶ planet（行星殖民地）
                     │                 ship（船殖民地，游牧方舟）
                     └── colony_type（101 个里选 1 个）

未殖民的天体：planet，但没有 colony
```

- **planet**：任何天体，包括没人的。`has_owner = no` 就是无主。
- **colony**：已殖民对象。4.6 里它不一定是行星——游牧方舟也是殖民地。
- **carrier**：原版 README 反复用 "colony carrier" 这个词指"载体"（`common/deposits/99_README_DEPOSITS.txt:3-37`、`common/situations/99_README_SITUATIONS.txt:81-82`）。它是 4.6 为了同时支持行星殖民地和船殖民地而抽出来的一层。

所以写脚本时先问自己一句：**我要的是"这块地方"，还是"这个殖民地"？**

- 要遍历所有行星（含没人的）→ 用 planet 侧迭代器
- 要遍历自己已殖民的地方 → 用 colony 侧迭代器，天然排除无主星球
- 要一个能同时兼容方舟的逻辑 → 用 carrier 层（`carrier_is_type`、`carrier_event`）

> 这是简化模型：引擎内部还有更深的分层，但从写脚本的角度，这三层的边界就够用了。

---

## 三、迭代器全表（原版实测计数）

### 3.1 planet 侧

| 迭代器 | 作用域 | 次数 | 用途 |
|---|---|---|---|
| `any_system_planet` | system | 677 | 当前星系里的行星 |
| `random_system_planet` | system | 667 | 同上，随机取一 |
| `any_owned_planet` | country | 491 | 本国行星（含未殖民的） |
| `random_owned_planet` | country | 263 | 同上，随机取一 |
| `every_system_planet` | system | 237 | 当前星系全部行星 |
| `every_owned_planet` | country | 149 | 本国全部行星 |
| `any_planet_within_border` | country | 103 | 边境内的行星（含无主的） |
| `random_galaxy_planet` | 任意 | 91 | 全银河随机 |
| `every_planet_within_border` | country | 49 | 边境内的行星 |
| `every_galaxy_planet` | 任意 | 21 | 全银河遍历 |
| `ordered_owned_planet` | country | 19 | 有序遍历 |
| `any_galaxy_planet` | 任意 | 19 | 全银河任一 |
| `every_controlled_planet` | country | 4 | 实际控制的行星（占领区也算） |
| **`every_planet`** | — | **0** | **不存在** |
| **`random_planet`** | — | **0** | **不存在** |

还有两个"查找型"，不是遍历块、是返回值：

| 名字 | 次数 | 说明 |
|---|---|---|
| `find_closest_planet` | 192 | 找最近的行星 |
| `find_random_planet` | 22 | 随机找一颗行星 |

### 3.2 colony 侧

| 迭代器 | 作用域 | 次数 |
|---|---|---|
| `any_owned_colony` | country | 88 |
| `any_system_planet_colony` | system | 68 |
| `every_owned_colony` | country | 52 |
| `random_owned_colony` | country | 45 |
| `every_system_planet_colony` | system | 40 |
| `every_system_ship_colony` | system | 16 |
| `any_system_ship_colony` | system | 16 |
| `ordered_owned_colony` | country | 5 |
| `random_system_ship_colony` | system | 1 |
| `random_system_planet_colony` | system | 1 |
| `ordered_system_planet_colony` | system | 1 |
| **`every_colony` / `random_colony`** | — | **0（不存在）** |

注意第三步的命名规律：**planet colony / ship colony 是分开的两族**。想连方舟一起遍历，原版没有一条万能迭代器，得自己写两条或用 carrier 层。

### 3.3 三个最常踩的坑

1. **`every_planet` 不存在。** 想"某国所有行星"写 `every_owned_planet`，想"边境内的"写 `every_planet_within_border`，想"全银河"写 `every_galaxy_planet`，想"当前星系"写 `every_system_planet`。
2. **`home_planet` 在 633 次里只有 55 次是作用域块。** 其余是物种数据里的字段：`home_planet = SPEC_Shazarak_planet`（`common/species_names/machine_names.txt:10`）。所以别看到计数多就以为它能随便切。
3. **`capital_scope` 1564 次是全原版最常用的行星入口**，从国家作用域直接进首都行星。想从国家跳到"首都所在星系"用 `capital_scope.solar_system`（本项目 `03` 号笔记里有实例）。

---

## 四、触发器：哪些是真的，哪些是幻觉

### 4.1 殖民状态与归属

| 触发器 | 写法 | 次数 | 说明 |
|---|---|---|---|
| `is_colony` | `is_colony = yes` | 533 | **判断是否已被殖民，就用它** |
| `is_owned_by` | `is_owned_by = root` | 112 | 判断是否属于某国，实参是国家作用域 |
| `has_owner` | `has_owner = no` | 705 | 有没有主人（布尔） |
| `is_capital` | `is_capital = yes` | 574 | 是否首都 |
| `is_occupied_flag` | `is_occupied_flag = yes` | 113 | 是否被占领（事件 pre_triggers 里也用这个名） |

占领状态下 owner 与 controller 会分离。要区分"谁的"和"谁实际占着"，用 `owner` / `controller` 两个作用域分别取，原版脚本里没有 `has_controller` 这个触发器（实测 0 处）。

判断归属的标准写法（原版实证）：

```txt
any_owned_colony = {
    limit = { is_owned_by = root }
    ...
}
```

### 4.2 行星物理属性

| 触发器 | 写法 | 次数 |
|---|---|---|
| `is_planet_class` | `is_planet_class = pc_relic`（引号可省） | 3640 |
| `planet_size` | `planet_size >= 10`（数值比较） | 157 |
| `has_deposit` | `has_deposit = d_dust_caverns` | 835 |
| `has_planet_modifier` | `has_planet_modifier = "pm_high_gravity"` | 140 |
| `has_planet_flag` | `has_planet_flag = megastructure` | 1244 |
| `is_moon` | `is_moon = no` | 116 |
| `is_artificial` | `is_artificial = yes` | 191 |
| `free_housing` | `free_housing <= 1000`（数值比较） | 140 |
| `colonizable_planet` | `colonizable_planet = no` | 49 |
| `can_colonize` | `can_colonize = { who = root status = yes }` | 3 |

### 4.3 殖民地类型（designation）

| 触发器 | 写法 | 次数 | 说明 |
|---|---|---|---|
| `has_designation` | `has_designation = col_mining` | 246 | 最常用，直接写类型 key |
| `colony_type` | `colony_type = col_pre_ftl_stone` | 2 个文件 | 单值比较，大量比较时用 `OR` 堆 |
| `is_special_colony_type` | `is_special_colony_type = no` | 42 | 是否特殊殖民地类型 |
| `uses_district_set` | `uses_district_set = habitat` | 302 | 该行星用哪套区划 |
| `carrier_is_type` | `carrier_is_type = planet` / `= ship` | 28 | 载体是行星还是船 |
| `owner_or_space_owner` | `owner_or_space_owner = { ... }` | 167 | **所有者或"空间所有者"**，方舟类逻辑必须用它 |

`owner_or_space_owner` 是 4.6 为游牧方舟新增的：船殖民地没有"行星所有者"，只有"空间所有者"。看到 `owner_or_space_owner? = { ... }` 里那个问号，意思是"没有主也照常判定"。

### 4.4 原版 0 处的名字 + 正确替代

这张表是本篇最值钱的部分——下面每一个"想当然"的写法，在原版里出现次数都是 0：

| 你可能想写 | 实测 | 原版真正在用的 |
|---|---|---|
| `is_colonized = yes` | **0** | `is_colony = yes` |
| `is_owned = yes` | **0** | `is_owned_by = <国家>` / `has_owner` |
| `has_controller` | **0** | 取 `controller` 作用域自己比较 |
| `num_pops` | **0** | 行星人口用 `pop_amount`（如 `pop_amount > 500`），国家人口用 `count_owned_pop_amount`；`count_pop_group` 也是 0 处 |
| `add_planet_flag` | **0** | `set_planet_flag`（555 处） |
| `add_planet_modifier` | **0** | `add_modifier`（4194 处） |
| `remove_planet_modifier` | **0** | `remove_modifier`（1636 处） |
| `change_planet_class` | **0** | `change_pc`（571 处） |
| `set_planet_name` | **0** | `set_name`（380 处） |
| `add_planet_stability` | **0** | 修正字段 `planet_stability_add` + `add_modifier` |
| `every_planet` / `random_planet` | **0** | 见 3.1 的替代表 |
| `colonize = yes` | **0** | 原版没有单句殖民效果；走殖民船或 `set_owner` + `set_capital` |

**为什么这些名字会"记得起来"？** 因为它们大多在 3.x 存在过，4.0 改架构时被替换掉了。`num_pops` 就是 4.0 人口重做的牺牲品（`01` 号笔记也把 `num_pops` 列为判断旧教程的关键词）。

---

## 五、事件：carrier_event 已经取代 planet_event

### 5.1 数量对比（决定性证据）

| 事件类型 | `events/` 里的定义数 | 效果里的调用数 |
|---|---|---|
| `country_event` | 5528 | — |
| **`carrier_event`** | **1115** | **774** |
| `ship_event` | 1025 | 490 |
| `system_event` | 73 | — |
| **`planet_event`** | **14** | **1** |
| `pop_event` | **0**（4.0 起废，改 `pop_group_event`） | — |

定义 1115 : 14（约 **80 : 1**），效果里的调用 774 : 1。4.6 把行星侧事件几乎全搬到了 `carrier_event`。

### 5.2 三类事件字段对照

统计口径：每个字段被多少个事件定义使用（`events/` 全目录）。

| 字段 | `carrier_event` | `planet_event` | `ship_event` |
|---|---|---|---|
| `option` | 1220 | **0** | 1330 |
| `id` | 1104 | 14 | 1024 |
| `is_triggered_only` | 1076 | 14 | 1022 |
| `desc` | 930 | **0** | 1031 |
| `immediate` | 747 | 14 | 645 |
| `picture` | 724 | **0** | 807 |
| `title` | 723 | **0** | 864 |
| `trigger` | 646 | 3 | 285 |
| `location` | 622 | **0** | 795 |
| `show_sound` | 599 | **0** | 666 |
| `hide_window` | 382 | **14** | 159 |
| `pre_triggers` | **208** | 0 | **0** |
| `trackable` | 131 | 0 | 129 |
| `event_chain` | 120 | 0 | 217 |
| `after` | 119 | 0 | 121 |

三条结论，按重要性排：

1. **`planet_event` 已经退化成纯后台类型。** 14 个定义全部 `hide_window = yes`，`title` / `desc` / `option` / `picture` 全是 0。想弹窗给玩家看行星事件，原版一个范例都没有——要窗口就用 `carrier_event`。
2. **`pre_triggers` 现在主要给 `carrier_event` 用。** 208 处；`ship_event`、`planet_event`、`system_event` 都是 0，`country_event` 只有 3 处。官方文档 `000_added_pre_triggers_to_planet_events.txt` 讲的是行星事件，实际落点跑到了 carrier 上。
3. **`carrier_event` 字段最全。** 窗口、图片、音效、`location`、`after`、`event_chain` 全齐，是"天体类事件"的全能容器。

### 5.3 THIS 和 FROM 是什么

原版直接在事件头部用注释写明作用域，抄它的原文最保险：

```txt
# Fired whenever a new owner is set for a planet, following a war or through trade
# This = Planet scope
# From = Country scope (new owner)
# FromFrom = Country scope (previous owner, if any)
carrier_event = {
```

（`events/nomads_events_1.txt:20-24`）

归纳成表：

| 事件类型 | THIS | FROM |
|---|---|---|
| `carrier_event` | 载体本身（行星上就是 planet scope，方舟上就是 ship） | 触发源（on_action 的根作用域，或排事件的调用者） |
| `planet_event` | 行星 | 同上 |
| `country_event` | 国家 | 同上 |

`carrier` 的边界比"行星或船"更宽。实测见过恒星：

```txt
# Fired by on_arkship_stellar_ignition
# THIS = planet
# FROM = triggering fleet
carrier_event = {
	id = nomads.4500
```

（`events/nomads_events_1.txt:13411-13416`）

这个事件里直接判断 `is_star = yes`，说明 THIS 落在一颗恒星上。所以更准确的说法是：carrier 是"能被事件作用的天体或船"。这是从实例反推的边界，官方 README 只讲了"殖民地的载体"这一种用法。

### 5.4 怎么触发：调用语法

三类事件的调用写法一样：

```txt
carrier_event = { id = ancrel.4000 days = 30 random = 90 }
carrier_event = { id = ancrel.40181 days = 720 }
carrier_event = { id = ancrel.4031 days = 1 }
```

（`events/ancient_relics_arcsite_events_1.txt:3751`、`:4519`、`:5234`）

| 参数 | 含义 |
|---|---|
| `id` | 目标事件 id，必填 |
| `days` | 固定延迟天数 |
| `random` | 在 `days` 之上再随机 0~N 天 |

递归调用自己就是靠这个：`carrier_event = { id = mymod.100 days = 90 }`。

### 5.5 pre_triggers：事件级性能开关

`events/000_added_pre_triggers_to_planet_events.txt` 是一份 45 行的纯文档，专门讲这件事。核心原文：

```txt
# pre_triggers are fast triggers that are tested before full triggers
# they are meant to be fast and quickly exclude planets from events
# they take the form of yes/no question, if an entry is not included it will be ignored.
```

可用的 7 个键：`has_owner`、`is_homeworld`、`original_owner`、`is_ai`、`has_ground_combat`、`is_capital`、`is_occupied_flag`。

实测使用频次（`events/` 全目录）：

| 键 | 次数 |
|---|---|
| `has_owner` | 197 |
| `has_ground_combat` | 143 |
| `original_owner` | 139 |
| `is_homeworld` | 131 |
| `is_ai` | 108 |
| `is_capital` | 105 |
| `is_occupied_flag` | 19 |

**要点**：写进 `pre_triggers` 的键才参与快速排除，没写的自动忽略。它是"性能优化"，不是"完整条件"——复杂条件仍然要写 `trigger = { }`。

### 5.6 选型与可抄模板

先选型，再抄模板：

| 场景 | 用哪个 |
|---|---|
| 纯后台的行星逻辑 | `carrier_event`（原版主流）；`planet_event` 也能跑，但没有范例可抄 |
| 要弹窗给玩家看 | `carrier_event`，原版 `planet_event` 全部无窗口 |
| 要兼容游牧方舟 | 只能 `carrier_event` |
| 船（非殖民地）的事件 | `ship_event` |
| 国家事件 | `country_event` |

无窗口（做后台逻辑用这个，最省事，不需要本地化）：

```txt
planet_event = {
	id = mymod.100
	hide_window = yes
	is_triggered_only = yes

	trigger = {
		has_planet_flag = mymod_marked
	}

	immediate = {
		add_deposit = mymod_deposit_xxx
		planet_event = { id = mymod.100 days = 90 }   # 90 天后再触发自己
	}
}
```

这段用 `planet_event` 演示，它仍然合法（原版那 14 处都在跑）。但同类逻辑原版大多写成 `carrier_event`。要兼容游牧方舟，把开头类型名换掉即可，其余字段完全一样。

有窗口（要弹给玩家看，必须补本地化）：

```txt
carrier_event = {
	id = mymod.200
	title = "mymod.200.name"
	desc = "mymod.200.desc"
	picture = GFX_evt_planet_city

	is_triggered_only = yes

	option = {
		name = mymod.200.a
		add_modifier = { modifier = mymod_buff days = 360 }
	}
}
```

注意：`carrier_event` 带窗口的原版实例在 `events/ancient_relics_arcsite_events_1.txt:2339`（`ancrel.2025`），`title` / `desc` 结构齐全，可以对着抄。

---

## 六、colony_type：殖民地类型的完整规则

这是殖民地系统的核心。原版 README（`common/colony_types/00_README.txt`）讲得比任何教程都清楚。

### 6.1 选择机制（README 原文翻译）

> 引擎保留所有 `potential` 通过的条目，然后取 `weight_modifier` **最高**的那个。平手时归先加载的。二者都在 colony 作用域求值，FROM 是控制国。**手工指定的类型会覆盖自动挑选，直到它的 `potential` 不再通过。**

三个后果：

1. `potential` 是"有没有资格"，`weight_modifier` 是"有多想选它"。
2. 权重是**全局横向比较**的，不是各自独立打分。
3. 想"只要有资格就必选"，就把 `base = 1000`（`col_resort` 就是这么干的）。

### 6.2 `col_city` 完整原文（标准形态）

```txt
col_city = {
	icon = GFX_colony_type_urban

	potential = {
		owner_or_space_owner? = {
			is_regular_empire = yes
			is_nomadic = no
		}
		NOR = {
			uses_district_set = city_world
			uses_district_set = ring_world
			uses_district_set = habitat
			uses_district_set = cosmogenesis_world
		}
		is_special_colony_type = no
		is_capital = no
		NOT = { is_planet_class = pc_nanotech }
	}

	inline_script = {
		script = colony_types/colony_type_planet_modifier
		MODIFIER = trader_jobs_bonus_workforce_mult
	}

	ai_building_set_affinity = {
		trade = 3.0
	}

	weight_modifier = {
		modifier = {
			add = @stickiness_low
			has_designation = col_city
		}
		modifier = {
			has_any_trade_zone = yes
			add = @zone_rural
		}
		inline_script = {
			script = colony_types/shared_weights_urban
		}
	}
}
```

（`common/colony_types/00_colony_types.txt:9-50`）

### 6.3 字段表（以 README 为准）

| 字段 | 作用域 / 值 | 说明 |
|---|---|---|
| `potential` | colony scope，FROM = 控制国 | 门禁。同时决定"是否出现在玩家列表里"，以及"手动选择何时失效" |
| `weight_modifier` | 值 | 基础值 + 修正块，整体读成一个纯权重 |
| `icon` | sprite key | 不写就用 define `COLONY_TYPE_DEFAULT_SPRITE` |
| `planet_modifier` | 修正块 | 生效期间给的静态修正 |
| `triggered_planet_modifier` | 带 `potential` 的修正 | 条件修正，如银河社区决议 |
| `triggered_planet_pop_group_modifier_for_all` | 修正 | 对每个 pop group 都生效 |
| `triggered_planet_pop_group_modifier_for_species` | — | **引擎解析但不生效**，原版 0 个条目用它，别写 |
| `custom_tooltip` | 本地化 key | **原版 0 个条目在用**，写它没意义 |
| `ai_building_set_affinity` | `建筑集 = 倍率` | AI 建筑倾向，≤1 不生效，只能加分 |
| `ai_resource_conversion` | 资源倍率表 | 改写区划岗位的类型才需要 |

### 6.4 权重技巧：`@stickiness` 防抖

变量定义不在 colony_types 目录里，在：

```txt
# Colony type weight variables (moved from 00_colony_types.txt)
@stickiness = 10
@stickiness_low = 3
@zone_rural = 10
@rural_max_size = 13
@rural_over_max_size = -20
```

（`common/scripted_variables/100_scripted_variables_colony_types.txt:1-6`）

README 的解释：权重是互相比较的，所以每个条目在"当前已经是自己"时给自己加 `@stickiness`，防止两个权重接近的类型来回抖动（`00_README.txt:12-13`）。

实测分布：101 个条目里 **65 个用了 `@stickiness`**，7 个用 `@stickiness_low`（本来就不吃香的类型，如 `col_city`）。

还有一个反直觉的实测结论：**101 个 `weight_modifier` 里，34 个只写 `base`，67 个只写修正块，同时写两者的 0 个**。也就是说原版是二选一，没有"base 打底再叠加修正"的范例。

### 6.5 本地化：三件套

README 明确规定了 key 形态：

```txt
#	<key>		name
#	<key>_desc	mechanical description
#	<key>_tt	flavor text, shown delayed in the tooltip
```

实例（`localisation/simp_chinese/megacorp_l_simp_chinese.yml:3387-3389`）：

```txt
 col_city: "城市星球"
 col_city_tt: "雄城万仞，闾阎扑地之星球。"
 col_city_desc: "提升£trade£§S贸易额§!产出。"
```

要点：
- `_desc` 是机制说明（一句话，带资源图标宏），`_tt` 是风味文字（延迟显示）。
- 缺 key 就直接把 key 原文打出来，不会崩——所以漏本地化表现为"屏幕上出现英文 key"。
- 目录里遗留的 `col_*_custom` 字符串是 `custom_tooltip` 的老古董，现在没人用了。

### 6.6 改类型：两个词，别记错

| 用途 | 正确写法 | 原版次数 | 不存在的 |
|---|---|---|---|
| 判断当前类型 | `has_designation = col_mining` | 246 | `has_colony_type`（0 处） |
| 设置类型 | `set_colony_type = col_habitat_fortress` | 12 | `change_colony_type`（0 处） |

```txt
	effect = {
		set_colony_type = col_habitat_fortress
	}
```

（`common/decisions/02_special_decisions.txt:3013`）

---

## 七、行星三件套：planet_classes / planet_modifiers / deposits

### 7.1 planet_classes：行星"种类"的定义

`common/planet_classes/` 有 12 个文件、**69 个** `pc_*` 定义。`pc_continental` 的骨架（`00_planet_classes.txt:233-284`）：

```txt
pc_continental = {
	entity = "continental_planet"
	entity_scale = @planet_standard_scale
	icon = GFX_planet_type_continental
	icon_large = GFX_planet_type_continental_big

	climate = "wet"
	initial = yes

	planet_size = { min = @habitable_planet_min_size max = @habitable_planet_max_size }
	moon_size = { min = @habitable_moon_min_size max = @habitable_moon_max_size }

	colonizable = yes
	district_set = standard
	chance_of_ring = 0.2
	carry_cap_per_free_district = @carry_cap_normal
}
```

两个实测结论：
- `habitability` **不在** planet_classes 里（实测 0 处）。可居住性写在物种/特质/行星偏好那一侧。
- `planet_size` 是**区间**（`min` / `max`），不是固定值；`is_planet` 的作用域比较和 `planet_size` 的数值比较是两码事。

### 7.2 planet_modifiers 的坑：它只是"刷取规则"

`common/planet_modifiers/00_planet_modifiers.txt` 有 71 个 `pm_*`，但**里面几乎没有数值**：

```txt
pm_mineral_rich = {
	spawn_chance = {
		base = 100
		modifier = { factor = 3 num_modifiers > 2 }
	}
	modifier = "mineral_rich"      # ← 字符串指针，指向 static_modifiers
}
```

真正的数值在 `common/static_modifiers/00_static_modifiers.txt`：

```txt
hazardous_weather = {
	pop_environment_tolerance = -0.10
	pop_happiness = -0.05
	planet_jobs_energy_produces_mult = 0.20
	district_generator_max_add = 4

	icon = "gfx/interface/icons/planet_modifiers/pm_hazardous_weather.dds"
	icon_frame = 2
}
```

（`00_static_modifiers.txt:387-395`）

**所以**：`common/planet_modifiers/` 管"这颗星球会不会随机带上这个修正"，`common/static_modifiers/` 管"带上之后具体加什么"。`icon` 也在 static_modifiers 那边，不在 planet_modifiers 里（实测 0 处）。

顺带一个原版怪现象：`common/planet_modifiers/` 里 71 个 `pm_*` 键，和 `static_modifiers` 里 51 个 `pm_*` 键，**两套名字不重合**。抽查 `pm_low_gravity`、`pm_mineral_rich` 等在 static_modifiers 里全部 0 命中。原版也没写过 `add_modifier = { modifier = pm_low_gravity }` 这种调用，所以别自己发明。

### 7.3 deposit：给行星挂修正最轻的载体

`common/deposits/` 有 **593 个** `d_*`。一个标准条目：

```txt
d_arid_highlands = {
	is_for_colonizable = yes
	use_for_min_max_adjustments = yes

	category = deposit_cat_energy

	planet_modifier = {
		district_generator_max_add = 1
	}

	potential = {
		is_dry_non_volcanic = yes
	}

	drop_weight = {
		weight = @deposit_chance_high
		modifier = { factor = @deposit_chance_planet_type_bonus  is_dry = yes }
	}
}
```

（`common/deposits/01_planetary_deposits.txt:5-35`）

关键点：
- deposit 的 `planet_modifier` **直接内联写修正键**，不像 `pm_*` 那样中转。
- `icon` 的值是**另一个 deposit 的 key**（复用它的图标），不是 gfx 路径。例：`icon = d_rockworm_hive_dig`。
- `remove_deposit = yes` 是**清空全部 deposit** 的写法，别以为 `= yes` 是笔误。
- `add_deposit` 2018 处、`remove_deposit` 149 处，是最常用的行星效果之一。

挂载/移除行星表现的两条路，选一条就好：

| 路线 | 定义位置 | 挂载 | 卸下 |
|---|---|---|---|
| 走 deposit | `common/deposits/` 内联 `planet_modifier` | `add_deposit = xxx` | `remove_deposit = xxx` |
| 走静态修正 | `common/static_modifiers/` 写数值块 | `add_modifier = { modifier = xxx days = -1 }` | `remove_modifier = xxx` |

---

## 八、自动化三目录（colony_automation）

三个目录各管一段，靠 `category` 字符串串起来：

| 目录 | 内容 | 数量 |
|---|---|---|
| `common/colony_automation/` | 常规自动化方案 | 18 文件 / 27 条目 |
| `common/colony_automation_categories/00_categories.txt` | 类别清单（决定行星面板里出现哪些类） | 13 个类别 |
| `common/colony_automation_exceptions/00_crisis_exceptions.txt` | 紧急建造（不受 game rule 限制） | 22 条目 |

最小自动化条目：

```txt
automate_mining_planet = {
	category = "planet_automation_designation_construction"

	available = {
		has_mining_designation = yes
	}

	prio_districts = {
		district_mining
		district_hab_mining
	}

	buildings = {
		1 = { building = building_crystal_mines }
		2 = { building = building_mineral_purification_plant }
	}
}
```

（`common/colony_automation/00_mining_automation.txt:1-34`）

三点规律：
1. **关联方向是单向的**：自动化用 `available` 里的 `has_designation` / `has_*_designation` 去读殖民地类型；colony_type 定义里**没有任何字段反向指向自动化**。
2. `buildings` 里的数字是**优先级序号**，不是数量。
3. 类别定义可以是个空块（`planet_automation_deficit_restriction = {}`），空块等于"始终显示"。

---

## 九、on_actions：殖民相关的钩子

`common/on_actions/00_on_actions.txt` 里与殖民直接相关的 8 个：

| 钩子 | 行号 | 作用域 | 说明 |
|---|---|---|---|
| `on_colonization_started` | 1299 | — | 开始殖民流程 |
| `on_colonized` | 1326 | **Scope = Carrier** | 殖民完成 |
| `on_initialize_advanced_colony` | 705 | colony / FROM = country | 开局额外殖民地的初始化 |
| `on_auto_colony_type_changed` | 3202 | This = Colony | 自动指定类型变了，**函数体为空，原版无人订阅** |
| `on_colony_ownerless` | 3458 | Colony | 殖民地变成无主 |
| `on_colony_transfer` | 3479 | Colony，FROM = 新主，FROMFROM = 旧主 | 易主（战争或交易） |
| `on_colony_conquer` | 3540 | Colony，FROM = 新主 | 征服（会**额外**触发一次，与 transfer 叠加） |
| `on_colony_destroyed` | 1376 | — | 殖民地在清空 owner 之前触发 |

原版 0 处的钩子（别照旧教程写）：`on_colony_established`、`on_colony_type_changed`。

要注意 `on_colonized` 的作用域注释写的是 **Carrier**，不是 Planet——又一次印证 carrier 这层抽象。

---

## 十、5 个可以直接抄的模板

### 模板 1：给本国每个殖民地加一个修正

```txt
country_event = {
	id = mymod.300
	hide_window = yes
	is_triggered_only = yes

	immediate = {
		every_owned_colony = {
			limit = {
				NOT = { has_modifier = mymod_buff }
			}
			add_modifier = { modifier = mymod_buff days = 360 }
		}
	}
}
```

### 模板 2：只挑某种类型 + 某种行星类型

```txt
random_owned_colony = {
	limit = {
		has_designation = col_mining
		is_planet_class = pc_continental
	}
	owner = { add_resource = { minerals = 200 } }
}
```

### 模板 3：判断"这颗星球是不是我的"

```txt
trigger = {
	is_colony = yes
	is_owned_by = root          # 注意不是 is_owned = yes
}
```

### 模板 4：行星事件里给它挂 deposit

```txt
carrier_event = {
	id = mymod.400
	hide_window = yes
	is_triggered_only = yes

	immediate = {
		add_deposit = mymod_deposit_spring
		set_planet_flag = mymod_spring_added
	}
}
```

### 模板 5：遍历全银河找无主可殖民行星

```txt
every_galaxy_planet = {
	limit = {
		has_owner = no
		colonizable_planet = yes
	}
	...
}
```

---

## 十一、回到本项目：这些用法怎么用得上

| 需求 | 该用的东西 | 备注 |
|---|---|---|
| 按行星挂思潮相关效果 | deposit 的 `planet_modifier`（项目现有 `d_ethic_society` 就是这条路） | 比 `add_modifier` 更不容易和别的 mod 打架 |
| 遍历本国殖民地做统计 | `every_owned_colony` / `random_owned_colony` | 天然排除无主星球，比 `every_owned_planet` 干净 |
| 判断某殖民地是不是首都 | `is_capital = yes` | 原版 574 处，可靠 |
| 殖民地类型相关效果 | `has_designation` + `set_colony_type` | 只有这两个是对的 |
| 给星球加舒适度/住房 | `planet_amenities_add` / `planet_housing_add` | 4.6 按千级给量，参见 `col_capital` 的 1000 |
| 写"殖民完成时"的效果 | `on_colonized` 或 `carrier_event` | 作用域是 Carrier，不是 Planet |

**一个必须提醒的数值口径**：本项目记忆里写的是"舒适度基础单位是三位数（百级）"，但原版 `col_capital` 实测是 `planet_amenities_add = 1000`、`planet_housing_add = 1000`。也就是说**首都级给量是千级**，普通建筑在百级。设计时按"普通 += 100~400、顶级 = 1000"这个梯度走，别把 1000 当常态。

---

## 十二、三十秒自检清单

写完一段行星/殖民地代码，用这 6 条过一遍：

1. 我遍历的是 planet 还是 colony？要"有人住的"就该用 colony 侧。
2. 有没有写 `every_planet` / `random_planet`？有就是错的。
3. 判断归属写的是 `is_owned_by`，不是 `is_owned`。
4. 判断殖民状态写的是 `is_colony`，不是 `is_colonized`。
5. 挂修正用的是 `add_modifier`，不是 `add_planet_modifier`。
6. 事件类型：要弹窗、要兼容方舟、要用 `pre_triggers`，都写 `carrier_event`。`planet_event` 只剩 14 处，全是无窗口的后台事件。
