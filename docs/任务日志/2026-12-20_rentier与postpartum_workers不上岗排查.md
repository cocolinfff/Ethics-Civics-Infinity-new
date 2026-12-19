# 2026-12-20 rentier / postpartum_workers 阶级无人上岗排查

## 结论

**直接原因在 `common/pop_jobs/ethic_other_jobs.txt` 两个岗位的 `possible` 块：**

```txt
possible = {
    OR = {
        is_shackled_robot = yes
        is_non_sapient_robot = yes
    }
    ...
}
```

Stellaris 的 `possible` 顶层条件之间是 **AND**；这里的 `OR` 要求人口必须“是受限机器人或非智慧机器人”。普通有机人口全部不满足；而机器人即使满足这一段，又会被前面的：

- `rentier`：`possible_pre_triggers = { is_sapient = yes }` 与 `possible_precalc = can_fill_ruler_job`
- `postpartum_workers`：`possible_precalc = can_fill_specialist_job`

拦下（`can_fill_ruler_job` / `can_fill_specialist_job_trigger` 会检查 `can_think`、机械种族/合成人公民权等）。结果是**没有任何人口能同时通过两套条件**，岗位槽位存在但永远没人上岗。

该 `OR` 是提交 `2e59ff9c 4.5fix`（2026-09-24）加进去的；原版精英/专家阶级岗位没有这种“必须为机器人”的顶层条件。本次已把两个岗位的 `OR` 改为 `NOR`，即“排除受限机器人与非智慧机器人”，保留原本想排除这类机器人的意图：

- `rentier`：`possible` 的 `OR` → `NOR`
- `postpartum_workers`：`possible` 的 `OR` → `NOR`

修改文件：`common/pop_jobs/ethic_other_jobs.txt`。

## 与原版精英 / 专家阶级的对照

### 原版人口阶级（`common/pop_categories/00_social_classes.txt`）

| 项目 | 原版 `ruler`（精英） | 原版 `specialist`（专家） |
|---|---|---|
| `rank` | 4 | 3 |
| `change_job_threshold` | 1.14 | 1.07 |
| `job_reshuffle_interval` | 13 | 7 |
| `weight` | 3 | 2 |
| `leader_background_weight` / `leader_background_ethic_weight` | 有 | 有 |
| `automation_resources` | 有 | 有 |
| `pop_group_modifier` | 有 | 有 |
| `allow_resettlement` / `pop_categories/resettlement_costs` | 有 | 有 |
| `social_classes_triggered_modifiers` 等 | 有 | 有 |
| `swappable_data` | 有 | 有 |
| `resources.category` | `pop_category_rulers` | `pop_category_specialists` |

### 本模组两个新阶级的当前结构

- `rentier`（rank 4）：
  - 已具备 `change_job_threshold = 1.14`、`job_reshuffle_interval = 13`（工作区里用户刚补上）；
  - 具备 `weight`、`triggered_*_modifier`、`pop_group_modifier`、`inline_script`、`resources`；
  - 缺少原版精英阶级的 `leader_background_weight`、`leader_background_ethic_weight`、`automation_resources`；
  - `allow_resettlement = always no`，且未接 `resettlement_costs`（可能是故意让食利者不能自由迁徙，非上岗阻塞）。
- `postpartum_workers`（rank 3）：
  - 具备 `change_job_threshold = 1.25`、`weight = 2`、`pop_group_modifier`、`allow_resettlement = yes`、`resettlement_costs`；
  - 缺少原版专家的 `job_reshuffle_interval = 7`（有 `change_job_threshold`，但没写间隔）；
  - 缺少 `leader_background_weight` / `leader_background_ethic_weight` / `automation_resources`。

这些缺失影响的是领袖背景权重、行星自动化、重新择业频率等，**不是“完全没人上岗”的直接原因**。

### 原版岗位写法 vs 本模组岗位写法

- 原版 `politician`（精英岗）只有 `possible_pre_triggers` + `possible_precalc = can_fill_ruler_job`，**没有** `possible` 里的机器人条件。
- 原版 `bureaucrat`（专家岗）使用 `possible_precalc = can_fill_specialist_job`， `possible` 里是 `complex_specialist_job_check_trigger = yes` 之类的通用检查，没有 `OR = { is_shackled_robot ... is_non_sapient_robot }`。
- 本模组两个岗位的 `category` 与 pop category 同名（`rentier`、`postpartum_workers`），`possible_precalc` 也正确调用了原版精英/专家判定；问题只是额外加了反转的机器人条件。

## 另发现的结构性偏差（不直接导致无人上岗，建议后续处理）

1. **新阶级的 `resources.category` 没有使用专属经济类别**
   - `rentier` 的 `resources.category = pop_category_rulers`；
   - `postpartum_workers` 的 `resources.category = pop_category_specialists`；
   - 但 `common/economic_categories/..._common_categories.txt` 已定义 `pop_category_rentiers`、`pop_category_postpartum_workers`，且 `common/species_rights/living_standards/ethic_rebuild_living_standards.txt` 中大量使用 `pop_category_rentiers_consumer_goods_upkeep_add`、`pop_category_postpartum_workers_consumer_goods_upkeep_add` 等修正。
   - `error.log` 中对应出现：
     - `Missing economic category Localization Key: pop_category_rentiers`
     - `Missing economic category Localization Key: pop_category_postpartum_workers`
     - `Generated 'add'/'mult' modifiers ... pop_category_rentiers ... is never used from script`
   - 这段历史可追到 `ad7981a5 食利者与脱产者回归`，当时把 `unemployment_resources` 改成了 `pop_category_rulers` / `pop_category_specialists`。它影响生活水平与阶级产出修正，**不影响岗位是否有人**。

2. **岗位的 `resources.category` 未使用 `planet_rentier`**
   - 两个岗位目前都是 `resources.category = planet_civilians`；
   - 经济类别文件里另有 `planet_rentier`（图标 `job_rentier`），本地化 `planet_rentier: "$job_rentier$与$job_postpartum_workers$"` 也指向这两个岗位；
   - `error.log` 出现 `Missing modifier icon ... mod_job_rentier_produces_mult.dds` 等提示。
   - 这影响岗位产出归属和对应 modifier，不影响 `possible` 判定。

3. **`postpartum_workers` 的换岗提示文案用了精英阶级条件**
   - `swappable_data.default.condition_string = RULER_JOB_TRIGGER`，但它是 `possible_precalc = can_fill_specialist_job` 的专家岗；原版专家岗用 `SPECIALIST_JOB_TRIGGER`。只是 UI 提示不符。

4. **`postpartum_workers` 缺 `job_reshuffle_interval`**
   - 原版专家为 7；当前只写了 `change_job_threshold = 1.25`。不影响初始能否上岗。

## 校验

- 修改后的 `common/pop_jobs/ethic_other_jobs.txt` 花括号配平（335/335）；
- `stellaris_mod_audit` 该文件 0 error / 0 warning，只有既有 scripted variable 解析 note；
- 仅改动两处 `OR` → `NOR`，工作区里用户未提交的 `rentier` 的 `change_job_threshold` / `job_reshuffle_interval` 等改动保留；
- 尚未进游戏实测。建议进游戏后确认：给一个普通有机人口帝国加上 `job_rentier_add` / `job_postpartum_workers_add` 对应的理念或政策，观察两个岗位是否立刻出现并有人口进入。
