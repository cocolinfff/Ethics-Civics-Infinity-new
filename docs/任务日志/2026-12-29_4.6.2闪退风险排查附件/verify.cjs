const assert=require('node:assert/strict')
const {fs,path,read,save,mod,game,home,parse,child,walk,val,idkey,groups}=require('./lib.cjs')
const before=require('./baseline.json'),now=require('./trial.json'),oldChain=require('./chains-pre.json'),currentChain=require('./chains-post.json'),files=require('./changes.json')
const outcomes=[]
function test(label,fn){try{fn();outcomes.push({label,pass:true})}catch(e){outcomes.push({label,pass:false,reason:e.message.slice(0,180)});console.log(label,e.stack.slice(0,500))}}
const many=(node,k)=>{const matches=[];walk(node,(x,anc,p)=>{if(x.k===k)matches.push(x)});return matches}
const decl=(f,k)=>child(parse(read(mod+'/'+f),f),k)
const events=parse(read(mod+'/events/origin_events.txt'),'origin')
const evt=k=>events.c.find(x=>val(x,'id')===k)
const code='common/scripted_effects/msi_dsai_wandering_planet.txt'
const oldSrc=read(__dirname+'/original/'+code)
const newSrc=read(mod+'/'+code)
function city(src,scenario){
 const db=parse(src,code),z=child(db,'msi_wp_restore_zone'),n=child(db,'msi_wp_urbanize')
 const variables={msi_wp_old:scenario.total,msi_wp_old_industrial:1,msi_wp_old_research_unity:1}
 let core=scenario.converted,free=scenario.free,slotWrites=[],errors=[],zoneType='msi_wp'
 const num=v=>variables[v]??Number(v)
 const cmp=(x,left)=>{let right=num(x.v);switch(x.op){case '=':return left===right;case '>':return left>right;case '<':return left<right;case '<=':return left<=right;default:throw Error('unmodeled comparison '+x.op)}}
 const cond=x=>{
  switch(x.k){
   case 'check_variable':return cmp(child(x,'value'),variables[val(x,'which')]||0)
   case 'has_district':return core>0
   case 'free_district_slots':return cmp(x,free)
   case 'uses_district_set':return zoneType===x.v
   default:throw Error('unmodeled test '+x.k)
  }
 }
 const run=(list,args={})=>{
  let matched=false
  for(const x of list){
   if(x.k==='limit'||x.k==='count')continue
   if(x.k==='if'||x.k==='else_if'){
    if(x.k==='if')matched=false
    if(!matched&&child(x,'limit').c.every(cond)){matched=true;run(x.c,args)}
   }else if(x.k==='while'){
    let count=num(val(x,'count')==='$COUNT$'?args.count:val(x,'count'))
    assert(Number.isInteger(count)&&count>=0&&count<1000)
    for(let i=0;i<count;i++)run(x.c,args)
   }else if(x.k==='export_trigger_value_to_variable'){
    assert.equal(val(x,'variable'),'msi_wp_have');variables.msi_wp_have=core
   }else if(x.k==='subtract_variable')variables[val(x,'which')]-=num(val(x,'value'))
   else if(x.k==='set_variable')variables[val(x,'which')]=num(val(x,'value'))
   else if(x.k==='change_variable')variables[val(x,'which')]+=num(val(x,'value'))
   else if(x.k==='clear_variable')delete variables[x.v]
   else if(x.k==='add_district'){
    assert.equal(x.v,'district_msi_wp_core')
    if(free<1)errors.push('capacity')
    else{core++;free--}
   }else if(x.k==='msi_wp_restore_zone')run(z.c,{count:val(x,'COUNT'),zone:val(x,'ZONE')})
   else if(x.k==='add_zone'){
    const slot=Number(val(x,'zone_slot'))
    if(core<1||slot<1||slot>2||slotWrites.some(r=>r.slot===slot))errors.push('slot')
    else slotWrites.push({slot,zone:args.zone})
   }else if(x.k==='validate_planet_buildings_and_districts'){
    if(scenario.release&&core===0&&free===0)free=scenario.release
   }else throw Error('unmodeled operation '+x.k)
  }
 }
 // Execute the parsed district/zone section only. The scenario supplies engine-dependent conversion state.
 run(n.c.slice(n.c.findIndex(x=>x.k==='change_pc')+1,n.c.findIndex(x=>x.k==='clear_variable'&&x.v==='msi_wp_slot')+1))
 assert.equal(Object.keys(variables).length,0)
 return {core,free,slotWrites,errors}
}
test('old code reproduces capacity + invalid zone attempts in a blocked 36-slot model',()=>{
 const x=city(oldSrc,{total:36,converted:0,free:0})
 assert(x.errors.includes('capacity'));assert.equal(x.errors.filter(k=>k==='slot').length,2)
})
for(const [label,total,converted,free,release,expected] of [
 ['full with no available slots',36,0,0,0,0],['validation frees 36 slots',36,0,0,36,36],['partial conversion',36,10,26,0,36],['already fully converted',36,36,0,0,36],['reduced capacity',36,6,3,0,9],['automatic conversion exceeds prior count',2,3,0,0,3],['empty starting colony',0,0,15,0,0]
]){
 test('district model: '+label,()=>{
  const x=city(newSrc,{total,converted,free,release})
  assert.deepEqual(x.errors,[]);assert.equal(x.core,expected)
  assert.deepEqual(x.slotWrites.map(r=>r.slot),expected>0?[1,2]:[])
 })
}
test('encoding and original backup coverage',()=>{
 for(const [f,o] of Object.entries(files)){
  const file=mod+'/'+f,buf=fs.readFileSync(file),u=buf.toString('utf8')
  assert(buf.equals(Buffer.from(u)));assert(!u.includes('\uFFFD'))
  if(o.created)continue
  const old=fs.readFileSync(__dirname+'/original/'+f,'utf8')
  assert.notEqual(old,u,f)
  assert.equal(old.startsWith('\uFEFF'),u.startsWith('\uFEFF'))
  assert.equal(old.includes('\r\n'),u.includes('\r\n'))
  assert.equal(/(?<!\r)\n/.test(old),/(?<!\r)\n/.test(u))
 }
})
test('file syntax, event references, on-actions, inline links, direct cycles',()=>{
 for(const k of ['issues','badEvents','badOn','badInline','cycles'])assert.deepEqual(now[k],[],k)
 assert(!now.whiles.some(x=>!x.ops.split(' ').includes('limit')))
 assert.equal(now.remove.filter(x=>x.k==='remove_planet'&&x.next).length,0)
})
test('no numerical event ID collisions inside mod',()=>{
 assert.equal(before.dupe.filter(([k,a])=>a.filter(x=>!x.base).length>1).length,1)
 assert(!now.dupe.some(([k,a])=>a.filter(x=>!x.base).length>1))
 assert(evt('ethic_wander_planet.1'));assert(!evt('ethic_wander_planet.001'))
 assert.equal(val(many(evt('ethic_wander_planet.1'),'country_event')[0],'days'),'9000')
})
test('four government definitions recovered and old start-screen references resolved',()=>{
 const gaps=before.gaps.filter(x=>x.db==='common/governments')
 assert.equal(gaps.length,4);assert(!now.gaps.some(x=>x.db==='common/governments'))
 const ids=new Set(now.definitions.filter(x=>x.db==='common/governments').map(x=>x.id))
 for(const f of ['common/start_screen_messages/000_ethic_start_screen_messages.txt','common/scripted_triggers/更多思潮国家类型判定.txt']){
  for(const x of many(parse(read(mod+'/'+f),f),'has_government'))assert(ids.has(x.v),x.v)
 }
 const a=decl('common/personalities/02_pre_ftl_personalities.txt','pre_ftl_splintered')
 assert.deepEqual(many(a,'is_country_type').map(x=>x.v),['primitive','eci_primitive'])
})
test('seed init graph has no mod-extended path at or above five; engine-only nomad path tracked separately',()=>{
 assert(oldChain.serious.length>0);assert.equal(currentChain.serious.length,0)
 const ark=currentChain.seed.find(r=>r.k==='msi_dsai_seed_plan_spawn_one_seed_effect')
 assert.equal(ark.chain.length,4);assert.equal(ark.chain.at(-1),'initialize_arkship_starbase_effect')
 const e=decl('common/scripted_effects/msi_dsai_effects.txt','msi_dsai_seed_plan_absorb_effect')
 assert.equal(many(e,'delete_ship').length,0)
 assert.equal(val(many(e,'integrate_country_effect')[0],'OWNER'),'root')
 assert(many(e,'num_owned_colonies')[0].line<many(e,'destroy_country')[0].line)
})
test('country split, peace and storm scopes',()=>{
 const root=parse(read(mod+'/events/ethic_rebuild_red_origin.txt'),'red')
 for(const id of ['red_origin.1991','red_origin.8194','red_origin.8195']){
  const e=root.c.find(x=>val(x,'id')===id);assert(e)
  assert(!many(e,'while').some(z=>!child(z,'count')))
  assert(many(e,'every_system_within_border').some(z=>child(z,'random_system_planet')&&child(child(z,'limit'),'is_capital_system')))
 }
 const p=decl('common/war_goals/ethic_war_goals.txt','wg_imperial_war')
 assert.equal(many(p,'while').length,0)
 const sq=child(p,'on_status_quo')
 for(const [k,v] of [['root','from'],['from','root']])assert.equal(val(child(child(child(sq,k),'every_system_within_border'),'add_claims'),'who'),v)
 const st=decl('common/scripted_effects/革命风暴.txt','revolution_storm_remove')
 assert(st.c.some(x=>x.k==='if'&&child(x,'revolution_storm_apply_deposits')&&child(x,'revolution_storm_apply_aftermath_modifier')))
})
test('capital handoff, no direct mass fleet deletion in helium flash, settlement cleanup gates',()=>{
 const e=evt('ethic_wander_planet.0')
 assert(many(e,'set_capital')[0].line<many(e,'remove_planet')[0].line)
 assert(many(e,'is_capital').some(x=>x.v==='yes'))
 assert.equal(many(evt('ethic_wander_planet.2'),'delete_fleet').length,0)
 const d=decl('common/decisions/msi_dsai_decisions.txt','decision_msi_dsai_wandering_planet_settle')
 const transfer=many(d,'transfer_carrier')[0]
 assert.equal(val(transfer,'destroy_colony'),'yes')
 assert(many(d,'exists').some(x=>x.v==='event_target:msi_dsai_wp_arkship.colony'&&x.line>transfer.end))
 assert.equal(val(many(d,'destroy_fleet')[0],'kill_leader'),'no')
 assert(many(d,'add_tech_progress').some(x=>val(x,'tech')==='tech_colonization_1'))
})
test('species scope and invalid tenet checks',()=>{
 let n=0
 for(const f of Object.keys(files).filter(f=>f.includes('pop_faction_types/demands/'))){
  const p=parse(read(mod+'/'+f),f)
  walk(p,(x,anc,parent)=>{if(x.k==='has_living_standard'&&[...anc,parent].some(z=>z.k==='any_owned_species')){assert.equal(val(x,'country'),'prev');n++}})
 }
 assert(n>=79)
 assert(!now.old.some(x=>x.k==='has_vaild_civic'))
})
test('inline scripts, ship behavior keys and remaining balance conflicts accounted for',()=>{
 assert.equal(now.dup.length,3)
 assert(now.dup.every(([id])=>/councilor_star_settlers|councilor_evangelism|tech_repeatable_improved_core_system_cap/.test(id)))
})
const result={passed:outcomes.filter(x=>x.pass).length,total:outcomes.length,outcomes}
save('verification.json',result)
console.log('Passed:',result.passed,'/',result.total,'| files changed:',Object.keys(files).length)
if(result.passed!==result.total)process.exitCode=1
