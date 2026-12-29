// Run from any directory with node seed-regression.cjs. Uses the project's 4.6 script parser.
// These are parsed-script tests. Engine calls below have explicit, controllable outcomes.
const assert = require('node:assert/strict')
const path = require('node:path')
const {read, parse, child, val, walk} = require('../2026-12-29_4.6.2闪退风险排查附件/lib.cjs')
const root = path.resolve(__dirname, '../../..')
const load = file => {
  const errors = []
  const tree = parse(read(path.join(root, file)), file, errors)
  assert.deepEqual(errors, [])
  return tree
}
const effects = load('common/scripted_effects/msi_dsai_effects.txt')
const triggers = load('common/scripted_triggers/msi_dsai_triggers.txt')
const actions = load('common/on_actions/msi_dsai_on_actions.txt')
const events = load('events/msi_dsai_origin_events.txt')
const event = i => events.c.find(x => val(x,'id') === 'msi_dsai_seed_plan.' + i)
const effect = name => child(effects,'msi_dsai_seed_plan_' + name)
function nodes(n,k) {
  const found = []
  walk(n,x=>{if (x.k === k) found.push(x)})
  return found
}
let count = 0
function test(name,fn) {
  fn()
  count++
  console.log('ok',count,name)
}
const spawn = child(event(2),'immediate')
const counter = 'msi_dsai_seed_spawned', attempts = 'msi_dsai_seed_attempts'
const pending = 'msi_dsai_seed_pending_setup', ready = 'msi_dsai_seed_plan_seed'
const countryTarget = 'event_target:msi_dsai_seed_country'
const shipTarget = 'event_target:msi_dsai_seed_merge_ship'
const subjectTarget = 'event_target:msi_dsai_seed_merge_target'
const flags = (...items) => new Set(items)
function scenario(options={}) {
  const player = {flags:flags(), influence:100, unity:0, capital_scope:{solar_system:{}}}
  const seed = {flags:flags(ready,'msi_dsai_seed_plan_trusted'), type:'default', colonies:1, fleets:1, communications:true}
  const ship = {owner:seed, ark:true, colony:{owner:seed}}
  seed.ships = [ship]
  const ctx = {root:player, from:seed, '$SUBJECT$':seed, [subjectTarget]:seed}
  const log = {init:0, leaders:0, pops:0, destroyed:0, transfers:0, copied:0, creations:0, marked:0}
  const num = (s,v) => s[v] ?? Number(v)
  const cmp = (n,left,right) => {
    if(n.op === '=') return left === right
    if(n.op === '<') return left < right
    if(n.op === '>') return left > right
    if(n.op === '>=') return left >= right
    throw Error(n.op)
  }
  const resolve = (s,k,prev,outer) => {
    const [head,...rest] = k.split('.')
    const start = head==='prev' ? prev : head==='prevprev' ? outer : ctx[head] ?? s[head]
    return rest.reduce((a,b)=>a?.[b],start)
  }
  const pass = (n,s,p,q) => n.c.every(x=>cond(x,s,p,q))
  function cond(x,s,p,q) {
    const yes = x.v==='yes'
    switch(x.k) {
      case 'NOT': return !pass(x,s,p,q)
      case 'OR': return x.c.some(a=>cond(a,s,p,q))
      case 'exists': return !!resolve(s,x.v,p,q)
      case 'is_variable_set': return Object.hasOwn(s,x.v)
      case 'check_variable': return cmp(child(x,'value'),s[val(x,'which')],num(s,val(x,'value')))
      case 'has_country_flag': return s.flags.has(x.v)
      case 'is_country_type': return s.type===x.v
      case 'is_same_value': return s===resolve(s,x.v,p,q)
      case 'has_communications': return s.communications
      case 'is_subject': return !!s.subject===yes
      case 'is_at_war_with': return !!s.war
      case 'is_owned_by': return s.owner===resolve(s,x.v,p,q)
      case 'is_arkship_ship': return s.ark===yes
      case 'carrier_is_type': return s.kind===x.v
      case 'num_owned_colonies': return cmp(x,s.colonies,Number(x.v))
      case 'pop_amount': return cmp(x,s.pops,Number(x.v))
      case 'any_owned_fleet': return s.fleets>0
      case 'any_owned_ship': return s.ships.some(a=>pass(x,a,s,p))
      case 'resource_stockpile_compare': return cmp(child(x,'value'),s[val(x,'resource')],Number(val(x,'value')))
    }
    if(child(triggers,x.k)) return pass(child(triggers,x.k),s,p,q)===yes
    const target = resolve(s,x.k,p,q)
    if(x.c && target) return pass(x,target,s,p)
    throw Error('Unknown or invalid condition: '+x.k)
  }
  let queued = false, outcome
  function run(n,s,p,q) {
    let matched = false
    for(const x of n.c) {
      switch(x.k) {
        case 'limit': case 'log': break
        case 'if': case 'else_if':
          if(x.k==='if') matched=false
          if(!matched && pass(child(x,'limit'),s,p,q)){matched=true;run(x,s,p,q)}
          break
        case 'set_variable': s[val(x,'which')]=num(s,val(x,'value'));break
        case 'change_variable': s[val(x,'which')]+=num(s,val(x,'value'));break
        case 'country_event':
          assert.equal(val(x,'id'),'msi_dsai_seed_plan.2')
          assert.equal(val(x,'days'),'1')
          assert(!queued)
          queued=true
          break
        case 'msi_dsai_seed_plan_spawn_one_seed_effect': {
          log.creations++
          // A failed random_system leaves the previous day's event target in the chain.
          if(outcome==='no candidate') break
          const a = {flags:flags(pending),colonies:0,fleets:0}
          ctx[countryTarget]=a
          ctx['event_target:msi_dsai_seed_anchor']={solar_system:{}}
          if(outcome==='no design') break
          a.fleets=1
          if(outcome==='no carrier') break
          a.colonies=1
          a.capital_scope={owner:outcome==='foreign'?player:a,kind:'ship',ship:{ark:true},pops:0}
          break
        }
        case 'remove_country_flag': s.flags.delete(x.v);break
        case 'set_country_flag': s.flags.add(x.v);break
        case 'set_star_flag': assert.equal(x.v,'msi_dsai_seed_plan_used');log.marked++;break
        case 'generate_start_pops': log.pops++;s.pops=outcome==='empty'?0:100;break
        case 'nomad_country_initial_setup_effect': assert(s.capital_scope.pops>0);log.init++;break
        case 'create_starting_leaders': log.leaders++;break
        case 'destroy_country':
          assert.equal(s.colonies,0);assert.equal(s.fleets,0)
          s.dead=true;log.destroyed++;break
        case 'save_event_target_as': ctx['event_target:'+x.v]=s;break
        case 'random_owned_ship': {
          const a=s.ships.find(a=>pass(child(x,'limit'),a,s,p))
          if(a) run(x,a,s,p)
          break
        }
        case 'msi_dsai_seed_plan_absorb_effect':
          assert.equal(val(x,'SUBJECT'),subjectTarget)
          assert.equal(ctx[shipTarget],ship)
          run(effect('absorb_effect'),s,p,q);break
        case 'integrate_country_effect':
          assert.equal(val(x,'OWNER'),'root');assert.equal(s,seed);log.transfers++
          if(options.result==='fail') break
          ship.owner=player
          if(options.result==='ship only') break
          ship.colony.owner=player
          s.colonies=options.remainingColony?1:0
          s.fleets=options.remainingFleet?1:0
          break
        case 'copy_techs_from':
          assert.equal(ship.colony.owner,player);log.copied++;break
        case 'add_resource':
          assert.equal(s,player)
          for(const a of x.c) s[a.k]+=Number(a.v)
          break
        default: {
          const target=resolve(s,x.k,p,q)
          assert(target&&!target.dead&&x.c,'Unknown effect or stale scope: '+x.k)
          run(x,target,s,p)
        }
      }
    }
  }
  function days(outcomes=[],fallback='ok') {
    let i=0
    do {
      assert(i<11,'daily chain does not stop')
      outcome=outcomes[i++]||fallback
      queued=false
      run(spawn,player)
    } while(queued)
    return i
  }
  return {player,seed,ship,log,days,ctx,merge:()=>run(effect('absorb_event'),player)}
}

test('yearly contact and merge are reachable exactly once',()=>{
  const entry=child(child(actions,'on_yearly_pulse_country'),'events')
  for(const i of [10,11]) assert.equal(entry.c.filter(x=>x.k==='msi_dsai_seed_plan.'+i).length,1)
  assert.equal(val(child(event(11),'immediate'),'msi_dsai_seed_plan_merge_check'),'yes')
  const roll=child(child(effect('merge_check'),'if'),'random_country')
  assert.equal(val(child(roll,'limit'),'msi_dsai_seed_can_merge'),'yes')
  assert.equal(val(child(child(event(30),'trigger'),'from'),'msi_dsai_seed_can_merge'),'yes')
  assert.equal(val(nodes(roll,'country_event')[0],'id'),'msi_dsai_seed_plan.30')
})
test('outer selection and inner planet limits match, homeworld assignment stays inside successful branch',()=>{
  for(const name of ['spawn_one_seed_effect','create_pre_ftl_homeworld']){
    const system=child(effect(name),'random_system')
    const planet=child(system,'random_system_planet')
    const pairs=n=>n.c.map(x=>[x.k,x.v]).sort()
    assert.deepEqual(pairs(child(child(system,'limit'),'any_system_planet')),pairs(child(planet,'limit')))
    if(name==='create_pre_ftl_homeworld'){
      const assign=nodes(effect(name),'set_species_homeworld')
      assert.equal(assign.length,1)
      assert(nodes(planet,'set_species_homeworld').includes(assign[0]))
      const guard=nodes(planet,'if').find(x=>val(child(x,'limit'),'is_colony')==='yes')
      assert.equal(val(child(guard,'limit'),'is_owned_by'),'last_created_country')
      assert(nodes(guard,'set_species_homeworld').includes(assign[0]))
      assert(nodes(planet,'setup_pre_ftl_planet')[0].line<guard.line)
    }
  }
})
test('design and carrier checks enclose actual construction and setup',()=>{
  const build=child(effect('build_arkship_effect'),'if')
  assert.equal(val(child(child(build,'limit'),'any_owned_design'),'is_ship_size'),'$DESIGN$')
  const created=nodes(build,'create_ship')[0]
  assert.equal(val(created,'random_existing_design'),'$DESIGN$')
  const guard=child(child(created,'effect'),'if')
  assert.deepEqual(nodes(child(guard,'limit'),'exists').map(n=>n.v),['starbase','colony'])
  assert.equal(val(guard,'home_arkship_initial_setup'),'yes')
})
test('five days, five populated empires, no sixth spawn on replay',()=>{
  const x=scenario()
  assert.equal(x.days(),5); x.days()
  for(const n of ['creations','init','leaders','pops','marked']) assert.equal(x.log[n],5)
  assert.equal(x.player[counter],5)
  for(const flag of [ready,'msi_dsai_seed_source_recorded','msi_dsai_seed_from@root']) assert(x.ctx[countryTarget].flags.has(flag))
})
test('legacy save continues from previous success count',()=>{
  const x=scenario();x.player[counter]=3
  assert.equal(x.days(),2);assert.equal(x.player[counter],5);assert.equal(x.player[attempts],5)
})
test('one stale target, a missing design and a subsequent recovery',()=>{
  const x=scenario();assert.equal(x.days(['ok','no candidate','no design']),7)
  assert.equal(x.player[counter],5);assert.equal(x.log.pops,5);assert.equal(x.log.destroyed,1)
})
for(const result of ['no candidate','no design','no carrier','foreign','empty']){
  test('bounded failure: '+result,()=>{
    const x=scenario()
    assert.equal(x.days([],result),10)
    assert.equal(x.player[counter],0);assert.equal(x.log.init,0);assert.equal(x.log.marked,0)
    assert.equal(x.log.destroyed,result==='no design'?10:0)
    x.days()
    assert.equal(x.log.creations,10)
  })
}
for(const [label,mutate] of [
  ['other player',x=>x.seed.flags.add('msi_dsai_seed_source_recorded')],
  ['untrusted',x=>x.seed.flags.delete('msi_dsai_seed_plan_trusted')],
  ['already refused',x=>x.seed.flags.add('msi_dsai_seed_plan_merge_refused')],
  ['waiting',x=>x.seed.flags.add('msi_dsai_seed_plan_waiting')],
  ['subject',x=>x.seed.subject=true],['at war',x=>x.seed.war=true],
  ['out of contact',x=>x.seed.communications=false],
  ['influence spent during dialog',x=>x.player.influence=99],
  ['lost colony',x=>delete x.ship.colony],
  ['controlled foreign ship',x=>x.ship.owner=x.player],
  ['foreign colony',x=>x.ship.colony.owner=x.player],
  ['lost sender',x=>delete x.ctx.from]
]){
  test('reject merge: '+label,()=>{
    const x=scenario();mutate(x);const balance=x.player.influence;x.merge()
    assert.equal(x.log.transfers,0);assert.equal(x.player.influence,balance);assert.equal(x.player.unity,0)
  })
}
for(const result of ['fail','ship only']){
  test('no settlement on failed transfer: '+result,()=>{
    const x=scenario({result});x.merge()
    assert.equal(x.log.transfers,1);assert.equal(x.log.copied,0);assert.equal(x.log.destroyed,0)
    assert.equal(x.player.influence,100);assert.equal(x.player.unity,0)
  })
}
for(const opt of [{},{remainingColony:true},{remainingFleet:true}]){
  test('complete ship transfer, remaining assets '+JSON.stringify(opt),()=>{
    const x=scenario(opt)
    x.seed.flags.add('msi_dsai_seed_source_recorded');x.seed.flags.add('msi_dsai_seed_from@root')
    x.merge()
    assert.equal(x.log.transfers,1);assert.equal(x.log.copied,1)
    assert.equal(x.log.destroyed,Object.keys(opt).length?0:1)
    assert.equal(x.player.influence,0);assert.equal(x.player.unity,200)
    assert(!x.seed.flags.has(ready))
  })
}
test('red origin offers use the civic, never its lithoid display name',()=>{
  const ev=load('events/ethic_rebuild_red_origin.txt').c.find(x=>val(x,'id')==='red_origin.6015')
  const civics=nodes(ev,'has_civic').map(n=>n.v)
  assert.equal(civics.filter(x=>x==='civic_hive_devouring_swarm').length,2)
  assert(!civics.includes('civic_hive_devouring_swarm_lithoid'))
})
console.log(count+' checks passed')
