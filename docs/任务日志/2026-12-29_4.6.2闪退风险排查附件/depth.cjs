const {fs,home,path,game,mod,read,save,files,parse,walk,child,val,idkey,groups,stats}=require('./lib.cjs')
const effects=new Map,roots=[], issues=[],dups=[]
const mode=process.argv[2]||'post'
const state=require('./'+(mode==='pre'?'baseline':'trial')+'.json')
const customRead=f=>mode==='pre'&&fs.existsSync(__dirname+'/original/'+f)?read(__dirname+'/original/'+f):read(mod+'/'+f)
const db='common/scripted_effects'
for(const root of [game,mod])for(const f of files(root,[db],/\.txt$/i)){
 const s=root===mod?customRead(f):read(game+'/'+f)
 const p=parse(s,f)
 for(const x of p.c.filter(x=>x.c)){
  if(!x.k)continue
  const old=effects.get(x.k)
  if(old&&old.mod&&root===mod)dups.push([x.k,old.f,f])
  effects.set(x.k,{x,f,mod:root===mod})
 }
}
function calls(n){
 const out=new Set
 walk(n,(x,anc,p)=>{if(effects.has(x.k)&&x.op&&x.v!=='no')out.add(x.k)})
 return [...out]
}
for(const [id,e] of effects)e.calls=calls(e.x)
const cycles=[],cache=new Map()
function pathTo(id,anc=[]){
 if(anc.includes(id)){cycles.push(anc.slice(anc.indexOf(id)).concat(id));return []}
 if(cache.has(id))return cache.get(id)
 let branches=effects.get(id).calls.map(k=>pathTo(k,anc.concat(id)))
 let path=[id,...(branches.sort((a,b)=>b.length-a.length)[0]||[])]
 cache.set(id,path)
 return path
}
for(const [k,e] of effects)pathTo(k)
for(const f of files(mod,['common','events'],/\.txt$/i).filter(f=>!f.startsWith(db+'/'))){
 const s=customRead(f)
 const p=parse(s,f)
 for(const n of p.c)if(n.c){
 const id=f.startsWith('events/')?val(n,'id'):n.k
 for(let k of calls(n))roots.push({id,f,k,chain:pathTo(k)})
 }
}
const serious=roots.filter(x=>x.chain.length>=5&&x.chain.some(k=>effects.get(k).mod))
const other=roots.filter(x=>x.chain.length>=5&&!x.chain.some(k=>effects.get(k).mod))
const seed=roots.filter(x=>x.id==='msi_dsai_seed_plan.2')
console.log('effects',effects.size,'mod roots',roots.length,'dups',dups,'cycles w/mod effects',cycles.filter(a=>a.some(k=>effects.get(k).mod)))
console.log('seed',seed,'serious',serious.length,'vanilla',other.length)
for(const x of [...groups(serious,z=>z.k).values()].map(a=>a[0]).slice(0,20))console.log(x.id,x.chain.join(' > '))
console.log('other sample',stats(other,x=>x.k).slice(0,12))
save('chains-'+mode+'.json',{seed,serious,other,cycles})
for(const [id,xs] of state.dup){
 if(id.endsWith(':ship_behavior'))continue
 const texts=xs.map(x=>{const raw=customRead(x.f);let n=child(parse(raw,x.f),x.id);return raw.split(/\r?\n/).slice(n.line-1,n.end).join('\n').replace(/#[^\n]*/g,'').replace(/\s+/g,'')})
 console.log(id,texts.map(t=>t.length),texts[0]===texts[1]?'same':'different')
}
