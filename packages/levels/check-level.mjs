#!/usr/bin/env node
// Kiểm tra lối đi và logic puzzle của một level bằng mô hình đơn giản hóa. Vật lý thật được kiểm ở packages/game-core/test.
//   node packages/levels/check-level.mjs packages/levels/data/temple.json [--solution] [--part=map|coop2|coop3]
// A. Hình học: nhân vật chạy/nhảy/leo tới đâu trên bản đồ, so với sơ đồ vùng mà puzzle dựa vào.
// B. Puzzle: duyệt MỌI trạng thái của mọi cách phân vai: thắng được? có bế tắc? có ai thừa?
import fs from 'node:fs'
const L=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),M=L.sharedMap,LINK=L.design.links
const ELEMENTS=['fire','water','acid'],SAFE={fire:'F',water:'W',acid:'A'}
const part=process.argv.find(a=>a.startsWith('--part='))?.slice(7)
let failed=0
const check=(ok,msg)=>{console.log(`  ${ok?'ĐẠT ':'LỖI '} ${msg}`);if(!ok)failed++}

// ---------- A. Hình học ----------
const RUN=6,JUMP=2.6,APEX=.38,G=2*JUMP/APEX**2,V0=G*APEX,DT=1/30,CW=.7,CH=1.4,DX=RUN*DT,E=1e-6
const tile=(x,y)=>M.tiles[y]?.[x]??'#'
const inside=(b,x,y)=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h
const cache=new Map
function reach(role,startZone,open){const k=[role,startZone,...[...open].sort()].join();return cache.get(k)??cache.set(k,flood(role,startZone,open)).get(k)}
function flood(role,startZone,open){
 const bs=Object.entries(M.barriers)
 const at=(x,y)=>{for(const [id,b] of bs)if(inside(b,x,y)){if(b.kind==='door'&&!open.has(id))return '#';if(b.kind==='bridge'&&open.has(id))return '#'}
  if(open.has('lift')){const b=M.barriers.lift;if(x>=b.x&&x<b.x+b.w&&y===b.to.y)return '#'}
  const t=tile(x,y);return t===SAFE[role]?'#':t} // đi được trên hồ của mình
 const each=(x,y,fn)=>{for(let j=Math.floor(y-CH+E);j<=Math.floor(y-E);j++)for(let i=Math.floor(x-CW/2+E);i<=Math.floor(x+CW/2-E);i++)if(fn(at(i,j),i,j))return true;return false}
 const solid=(x,y)=>each(x,y,c=>c==='#'), dead=(x,y)=>each(x,y,c=>'FWA'.includes(c)&&c!==SAFE[role])
 const ladder=(x,y)=>at(Math.floor(x),Math.floor(y-.05))==='H'
 const ground=(x,y)=>{if(Math.abs(y-Math.round(y))>E)return false;const j=Math.round(y);for(let i=Math.floor(x-CW/2+E);i<=Math.floor(x+CW/2-E);i++){const c=at(i,j);if(c==='#'||(c==='H'&&at(i,j-1)!=='H'))return true}return false}
 const s=M.zones[startZone],seen=new Set(),q=[],stand=[]
 const push=(x,y,v)=>{x=Math.round(x/DX)*DX;y=Math.round(y*50)/50;const k=(Math.round(x/DX)*2000+Math.round(y*50))*1000+Math.round(v*10)+300;if(seen.has(k)||solid(x,y)||dead(x,y))return;seen.add(k);q.push([x,y,v])}
 push(s.x,s.y,0)
 for(let n=0;n<q.length;n++){const [x,y,v]=q[n],on=v===0&&ground(x,y)
  if(on){stand.push([x,y]);if(open.has('lift')){const b=M.barriers.lift;if(y===b.y&&x>b.x+.3&&x<b.x+b.w-.3)push(x,b.to.y,0)}}
  if(ladder(x,y)||(on&&at(Math.floor(x),Math.round(y))==='H'))for(const dy of [-.1,.1])push(x,y+dy,0)
  for(const d of [-DX,0,DX]){
   if(ladder(x,y)&&v===0&&d)push(x+d,y,0)
   for(const v1 of on?[0,-V0]:[v]){
    if(on&&v1===0){push(x+d,y,0);continue}
    const nv=Math.min(v1+G*DT,18);let nx=solid(x+d,y)?x:x+d,ny=y+(v1+nv)/2*DT,ov=nv
    if(nv>0){for(let j=Math.floor(y+E)+(Math.abs(y-Math.round(y))<E?0:1);j<=ny+E;j++)if(j>=y-E&&ground(nx,j)){ny=j;ov=0;break}}
    else if(solid(nx,ny)){ny=y;ov=.1}
    push(nx,ny,ov)}}}
 return {has:p=>stand.some(([x,y])=>Math.abs(x-p.x)<.45&&Math.abs(y-p.y)<.01),stand}
}
const zones=Object.keys(M.zones)
const passable=(role,from,to,open)=>{ // sơ đồ vùng: đúng các luật mà phần B sử dụng
 if(from==='hall'&&to==='mid')return true
 return Object.entries(M.barriers).some(([id,b])=>{
  const [A,B]=LINK[id],pair=(A===from&&B===to)||(b.kind!=='mover'&&B===from&&A===to);if(!pair)return false
  return open.has(id)||open.has(id+'.auto')||(b.kind==='bridge'&&id.slice(7)===role)})}
// trên bản đồ thật, thang máy đang ở tầng trên thì bịt lỗ sàn: tạm thời không nhảy xuống được
const closure=(role,from,open)=>{const s=new Set([from]);for(const z of s)for(const t of zones)if(passable(role,z,t,open)&&!(z==='hall'&&t==='mid'&&open.has('lift')))s.add(t);return s}
console.log(`\n${L.id} – ${L.name}`)
if(!part||part==='map'){
 console.log(`\nA. HÌNH HỌC (nhảy cao ${JUMP} ô, chạy ${RUN} ô/giây)`)
 let n=0,bad=[]
 const sets=[[],...Object.keys(M.barriers).map(b=>[b]),Object.keys(M.barriers)].map(a=>new Set(a))
 for(const role of ELEMENTS)for(const z of zones)for(const open of sets){
  const r=reach(role,z,open),exp=closure(role,z,open);n++
  for(const t of zones)if(r.has(M.zones[t])!==exp.has(t))bad.push(`${role} ${z}→${t} mở[${[...open]}] thực tế=${r.has(M.zones[t])}`)
  for(const [id,s] of Object.entries(M.sensors))if(s.zone===z&&!r.has(s))bad.push(`${role} không tới được ${id} từ ${z}`)
 }
 check(!bad.length,`${n} tình huống: đường đi thật khớp sơ đồ vùng, không có lối tắt`);bad.slice(0,15).forEach(b=>console.log('       ',b))
 const lb=M.barriers.lift
 check(Object.values(M.sensors).every(s=>s.kind!=='plate'||s.y!==lb.y||s.x+.5+CW<lb.x||s.x-.5-CW>lb.x+lb.w),'Không thể vừa đứng trên nút vừa đứng trên thang máy')
 const a=new Set(),hall=reach('fire','hall',a),t=M.gems.find(g=>g.role==='team')
 check(!hall.has({x:t.x,y:t.y+1}),'Vật phẩm chung không lấy được nếu không dùng hộp')
 const own=M.gems.filter(g=>g.role!=='team')
 const near=(role,g)=>zones.slice(0,-1).some(z=>reach(role,z,a).stand.some(([x,y])=>Math.abs(x-g.x)<1.2&&y-g.y>0&&y-g.y<CH+JUMP))
 check(own.every(g=>near(g.role,g)),'Mỗi nhân vật tới được mọi vật phẩm của mình')
}

// ---------- B. Puzzle ----------
const perms=a=>a.length<2?[a]:a.flatMap((x,i)=>perms([...a.slice(0,i),...a.slice(i+1)]).map(p=>[x,...p]))
function analyse(cfg,roles){
 const bind=Object.fromEntries(cfg.slots.map((s,i)=>[s,roles[i]]));bind.z=ELEMENTS.find(e=>!roles.includes(e))
 const sub=o=>JSON.parse(JSON.stringify(o).replace(/\$([abcz])/g,(_,s)=>bind[s]))
 const sig=sub(cfg.signals),ids=sig.map(s=>s.id)
 const leverIds=Object.keys(M.sensors).filter(s=>M.sensors[s].kind==='lever'&&JSON.stringify(sig).includes(`"${s}"`))
 const used=Object.keys(M.sensors).filter(s=>JSON.stringify(sig).includes(`"${s}"`))
 const ev=(e,c)=>e.all?e.all.every(x=>ev(x,c)):e.any?e.any.some(x=>ev(x,c)):e.held?c.pos.includes(e.held):e.lever?c.lev.has(e.lever):c.on.has(e.signal)
 const settle=(pos,lev,prev)=>{const on=new Set(prev.filter(i=>sig.find(s=>s.id===i).mode!=='hold'))
  for(let k=0;k<3;k++)for(const s of sig)if(ev(s.when,{pos,lev,on}))on.add(s.id);return ids.filter(i=>on.has(i))}
 const zoneOf=p=>M.sensors[p]?.zone??p
 // thang máy không có độ trễ này: phải có người khác giữ nút suốt lúc đi lên
 // trạng thái: vị trí, cần gạt, tín hiệu đang bật, tín hiệu vừa tắt (cửa còn đang đóng nên vẫn kịp lách qua)
 const mk=(pos,lev,prevOn)=>{const on=settle(pos,lev,prevOn);return {pos,lev,on,fade:prevOn.filter(i=>!on.includes(i)&&M.barriers[i]&&M.barriers[i].kind!=='mover')}}
 const key=s=>[s.pos,[...s.lev].sort(),s.on,s.fade].join('|')
 const start=mk(roles.map(()=>'hub'),new Set,[])
 const next=(s,idle)=>{const out=[]
  roles.forEach((r,i)=>{if(i===idle)return
   const z=zoneOf(s.pos[i]),open=new Set([...s.on,...s.fade])
   const go=(p,why)=>{const pos=[...s.pos];pos[i]=p;const lev=new Set(s.lev);if(leverIds.includes(p))lev.add(p);out.push([mk(pos,lev,s.on),`${r}: ${why}`])}
   if(s.pos[i]!==z)go(z,`rời ${s.pos[i]}`)
   for(const u of used)if(M.sensors[u].zone===z&&u!==s.pos[i])go(u,(M.sensors[u].kind==='lever'?'gạt ':'đứng giữ ')+u)
   const [L0,L1]=LINK.lift
   for(const t of zones)if(t!==z&&passable(r,z,t,open)&&!(s.pos[i]!==z&&L0===z&&L1===t))go(t,`${z} → ${t}`)})
  if(s.fade.length)out.push([{...s,fade:[]},null])
  for(const g of sig)if(g.mode==='timer'&&s.on.includes(g.id))out.push([mk(s.pos,s.lev,s.on.filter(i=>i!==g.id)),null])
  return out}
 const win=s=>s.pos.every(p=>p==='exit')
 const explore=idle=>{const k0=key(start),seen=new Map([[k0,{s:start}]]),q=[k0],back=new Map,wins=[]
  for(let n=0;n<q.length;n++){const {s}=seen.get(q[n]);if(win(s)){wins.push(q[n]);continue}
   for(const [t,why] of next(s,idle)){const k=key(t);if(!seen.has(k)){seen.set(k,{s:t,from:q[n],why});q.push(k)}(back.get(k)??back.set(k,[]).get(k)).push(q[n])}}
  return {seen,back,wins}}
 const full=explore(-1),ok=new Set(full.wins),st=[...full.wins]
 while(st.length)for(const p of full.back.get(st.pop())??[])if(!ok.has(p)){ok.add(p);st.push(p)}
 const path=[];for(let k=full.wins[0];k;k=full.seen.get(k).from){const w=full.seen.get(k).why;if(w)path.unshift(w)}
 const stuck=[...full.seen.keys()].filter(k=>!ok.has(k))
 return {states:full.seen.size,solvable:full.wins.length>0,stuck,path,carried:roles.filter((_,i)=>[...explore(i).seen.values()].some(({s})=>win(s)||L.design.needsEveryone.some(e=>s.lev.has(e)||s.on.includes(e)))||path.filter(p=>p.startsWith(roles[i]+':')&&/giữ|gạt/.test(p)).length===0)}
}
const solutions={}
for(const mode of ['coop2','coop3']){
 if(part&&part!==mode)continue
 const cfg=L[mode];console.log(`\nB. ${mode.toUpperCase()}`)
 for(const set of mode==='coop2'?[['fire','water'],['fire','acid'],['water','acid']]:[ELEMENTS])for(const roles of perms(set)){
  const r=analyse(cfg,roles),n=roles.join(' + ')
  check(r.solvable&&!r.stuck.length&&!r.carried.length,`${n.padEnd(22)} ${String(r.states).padStart(6)} trạng thái | giải được: ${r.solvable?'có':'KHÔNG'} | bế tắc: ${r.stuck.length} | người thừa: ${r.carried.join(',')||'không'}`)
  r.stuck.slice(0,2).forEach(s=>console.log('        ',s));solutions[mode]??=r.path}
}
if(process.argv.includes('--solution'))for(const [m,p] of Object.entries(solutions)){console.log(`\nLời giải ngắn nhất ${m.toUpperCase()}:`);p.forEach((s,i)=>console.log(`  ${i+1}. ${s}`))}
console.log(failed?`\nKẾT QUẢ: ${failed} mục lỗi`:'\nKẾT QUẢ: tất cả đạt');process.exitCode=failed?1:0
