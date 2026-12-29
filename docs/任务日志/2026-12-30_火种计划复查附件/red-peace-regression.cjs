// Run with node red-peace-regression.cjs. This interprets selection limits and
// checks transfer instructions, not engine-side country creation or diplomacy.
const assert = require('node:assert/strict')
const path = require('node:path')
const {read, parse, child, val, walk} = require('../2026-12-29_4.6.2闪退风险排查附件/lib.cjs')
function load(file) {
  const errors = []
  const tree = parse(read(path.resolve(__dirname, '../../..', file)), file, errors)
  assert.deepEqual(errors, [])
  return tree
}
const red = load('events/ethic_rebuild_red_origin.txt')
const actions = load('common/on_actions/事件触发器.txt')
const goal = child(load('common/war_goals/ethic_war_goals.txt'), 'wg_imperial_war')
const union = 'event_target:previous_union', splinter = 'event_target:current_splinter'
function all(node, key) {
  const result = []
  walk(node, n => { if (n.k === key) result.push(n) })
  return result
}
let passed = 0
function test(name, fn) {
  fn()
  console.log('ok', ++passed, name)
}

// The fixture marks which planets belong to the old union. Only count these
// when evaluating count_owned_colony, even in mixed-ownership systems.
const colony = (owner = union, capital = false, flag) => ({owner, capital, flag})
const system = (...planets) => ({planets, capital: planets.some(p => p.capital)})
const capital = () => system(colony(union, true), colony())
function split(branch, systems) {
  const owned = systems.flatMap(s => s.planets).filter(p => p.owner === union)
  const exportCount = child(branch, 'export_trigger_value_to_variable')
  const divide = child(branch, 'divide_variable')
  assert.equal(val(exportCount, 'trigger'), 'count_owned_colony')
  assert.equal(val(exportCount, 'variable'), val(divide, 'which'))
  assert.equal(val(branch, 'floor_variable'), val(divide, 'which'))
  const worlds = Math.floor(owned.length / Number(val(divide, 'value')))
  function match(node, scope) {
    const run = n => {
      switch (n.k) {
        case 'OR': return n.c.some(run)
        case 'NOT': return !match(n, scope)
        case union: return match(n, union)
        case 'check_variable':
          assert.equal(scope, union)
          assert.equal(val(n, 'which'), val(divide, 'which'))
          assert.equal(child(n, 'value').op, '>=')
          return worlds >= Number(val(n, 'value'))
        case 'any_owned_colony': return owned.some(p => match(n, p))
        case 'any_system_planet': return scope.planets.some(p => match(n, p))
        case 'is_capital_system':
        case 'is_capital': return !!scope.capital === (n.v === 'yes')
        case 'has_carrier_flag':
        case 'has_star_flag': return scope.flag === n.v
        case 'is_colony': return !!scope.owner === (n.v === 'yes')
        case 'is_owned_by': return scope.owner === n.v
        default: assert.fail('Unexpected split condition at line ' + n.line + ': ' + n.k)
      }
    }
    return node.c.every(run)
  }
  const gate = branch.c.find(n => n.k === 'if' && child(n, 'every_system_within_border'))
  if (!match(child(gate, 'limit'), union)) return []
  const loop = child(gate, 'every_system_within_border')
  const pick = child(loop, 'random_system_planet')
  const transfer = child(child(pick, 'solar_system'), 'every_system_planet')
  return systems.filter(s => match(child(loop, 'limit'), s)).map(s => {
    // Every possible random choice must be a valid old-union colony.
    const options = s.planets.filter(p => match(child(pick, 'limit'), p))
    assert(options.length && options.every(p => p.owner === union && !p.capital))
    return s.planets.filter(p => match(child(transfer, 'limit'), p))
  })
}

for (const [id, hook] of [[1991], [8194, 'on_war_won'], [8195, 'on_war_lost']]) {
  const event = red.c.find(n => val(n, 'id') === 'red_origin.' + id)
  const immediate = child(event, 'immediate')
  const branch = immediate.c.find(n => child(n, 'export_trigger_value_to_variable')) || immediate
  const loop = all(branch, 'every_system_within_border').find(n => child(n, 'random_system_planet'))
  const pick = child(loop, 'random_system_planet')
  const sys = child(pick, 'solar_system')
  test(id + ' only capital system with multiple colonies, empty and foreign systems', () => {
    assert.deepEqual(split(branch, [capital(), system({}), system(colony('third'))]), [])
  })
  test(id + ' one successor per eligible system, no foreign transfers', () => {
    const a = colony(), b = colony(), c = colony()
    assert.deepEqual(split(branch, [capital(), system(a, {}, colony('third'), b), system(c)]), [[a,b],[c]])
    assert.equal(all(branch, 'create_country').length, 1)
    assert(child(pick, 'create_country'))
    assert.equal(val(child(sys, 'every_system_planet'), 'set_owner'), splinter)
    assert.equal(val(child(sys, 'add_claims'), 'who'), union)
    assert.equal(val(child(child(sys, 'if'), 'starbase'), 'set_owner'), splinter)
    assert.equal(val(child(child(sys, 'else'), 'create_starbase'), 'owner'), splinter)
    for (const repeat of all(branch, 'while')) assert.equal(val(repeat, 'count'), '3')
  })
  test(id + ' protected systems unlock at four and six old-union colonies', () => {
    for (const i of [2, 3]) {
      const planet = colony(union, false, 'soviet_union_planet_' + i)
      const target = system(planet)
      target.flag = 'soviet_union_system_' + i + '_flag'
      const home = capital()
      while (home.planets.length < 2 * i - 2) home.planets.push(colony())
      assert.deepEqual(split(branch, [home, target, system(colony('third'))]), [])
      home.planets.push(colony())
      assert.deepEqual(split(branch, [home, target]), [[planet]])
    }
  })
  test(id + ' original country selected before assigning systems', () => {
    const save = branch.c.find(n => n.k.startsWith('save_') && n.v === 'previous_union')
    assert(save && save.line < loop.line)
    if (hook) {
      // In both war callbacks ROOT is the intervention leader and FROM the
      // original overlord. The situation callback instead runs on the union.
      assert.equal(branch.k, 'from')
      assert(child(child(actions, hook), 'events').c.some(n => n.k === val(event, 'id')))
      assert.equal(val(child(child(event, 'trigger'), 'from'), 'has_origin'), 'origin_red_satellite_overlord')
      assert.equal(val(child(child(event, 'trigger'), 'fromfrom'), 'has_war_flag'), '819_war')
    } else assert.equal(branch, immediate)
  })
  test(id + ' successor assets, contacts and capital perimeter use the old union', () => {
    const source = hook ? union : 'root'
    const create = child(pick, 'create_country')
    const effect = child(create, 'effect')
    assert.equal(val(create, 'species'), source + '.species')
    assert.equal(val(child(effect, 'copy_techs_from'), 'target'), source)
    assert.equal(val(child(child(effect, source), 'random_owned_fleet'), 'set_owner'), splinter)
    assert.equal(val(effect, 'establish_communications_no_message'), source)
    assert.deepEqual(all(effect, 'has_communications').map(n => n.v), [source, splinter, source])
    assert.deepEqual(all(effect, 'has_active_first_contact_with').map(n => n.v), [source])
    const neighbor = child(loop, 'every_neighbor_system')
    assert.equal(val(child(all(neighbor, 'any_system_planet').find(n => val(n, 'is_capital') === 'yes'), 'owner'), 'is_same_value'), source)
    const distances = all(loop, 'distance').map(n => val(n, 'source'))
    assert.equal(distances.filter(x => x === source + '.capital_scope').length, 4)
    assert.equal(distances.filter(x => x === splinter + '.capital_scope').length, 4)
    if (id === 8194) {
      assert.equal(val(child(branch, 'join_alliance'), 'who'), 'root')
      assert.equal(val(immediate.c.find(n => n.k === 'root' && child(n, 'save_global_event_target_as')),
        'save_global_event_target_as'), 'new_union')
    }
    if (id === 8195) {
      const leader = child(branch, 'event_target:captial_leader?')
      assert.equal(val(child(leader, union), 'assign_leader'), 'prev')
      assert.equal(val(child(immediate, 'leader'), 'unassign_leader'), 'this')
    }
  })
}

test('status quo assigns reciprocal claims once per opposing system per invocation', () => {
  const peace = child(goal, 'on_status_quo')
  assert.equal(val(goal, 'set_defender_wargoal'), goal.k)
  assert.equal(all(peace, 'every_system_within_border').length, 2)
  assert.equal(all(peace, 'add_claims').length, 2)
  assert.equal(all(peace, 'while').length, 0)
  for (const [owner, other] of [['root','from'], ['from','root']]) {
    const side = child(peace, owner)
    const claim = child(child(side, 'every_system_within_border'), 'add_claims')
    assert.equal(val(claim, 'who'), other)
    assert.equal(val(claim, 'show_notification'), 'no')
    const cleanup = child(side, 'if')
    assert.equal(val(child(cleanup, 'limit'), 'has_country_flag'), 'government_in_power')
    assert.equal(val(cleanup, 'remove_country_flag'), 'government_in_power')
  }
})
console.log('Passed:', passed)
