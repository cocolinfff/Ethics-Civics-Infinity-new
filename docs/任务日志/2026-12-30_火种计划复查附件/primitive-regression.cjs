// Run with node primitive-regression.cjs. Evaluate only the selected script
// conditions. The engine still decides event precedence, contacts and ownership.
const assert = require('node:assert/strict')
const path = require('node:path')
const {read, parse, child, val, walk} = require('../2026-12-29_4.6.2闪退风险排查附件/lib.cjs')
const root = path.resolve(__dirname, '../../..')
function load(file) {
  const issues = []
  const tree = parse(read(path.join(root, file)), file, issues)
  assert.deepEqual(issues, [])
  return tree
}
const origins = load('events/origin_events.txt')
const actions = load('common/on_actions/事件触发器.txt')
const care = 'taking_care_of_god'
const iron = 'eci_origin_galaxy_iron_curtain'
const situation = child(load('common/situations/ethic_taking_care_of_gods.txt'), care)
const primitive = child(load('common/country_types/ethic_country_types.txt'), 'eci_primitive')
const contact = child(load('events/0000_first_contace.txt'), 'first_contact_event')
const get = (node, ...keys) => keys.reduce(child, node)
const event = id => {
  const matches = origins.c.filter(x => val(x, 'id') === id)
  assert.equal(matches.length, 1, id)
  return matches[0]
}
let passed = 0, failed = 0
function test(label, fn) {
  try {
    fn()
    console.log('ok', ++passed, label)
  } catch (error) {
    console.error('FAIL', label, error.message)
    failed++
  }
}

// Unknown terms fail the test rather than silently treating a new limit as true.
function matches(block, scope) {
  function check(term) {
    const {k, v} = term
    switch (k) {
      case 'OR': return term.c.some(check)
      case 'NOT': return !matches(term, scope)
      case 'exists': return !!v.split('.').reduce((current, key) => current?.[key], scope)
      case 'is_normal_starbase': return scope.normal === (v === 'yes')
      case 'is_country_type': return scope.type === v
      case 'has_origin': return scope.origin === v
      case 'has_technology': return scope.technologies.includes(v)
      case 'any_owned_ship': return scope.ships.some(ship => matches(term, ship))
      case 'any_owned_design': return scope.designs.some(design => matches(term, design))
      case 'is_ship_size': return scope.size === v
      case 'owner':
      case 'contact_country': return !!scope[k] && matches(term, scope[k])
      case 'has_communications':
        assert.equal(v, 'root.contact_country')
        return scope.known
      default: throw Error('unsupported condition ' + k)
    }
  }
  return block.c.every(check)
}

test('both startup events and the iron curtain technology hook have one registration', () => {
  for (const [action, id] of [
    ['on_game_start_country', iron + '.0'], ['on_game_start_country', care + '.0'],
    ['on_tech_increased', iron + '.2']
  ]) {
    assert.equal(event(id).k, 'country_event')
    assert.equal(get(actions, action, 'events').c.filter(x => x.k === id).length, 1)
  }
})
test('situation stage entries and failure dialogue reach the intended country', () => {
  assert.equal(val(get(event(care + '.0'), 'immediate', 'start_situation'), 'type'), care)
  for (const [stage, step] of [[5, 4], [6, 5]]) {
    const entry = get(situation, 'stages', 'stage_' + stage, 'on_first_enter', 'situation_event')
    assert.equal(val(entry, 'id'), care + '.' + step)
    assert.equal(event(val(entry, 'id')).k, 'situation_event')
  }
  const failure = get(situation, 'on_fail', 'hidden_effect', 'owner', 'country_event')
  assert.equal(val(failure, 'id'), care + '.200')
  assert.equal(val(get(event(care + '.200'), 'option', 'hidden_effect', 'country_event'), 'id'), care + '.201')
})

for (const [origin, type] of [[iron, 'primitive'], [care, 'eci_primitive']]) {
  const start = child(event(origin + '.0'), 'immediate')
  test(type + ' removes normal stations while preserving mobile or inhabited stations', () => {
    assert.equal(val(start, 'set_country_type'), type)
    const station = child(start, 'every_owned_starbase')
    assert.equal(val(get(station, 'ship?', 'fleet?'), 'destroy_fleet'), 'this')
    const eligible = (normal, colony) => matches(child(station, 'limit'), {normal, ship: {colony}})
    assert.equal(eligible(true, false), true)
    assert.equal(eligible(false, false), false)
    assert.equal(eligible(true, true), false)
  })
  test(type + ' retains a mixed fleet if any ship carries a colony', () => {
    const fleet = child(start, 'every_owned_fleet')
    assert.equal(val(fleet, 'delete_fleet'), 'this')
    assert(matches(child(fleet, 'limit'), {ships: [{}, {}]}))
    assert(!matches(child(fleet, 'limit'), {ships: [{}, {colony: true}]}))
  })
}

test('pre-FTL countries use on-action contact until the default country type takes over', () => {
  const rule = get(primitive, 'modules', 'standard_diplomacy_module')
  assert.equal(val(rule, 'contact_rule'), 'on_action_only')
  for (const step of [4, 5]) {
    assert.equal(val(get(event(care + '.' + step), 'immediate', 'owner'), 'set_country_type'), 'default')
  }
})
test('first contact aborts for missing parties, prior contact and pre-FTL targets', () => {
  assert.equal(val(contact, 'id'), 'first_contact.1')
  const abort = child(contact, 'abort_trigger')
  for (const [owner, type, expected] of [
    [null, 'default', true], [{}, null, true], [{known: true}, 'default', true],
    [{}, 'primitive', true], [{}, 'eci_primitive', true], [{}, 'default', false], [{}, 'enclave', false]
  ]) {
    assert.equal(matches(abort, {owner: owner && {known: false, ...owner}, contact_country: type && {type}}), expected)
  }
  const run = child(contact, 'immediate')
  assert.equal(val(run, 'set_first_contact_starting_stage'), 'yes')
  assert.equal(val(get(run, 'hidden_effect', 'fire_on_action'), 'on_action'), 'on_first_contact_started')
})

test('iron curtain transition needs a capital, planetary government and either drive', () => {
  const trigger = child(event(iron + '.2'), 'trigger')
  const country = {capital_scope: true, origin: 'origin_galaxy_iron_curtain'}
  for (const drive of ['tech_hyper_drive_1', 'tech_warp_drive_1']) {
    const ready = {...country, technologies: ['tech_planetary_government', drive]}
    assert(matches(trigger, ready))
    assert(!matches(trigger, {...ready, capital_scope: false}))
    assert(!matches(trigger, {...ready, origin: 'origin_default'}))
    assert(!matches(trigger, {...ready, technologies: [drive]}))
  }
  assert(!matches(trigger, {...country, technologies: ['tech_planetary_government']}))
  assert.equal(val(child(event(iron + '.2'), 'immediate'), 'set_origin'), 'origin_default')
})

// Inspect every write, including writes that might escape a guard in a later edit.
function writes(id, operation, state) {
  const immediate = child(event(id), 'immediate')
  const result = []
  walk(immediate, (node, ancestors, parent) => {
    if (node.k !== operation) return
    const chain = [...ancestors, parent]
    for (const item of chain) {
      if (item.k === 'if' && !matches(child(item, 'limit'), state)) return
      if (item.k === 'capital_scope?' && !state.capital_scope) return
      if (item.k === 'capital_scope' && !state.capital_scope) {
        assert.equal(val(child(event(id), 'trigger'), 'exists'), 'capital_scope')
        return
      }
      assert(!['else', 'else_if'].includes(item.k), 'unexpected branch around ' + operation)
    }
    const country = event(id).k === 'situation_event' ? child(immediate, 'owner') :
      child(immediate, 'hidden_effect') || immediate
    const change = child(country, 'set_country_type')
    assert.equal(change.v, 'default')
    assert(change.line < node.line)
    if (operation === 'create_fleet') {
      const refresh = child(country, 'refresh_auto_generated_ship_designs')
      assert(change.line < refresh.line && refresh.line < node.line && refresh.v === 'yes')
    } else {
      assert(chain.some(x => x.k === 'solar_system'))
      assert(chain.some(x => /^capital_scope\??$/.test(x.k)))
    }
    result.push(node)
  })
  return result
}
for (const id of [iron + '.2', care + '.5', care + '.201']) {
  test(id + ' creates one outpost in an empty capital system and preserves existing stations', () => {
    const sites = (capital_scope, starbase) => writes(id, 'create_starbase', {capital_scope, starbase})
    assert.equal(sites(false, false).length, 0)
    assert.equal(sites(true, true).length, 0)
    const empty = sites(true, false)
    assert.equal(empty.length, 1)
    assert.equal(val(empty[0], 'size'), 'starbase_outpost')
    assert.equal(val(empty[0], 'owner'), event(id).k === 'country_event' ? 'root' : 'root.owner')
  })
}
test('regression to situation failure after stage six does not recreate the outpost', () => {
  const state = {capital_scope: true, starbase: false}
  const first = writes(care + '.5', 'create_starbase', state)
  state.starbase = first.length > 0
  assert.deepEqual(writes(care + '.201', 'create_starbase', state), [])
  const capital = get(event(care + '.201'), 'immediate', 'hidden_effect', 'capital_scope?')
  const target = child(capital, 'save_event_target_as')
  assert.equal(target.v, 'spawn_god_ship_planet')
  assert(capital.c.some(x => x.k === 'solar_system' && x.line > target.line && val(x, 'spawn_god_habitat') === 'yes'))
})
for (const step of [4, 5]) {
  const id = care + '.' + step
  const ships = (capital_scope, ...sizes) => writes(id, 'create_fleet', {
    capital_scope, designs: sizes.map(size => ({size}))
  }).map(fleet => {
    const effect = child(fleet, 'effect')
    const ship = child(effect, 'create_ship')
    assert(child(effect, 'set_owner').line < ship.line)
    return val(ship, 'random_existing_design') || val(ship, 'design')
  }).sort()
  test(id + ' skips fleet construction when the capital is gone', () => {
    assert.deepEqual(ships(false, 'science', 'constructor'), [])
  })
  test(id + ' checks science and constructor designs independently', () => {
    for (const designs of [[], ['science'], ['constructor'], ['science', 'constructor']]) {
      const expected = step === 4 ? ['NAME_Space_Station', ...designs.filter(x => x === 'science')] : designs
      assert.deepEqual(ships(true, ...designs), expected.sort())
    }
  })
}
console.log('Primitive checks passed:', passed, '/', passed + failed)
if (failed) process.exitCode = 1
