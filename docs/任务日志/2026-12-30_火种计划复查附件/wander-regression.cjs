// Run with node wander-regression.cjs. Only the script gates are evaluated here.
// Colony creation, conversion and carrier transfers are supplied as engine outcomes.
const assert = require('node:assert/strict')
const path = require('node:path')
const {read, parse, child, val, walk} = require('../2026-12-29_4.6.2闪退风险排查附件/lib.cjs')
function load(file) {
  const issues = []
  const tree = parse(read(path.resolve(__dirname, '../../..', file + '.txt')), file, issues)
  assert.deepEqual(issues, [])
  return tree
}
function all(parent, key) {
  const out = []
  walk(parent, n => { if (n.k === key) out.push(n) })
  return out
}
function one(parent, key) {
  const matches = all(parent, key)
  assert.equal(matches.length, 1, key)
  return matches[0]
}
let passed = 0
function test(name, run) {
  run()
  console.log('ok', ++passed, name)
}

// Fail on unsupported checks instead of assuming unfamiliar predicates succeed.
function permits(limit, scope) {
  assert.ok(limit && scope)
  return limit.c.every(n => {
    if (n.k === 'NOT') return !permits(n, scope)
    if (n.k === 'exists') return !!scope[n.v]
    assert.ok(Object.hasOwn(scope, n.k), 'unknown condition ' + n.k)
    if (n.c) return permits(n, scope[n.k])
    if (n.op === '>') return scope[n.k] > Number(n.v)
    if (n.op === '<=') return scope[n.k] <= Number(n.v)
    assert.equal(n.op, '=')
    return scope[n.k] === n.v
  })
}
const events = load('events/origin_events')
const event = i => events.c.find(n => val(n, 'id') === 'ethic_wander_planet.' + i)
const actions = load('common/on_actions/事件触发器')
const decisions = load('common/decisions/msi_dsai_decisions')
const memberEvents = load('events/msi_dsai_member_events')
const data = dir => load('common/' + dir + '/msi_dsai_wandering_planet')
const effects = data('scripted_effects')
const start = child(event(0), 'immediate')
const hulls = ['wandering_planet', 'msi_wp_city', 'msi_wp_fort']
const carrier = 'event_target:msi_wp_start_ship'
const old = 'event_target:msi_wp_original_capital'
const home = 'ECIwandering_planethomestar'
const shipSizes = n => all(n, 'is_ship_size').map(x => x.v)

test('start, arrival and loss use the expected on-action scopes', () => {
  for (const [hook, id, type] of [['on_game_start_country', 0, 'country_event'],
    ['on_entering_system', 3, 'ship_event'], ['on_ship_destroyed_victim', 4, 'country_event']]) {
    assert.equal(event(id).k, type)
    const routes = actions.c.filter(n => n.k === hook).flatMap(n => all(n, val(event(id), 'id')))
    assert.equal(routes.length, 1)
  }
  assert.equal(val(child(child(event(0), 'trigger'), 'capital_scope'), 'carrier_is_type'), 'planet')
  const designs = load('common/global_ship_designs/新增舰船预设计')
  const design = all(start, 'create_ship').find(n => child(n, 'design'))
  const model = designs.c.find(n => val(n, 'name') === val(design, 'design'))
  assert.equal(val(model, 'ship_size'), hulls[0])
  assert.equal('event_target:' + val(child(design, 'effect'), 'save_event_target_as'), carrier)
})

test('the starting arkship is marked before colonization setup and remains under joint sovereignty', () => {
  const ship = all(start, 'create_ship').find(n => val(n, 'design') === 'NAME_WANDERING_PLANET')
  assert.ok(ship)
  const effect = child(ship, 'effect')
  const mark = effect.c.find(n => n.k === 'set_carrier_flag' && n.v === 'home_arkship')
  const initialize = one(effect, 'initialize_arkship_starbase_effect')
  assert.ok(mark && mark.line < initialize.line)

  const joint = child(effect, 'colony')
  const condition = child(joint, 'if')
  assert.equal(val(child(child(condition, 'limit'), 'owner'), 'is_valid_coalition_government'), 'yes')
  assert.equal(val(one(condition, 'set_variable'), 'which'), 'msi_dsai_ms_owner')
  assert.equal(val(one(condition, 'set_variable'), 'value'), '0')
  assert.equal(val(one(condition, 'add_modifier'), 'modifier'), 'msi_dsai_pm_ms_joint')
  assert.equal(one(condition, 'set_planet_flag').v, 'msi_dsai_ms_wandering_start_joint')

  const prompt = memberEvents.c.find(n => val(n, 'id') === 'msi_ms.20')
  const exclusions = all(child(prompt, 'trigger'), 'NOT').map(n => n.c[0])
  assert.ok(exclusions.some(n => n.k === 'has_carrier_flag' && n.v === 'home_arkship'))
  assert.ok(exclusions.some(n => n.k === 'has_planet_flag' && n.v === 'msi_dsai_ms_wandering_start_joint'))
})

test('failed creation or capital handoff keeps the old planet and skips the flash timer', () => {
  const setup = child(start, 'if')
  const gate = child(setup, 'limit')
  const ship = {is_owned_by: 'root', colony: {is_planet_class: 'pc_wandering_planet'}}
  assert.ok(permits(gate, {[carrier]: ship}))
  for (const bad of [undefined, {...ship, colony: null}, {...ship, is_owned_by: 'foreign'}])
    assert.ok(!permits(gate, {[carrier]: bad}))
  const promote = child(setup, carrier + '.colony').c.find(n => child(n, 'set_capital'))
  assert.ok(!permits(child(promote, 'limit'), {pop_amount: 0}))
  assert.ok(permits(child(promote, 'limit'), {pop_amount: 3200}))
  const cleanup = setup.c.find(n => child(n, old))
  assert.ok(cleanup.line > promote.end)
  const before = {is_owned_by: 'root', carrier_is_type: 'planet', is_capital: 'no'}
  const after = {is_capital: 'yes', pop_amount: 3200}
  const ready = (a, b) => permits(child(cleanup, 'limit'), {[old]: a, [carrier + '.colony']: b})
  assert.ok(ready(before, after))
  for (const bad of [null, {...before, is_capital: 'yes'}, {...before, is_owned_by: 'foreign'},
    {...before, carrier_is_type: 'ship'}]) assert.ok(!ready(bad, after))
  assert.ok(!ready(before, {...after, pop_amount: 0}))
  assert.ok(!ready(before, {...after, is_capital: 'no'}))
  assert.equal(one(start, 'remove_planet'), child(cleanup, old).c.at(-1))
  assert.equal(val(one(start, 'country_event'), 'id'), val(event(1), 'id'))
  assert.ok(child(cleanup, 'country_event'))
})

test('each origin remembers its own home star and only unlocks settling away from home', () => {
  const system = one(start, 'solar_system')
  const flag = val(system, 'set_star_flag')
  assert.equal(flag, 'msi_wp_home_system@root')
  assert.equal(val(child(system, 'star'), 'save_event_target_as'), home)
  assert.equal(all(start, 'save_global_event_target_as').length, 0)
  const arrival = child(event(3), 'trigger')
  assert.deepEqual(shipSizes(arrival), hulls)
  assert.equal(val(child(child(arrival, 'from'), 'NOT'), 'has_star_flag'), flag.replace('@root', '@fromfrom'))
  const choice = child(event(3), 'option')
  assert.ok(all(choice, 'set_country_flag').some(n => n.v === 'msi_dsai_wander_settle_unlocked'))
})

test('city and fortress recheck their actual carrier at completion', () => {
  const sizes = load('common/ship_sizes/新增舰船类型')
  const planets = load('common/planet_classes/新增星球类型')
  const arkships = child(load('common/scripted_triggers/原版trigger扩写'), 'is_arkship_ship')
  for (const hull of hulls) {
    assert.ok(shipSizes(arkships).includes(hull))
    assert.equal(val(child(sizes, hull), 'carries_colony'), 'pc_' + hull)
  }
  for (const [i, name] of [[1, 'msi_wp_urbanize'], [2, 'msi_wp_fortify']]) {
    const decision = child(decisions, 'decision_' + hulls[i])
    const branch = one(child(decision, 'effect'), 'if')
    const limit = child(branch, 'limit')
    const ship = {is_ship_size: hulls[i-1], starbase: true}
    const ready = x => permits(limit, {is_planet_class: 'pc_' + hulls[i-1], carrier_is_type: 'ship', ship: x})
    assert.ok(ready(ship))
    for (const bad of [null, {...ship, starbase: false}, {...ship, is_ship_size: 'science'}]) assert.ok(!ready(bad))
    assert.equal(val(branch, name), 'yes')
    const effect = child(effects, name)
    assert.equal(val(effect, 'change_pc'), 'pc_' + hulls[i])
    assert.equal(one(effect, 'set_starbase_size').v, hulls[i])
    assert.equal(val(child(planets, 'pc_' + hulls[i]), 'district_set'), 'msi_wp')
  }
})

test('36 districts: delayed district set, partial conversion, mismatched set and exhausted slots', () => {
  const city = child(effects, 'msi_wp_urbanize')
  const exports = all(city, 'export_trigger_value_to_variable').filter(n => val(n, 'trigger') === 'num_districts')
  assert.deepEqual(exports.map(n => val(child(n, 'parameters'), 'type')), ['any', 'district_msi_wp_core'])
  const [before, after] = exports
  assert.ok(before.line < child(city, 'change_pc').line && after.line > child(city, 'validate_planet_buildings_and_districts').line)
  const deficit = one(city, 'subtract_variable')
  assert.equal(val(deficit, 'which'), val(before, 'variable'))
  assert.equal(val(deficit, 'value'), val(after, 'variable'))
  const loop = one(city, 'while')
  assert.equal(val(loop, 'count'), val(deficit, 'which'))
  const build = child(loop, 'if')
  assert.equal(val(build, 'add_district'), 'district_msi_wp_core')
  const restore = child(child(child(effects, 'msi_wp_restore_zone'), 'if'), 'limit')
  for (const [set, converted, free, expected] of [
    ['standard', 0, 36, 0], ['standard', 1, 35, 1], ['msi_wp', 0, 0, 0],
    ['msi_wp', 1, 2, 3], ['msi_wp', 17, 19, 36], ['msi_wp', 36, 0, 36]
  ]) {
    let core = converted
    for (let i = 0; i < 36 - converted; i++)
      if (permits(child(build, 'limit'), {uses_district_set: set, free_district_slots: free + converted - core})) core++
    assert.equal(core, expected)
    for (const value of [1, 2, 3]) {
      const state = {uses_district_set: set, has_district: core ? 'district_msi_wp_core' : null,
        check_variable: {which: 'msi_wp_slot', value}}
      assert.equal(permits(restore, state), set === 'msi_wp' && core > 0 && value <= 2)
    }
  }
})

test('each saved specialization maps to a zone accepted by both writable slots', () => {
  const city = child(effects, 'msi_wp_urbanize')
  const zones = data('zones'), slots = data('zone_slots')
  const core = child(data('districts'), 'district_msi_wp_core')
  const order = child(core, 'zone_slots').c.map(n => n.k)
  const restore = child(effects, 'msi_wp_restore_zone')
  const writes = all(restore, 'add_zone')
  assert.deepEqual(writes.map(n => Number(val(n, 'zone_slot'))), [1, 2])
  const saved = all(city, 'export_trigger_value_to_variable').filter(n => val(n, 'trigger') === 'num_zones')
  const mappings = all(city, 'msi_wp_restore_zone')
  assert.equal(saved.length, 14)
  assert.deepEqual(mappings.map(n => val(n, 'COUNT')), saved.map(n => val(n, 'variable')))
  for (const [i, mapping] of mappings.entries()) {
    const src = val(child(saved[i], 'parameters'), 'type')
    const dest = val(mapping, 'ZONE')
    assert.equal(dest, src === 'zone_urban' ? src : src.replace('zone_', 'zone_msi_wp_main_'))
    for (const write of writes) {
      assert.equal(val(write, 'district'), core.k)
      assert.equal(val(write, 'zone'), '$ZONE$')
      const slot = child(slots, order[Number(val(write, 'zone_slot'))])
      const sets = child(child(zones, dest), 'zone_sets')?.c || []
      assert.ok(child(child(slot, 'include'), dest) ||
        sets.some(s => child(child(slot, 'included_zone_sets'), s.k)), dest)
    }
  }
})

const settle = child(decisions, 'decision_msi_dsai_wandering_planet_settle')
const execute = child(child(child(settle, 'effect'), 'hidden_effect'), 'if')
const country = 'event_target:msi_dsai_wp_country'
const source = 'event_target:msi_dsai_wp_arkship'
const target = 'event_target:msi_dsai_wp_new_planet'
const success = child(execute, 'if')
test('settlement transfers the colony before any cleanup or reward and releases its lock on failure', () => {
  const transfer = one(execute, 'transfer_carrier')
  assert.equal(transfer, child(child(execute, target + '?'), 'transfer_carrier'))
  assert.equal(val(transfer, 'source'), source)
  assert.equal(val(transfer, 'target'), 'this')
  for (const flag of ['transfer_ownership', 'transfer_controller', 'merge_pops', 'destroy_colony'])
    assert.equal(val(transfer, flag), 'yes')
  assert.ok(success.line > transfer.end)
  for (const k of ['remove_ship_flag', 'destroy_fleet', 'add_tech_progress', 'add_research_option'])
    assert.equal(one(execute, k), one(success, k))
  assert.equal(val(child(success, source + '?'), 'remove_ship_flag'), 'home_wandering_planet')
  const unlock = child(execute, country)
  assert.ok(unlock.line > success.end)
  assert.equal(val(unlock, 'remove_country_flag'), 'msi_dsai_wandering_settling')
})
const colony = {is_colony: 'yes', is_owned_by: country}
for (const [name, planet, aboard, expected] of [
  ['planet creation failed', null, true, false],
  ['empty planet', {...colony, is_colony: 'no'}, false, false],
  ['foreign colony', {...colony, is_owned_by: 'foreign'}, false, false],
  ['source still populated', colony, true, false],
  ['complete transfer', colony, false, true]
]) test('settlement gate: ' + name, () => {
  assert.equal(permits(child(success, 'limit'), {[target]: planet, [source + '.colony']: aboard}), expected)
})

test('helium flash leaves one wreck per affected hull and spares surviving or nomadic countries', () => {
  const timer = one(event(1), 'country_event')
  assert.equal(val(timer, 'id'), val(event(2), 'id'))
  assert.equal(val(timer, 'days'), '9000')
  const flash = child(event(2), 'immediate')
  const system = child(child(flash, 'event_target:' + home + '?'), 'solar_system')
  const ships = child(system, 'every_ship_in_system')
  assert.deepEqual(shipSizes(child(ships, 'limit')), hulls)
  const wreck = one(ships, 'spawn_planet')
  assert.equal(val(wreck, 'class'), 'pc_shattered')
  assert.equal(val(wreck, 'location'), 'event_target:' + val(ships, 'save_event_target_as'))
  const clear = one(ships, 'remove_ship_flag')
  assert.equal(clear.v, one(event(4), 'has_ship_flag').v)
  assert.ok(wreck.end < clear.line && clear.line < one(ships, 'destroy_ship').line)
  assert.ok(ships.end < one(system, 'destroy_star_system').line)
  assert.equal(val(system, 'set_star_class'), 'sc_neutron_star')
  const end = child(flash, 'if')
  assert.equal(one(flash, 'destroy_country'), child(end, 'destroy_country'))
  for (const num_owned_colonies of ['0', '1']) for (const is_nomadic of ['yes', 'no'])
    assert.equal(permits(child(end, 'limit'), {num_owned_colonies, is_nomadic}),
      num_owned_colonies === '0' && is_nomadic === 'no')
})
