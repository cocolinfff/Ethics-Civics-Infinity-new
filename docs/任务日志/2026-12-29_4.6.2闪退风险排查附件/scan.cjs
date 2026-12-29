const {fs,home,path,game,mod,read,save,files,parse,walk,child,val,idkey,groups,stats}=require('./lib.cjs')
const logs=process.argv[2]||'scan'
const mf=files(mod), ms=new Set(mf.map(f=>f.toLowerCase())), md=mf.filter(f=>f.endsWith('.txt'))
let issues=[], events=[], definitions=[], roots=[], on=[], refs=[], calls=[], inline=[], old=[], whiles=[],remove=[], high=[], loc=[]
const dir=f=>path.posix.dirname(f)
const vf=files(game,['common','events','prescripted_countries'],/\.txt$/i)
const same=vf.filter(f=>ms.has(f.toLowerCase()))
const select=/^common\/(governments|country_types|pop_jobs|pop_faction_types|ethics|zone_slots|zones|districts|starbase_modules|starbase_buildings|personalities|scripted_effects|scripted_triggers|script_values|ship_sizes|deposits|buildings|traits|technology|leader_classes|authorities|section_templates|component_templates|global_ship_designs|ship_behaviors|species_classes|planet_classes|ideologies|council_agendas|policies|traditions|ascension_perks|economic_categories)(\/|$)/
const calcId=(f,x)=> f.startsWith('events/')?idkey(val(x,'id')): /\/(component_templates|section_templates|global_ship_designs|ship_behaviors)\//.test(f)?(val(x,'key')||val(x,'name')):x.k
function scanFile(f,s,base=false){
 const event=f.startsWith('events/'), db=dir(f)
 const p=parse(s,f,base?[]:issues)
 if(!base&&!f.includes('inline_scripts'))roots.push(p)
 for(const x of p.c){
  if(!x.c||x.k.startsWith('@'))continue
  let id=calcId(f,x), item={id,f,line:x.line,base,type:x.k,db}
  if(id)definitions.push(item)
  if (event&&id)events.push(item)
  if(base)continue
  if(db==='common/on_actions') for(const a of x.c) if(['events','random_events'].includes(a.k))for(const e of a.c||[])on.push({caller:x.k,ref:idkey(e.v||e.k),f,line:e.line})
  let from=event?'event:'+id:x.k
  walk(x,(n,anc,pa)=>{
   const place={f,line:n.line,from}
   if(n.k==='inline_script')inline.push({...place,ref:n.v||val(n,'script')})
   if(n.k==='while'&&n.c&&!child(n,'count'))whiles.push({...place,end:n.end,ops:n.c.map(t=>t.k).join(' ')})
   if(/^(remove_planet|destroy_colony|transfer_carrier|delete_ship|delete_fleet|destroy_fleet|destroy_ship|remove_system|destroy_country|kill_country|remove_country|destroy_planet|set_species_homeworld)$/.test(n.k))remove.push({...place,k:n.k,v:n.v,pa:pa.k,next:pa.c[pa.c.indexOf(n)+1]?.k})
   if(/^(has_(not_)?megacorp|is_rival_(technologically|economically|militarily)_superior|bureaucrat_is_culture_worker|country_assigned_priests|artifact_precursor_clue_locked|leader_background_job_weight|skill_\w+_planet_governor|LEADER_JOB_BACKGROUND_STRATA_WEIGHTS|has_vaild_civic|has_vaild_origin)$/.test(n.k)||(/^common\/(zones|districts)$/.test(db)&&/^(include|exclude)$/.test(n.k)))old.push({...place,k:n.k})
   if(n.c&&/^(event|\w+_event)$/.test(n.k)&&val(n,'id')){
    let ref=idkey(val(n,'id'))
    let delayed=n.c.some(z=>/^(days|months|years|hours|random_days)$/.test(z.k))
    refs.push({...place,ref,type:n.k,delayed})
    if(!delayed&&!anc.some(a=>a.k==='option'))calls.push({...place,to:'event:'+ref})
   }else if(n.op&&(event||/common\/(scripted_effects|scripted_triggers|script_values)$/.test(db))&&!anc.some(a=>a.k==='option'))calls.push({...place,to:n.k})
  })
 }
}
async function each(ls,fn){let i=0;await Promise.all(Array.from({length:8},async()=>{while(i<ls.length)await fn(ls[i++])}))}
async function main(){
 await each(mf,async f=>{
  const s=(await fs.promises.readFile(mod+'/'+f,'utf8')).replace(/^\uFEFF/,'')
  if(f.endsWith('.yml')){
   for(const [i,l] of s.split(/\r?\n/).entries())if(/^\s*[^#\s]+:\d*\s*"/.test(l)&&!/^([^"]*")([^"\\]|\\.)*"\s*(#.*)?$/.test(l))loc.push([f,i+1,l.slice(0,40)])
  }else scanFile(f,s)
 })
 console.log('mod scanned',mf.length,md.length)
 const van=vf.filter(f=>f.startsWith('events/')||ms.has(f.toLowerCase())||select.test(f))
 await each(van,async f=>scanFile(f,(await fs.promises.readFile(game+'/'+f,'utf8')).replace(/^\uFEFF/,''),true))
 const active=definitions.filter(x=>!x.base||!ms.has(x.f.toLowerCase())),allIDs=new Set(active.map(x=>x.db+':'+x.id)), activeEvents=active.filter(x=>x.db==='events')
 const ed=groups(activeEvents,x=>x.id), dupe=[...ed].filter(([id,xs])=>xs.length>1&&xs.some(x=>!x.base))
 const gaps=definitions.filter(x=>x.base&&ms.has(x.f.toLowerCase())&&!allIDs.has(x.db+':'+x.id))
 const dup=([...groups(active.filter(x=>!x.base&&select.test(x.f)),x=>x.db+':'+x.id)]).filter(([id,xs])=>xs.length>1)
 const badEvents=refs.filter(x=>!ed.has(x.ref)||!ed.get(x.ref).some(z=>z.type===x.type))
 const badOn=on.filter(x=>!ed.has(x.ref)&&x.ref!=='0'&&x.ref!=='none')
 const badInline=inline.filter(x=>x.ref&&!x.ref.includes('$')&&![game,mod].some(root=>fs.existsSync(root+'/common/inline_scripts/'+x.ref+'.txt')))
 const names=new Set(active.filter(x=>!x.base&&/^(events|common\/scripted_(triggers|effects))$/.test(x.db)).map(x=>x.db==='events'?'event:'+x.id:x.id))
 const graph=groups(calls.filter(c=>names.has(c.from)&&names.has(c.to)),c=>c.from)
 const cycles=[],seen=new Set()
 function visit(k,chain){
  if(chain.includes(k)){cycles.push(chain.slice(chain.indexOf(k)).concat(k));return}
  if(seen.has(k))return
  seen.add(k);for(const t of graph.get(k)||[])visit(t.to,[...chain,k])
 }
 for(const name of names) visit(name,[])
 const out={total:mf.length,md:md.length,vanilla:van.length,issues,loc,old,same,gaps,dupe,dup,badEvents,badOn,badInline,whiles,remove,cycles,refs,on,definitions}
 save(logs+'.json',out)
 console.log('counts',Object.fromEntries(Object.entries(out).map(([k,v])=>[k,Array.isArray(v)?v.length:v])))
 for(const k of ['issues','old','gaps','dupe','dup','badEvents','badOn','badInline','cycles'])console.log(k,JSON.stringify(({issues:issues.slice(0,15),old:stats(old,x=>x.k),gaps:stats(gaps,x=>x.db),dupe:dupe.map(x=>x[0]),dup:dup.map(x=>x[0]).slice(0,20),badEvents:stats(badEvents,x=>x.ref).slice(0,35),badOn:stats(badOn,x=>x.ref).slice(0,30),badInline:stats(badInline,x=>x.ref),cycles:cycles.slice(0,15)})[k]))
}
main().catch(e=>{console.error(e);process.exitCode=1})
