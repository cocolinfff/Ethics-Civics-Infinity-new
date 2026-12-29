const fs=require('node:fs'),path=require('node:path')
const home=process.env.STEL_USER||'E:/Documents/Paradox Interactive/Stellaris'
const game=process.env.STEL_GAME||'E:/GAME/steamapps/common/Stellaris'
const mod=process.env.STEL_MOD||home+'/mod/Ethics and Civics Infinity'
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')
const save=(f,v)=>fs.writeFileSync(path.join(__dirname,f),typeof v==='string'?v:JSON.stringify(v,null,2))
const folders=['common','events','prescripted_countries','interface','gfx','localisation']
function files(root,dirs=folders,ext=/\.(txt|gui|gfx|asset|yml)$/i){
 const out=[]
 function visit(dir){for(const ent of fs.readdirSync(root+'/'+dir,{withFileTypes:true})){
  const f=dir+'/'+ent.name
  if(ent.isDirectory())visit(f)
  else if(ext.test(f))out.push(f)
 }}
 for(const dir of dirs)if(fs.existsSync(root+'/'+dir))visit(dir)
 return out
}
function parse(src,f,issues=[]){
 let root={k:'',line:1,c:[],f},stack=[root],line=0
 function err(msg){issues.push([f,line,msg])}
 for(let s of src.split(/\r?\n/)){
  line++
  const toks=s.match(/"(?:[^"\\]|\\.)*"|#.*|@[[][^]*?\]|[{}]|[<>!?=]=|[!<>=]|[^\s"{}#<>=!]+|"/g)||[]
  for(let t of toks){
   if(t.startsWith('#')) break
   if(t==='"'){err('quote');continue}
   let cur=stack.at(-1),last=cur.c.at(-1)
   if (t==='}'){
    if(last?.op&&!('v' in last||last.c))err('missing value '+last.k)
    if(stack.length===1){err('extra }');continue}
    cur.end=line;stack.pop();continue
   }
   if(/^[!<>?=]=?$/.test(t)){
    if(!last||last.op||last.c){err('unexpected '+t);continue}
    last.op=t;continue
   }
   const waiting=last?.op&&!('v' in last||last.c)
   if(t==='{'){
    if(!waiting){last={k:'',line};cur.c.push(last)}
    last.c=[];stack.push(last)
   }else if(waiting){last.v=t.replace(/^"|"$/g,'')}
   else cur.c.push({k:t.replace(/^"|"$/g,''),line})
  }
 }
 for(const n of stack.slice(1))issues.push([f,n.line,'unclosed '+n.k])
 return root
}
function walk(n,fn,anc=[]){if(n.c)for(const x of n.c){fn(x,anc,n);if(x.c)walk(x,fn,anc.concat(n))}}
const child=(n,k)=>n?.c?.find(x=>x.k===k)
const val=(n,k)=>child(n,k)?.v
const idkey=s=>s?.replace(/\.(\d+)$/,(m,n)=>'.'+Number(n))
function groups(a,fn){const m=new Map;for(const x of a){const k=fn(x);if(!m.has(k))m.set(k,[]);m.get(k).push(x)}return m}
function stats(a,fn=x=>x){return [...groups(a,fn)].map(([k,v])=>[k,v.length]).sort((a,b)=>b[1]-a[1])}
module.exports={fs,path,home,game,mod,read,save,files,parse,walk,child,val,idkey,groups,stats}
