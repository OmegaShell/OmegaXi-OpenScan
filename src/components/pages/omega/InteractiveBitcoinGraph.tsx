import {useEffect,useMemo,useRef,useState} from "react";
import {useTranslation} from "react-i18next";
import {L} from "../../../i18n";
import "./InteractiveBitcoinGraph.css";
type GNode={id:string;type:string;txid?:string;outpoint?:string;address?:string;script_hash?:string;script_type?:string;amount_satoshi?:string;timestamp?:number;alerts?:string[];spent?:boolean;expandable?:boolean;block_height?:number;fee_satoshi?:string};
type Edge={id:string;source:string;target:string;kind:string;outpoint:string;amount_satoshi:string|null};
type Graph={ok:boolean;root_id:string;nodes:GNode[];edges:Edge[];next_offset?:number|null;next_cursor?:string|null;spent?:boolean;consumer_input_verified?:boolean;error?:string;list_source?:{source_published_at:string}};
type Branch={id:string;parent:string;direction:"in"|"out";data:Graph;collapsed:boolean};
const COLORS:Record<string,string>={transaction:"#006D77",utxo:"#F2B705",address:"#0047B3",script:"#7A0E56",coinbase:"#6FA8DC"};
const short=(s:string,n=11)=>s.length>n+8?s.slice(0,n)+"…"+s.slice(-6):s;
const compact=(s?:string|null)=>s==null?"—":sat(s).replace(/(\.\d*?[1-9])0+ BTC$|\.0+ BTC$/,"$1 BTC");
const sat=(s?:string|null)=>{if(!s||!/^\d+$/.test(s))return "—";let v=BigInt(s);return (v/100000000n)+"."+(v%100000000n).toString().padStart(8,"0")+" BTC";};
function parseBTC(s:string){if(!/^\d+(?:\.\d{0,8})?$/.test(s.trim()))return null;let [a,b=""]=s.trim().split(".");return BigInt(a||"0")*100000000n+BigInt(b.padEnd(8,"0"));}
function merge(a:Graph,b:Graph):Graph{const n=new Map(a.nodes.map(x=>[x.id,x]));b.nodes.forEach(x=>n.set(x.id,{...n.get(x.id),...x}));const e=new Map(a.edges.map(x=>[x.id,x]));b.edges.forEach(x=>e.set(x.id,x));return {...a,...b,root_id:a.root_id,nodes:[...n.values()],edges:[...e.values()]};}
function visibleGraph(base:Graph,branches:Branch[]){let g=base;let done=new Set<string>();for(let pass=0;pass<branches.length;pass++){let changed=false;for(const b of branches)if(!b.collapsed&&!done.has(b.id)&&g.nodes.some(n=>n.id===b.parent)){g=merge(g,b.data);done.add(b.id);changed=true;}if(!changed)break;}return g;}
function levels(g:Graph){const l=new Map<string,number>([[g.root_id,0]]);const flow=g.edges.filter(e=>e.kind!=="locking_condition");for(let i=0;i<g.nodes.length;i++){let change=false;for(const e of flow){if(l.has(e.source)&&!l.has(e.target)){l.set(e.target,l.get(e.source)!+1);change=true;}else if(!l.has(e.source)&&l.has(e.target)){l.set(e.source,l.get(e.target)!-1);change=true;}}if(!change)break;}for(const e of g.edges.filter(e=>e.kind==="locking_condition")){if(l.has(e.source)&&!l.has(e.target))l.set(e.target,l.get(e.source)!);if(!l.has(e.source)&&l.has(e.target))l.set(e.source,l.get(e.target)!);}return l;}
async function get(path:string){const r=await fetch("/psi/api/v1/psi/bitcoin/"+path,{signal:AbortSignal.timeout(28000),cache:"no-store"});const d=await r.json();if(!r.ok||!d.ok)throw Error(d.error||"HTTP "+r.status);return d as Graph;}
export default function InteractiveBitcoinGraph({txid}:{txid:string}){
 useTranslation();const [base,setBase]=useState<Graph|null>(null),[branches,setBranches]=useState<Branch[]>([]),[selected,setSelected]=useState(""),[loading,setLoading]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const [maxDepth,setMaxDepth]=useState(6),[maxTx,setMaxTx]=useState(24),[pageSize,setPageSize]=useState(5),[min,setMin]=useState(""),[max,setMax]=useState(""),[from,setFrom]=useState(""),[to,setTo]=useState("");
 const [full,setFull]=useState(false),[viewport,setViewport]=useState<{x:number;y:number;w:number;h:number}|null>(null);
 const container=useRef<HTMLElement>(null),svg=useRef<SVGSVGElement>(null);const drag=useRef<{px:number;py:number;x:number;y:number;w:number;h:number;nodeId:string|null;moved:boolean}|null>(null);const pointers=useRef(new Map<number,{x:number;y:number}>());const pinch=useRef<{distance:number;cx:number;cy:number;x:number;y:number;w:number;h:number}|null>(null);const seq=useRef(0);
 useEffect(()=>{const n=++seq.current;setBase(null);setBranches([]);setSelected("");setViewport(null);setError("");setNotice("");setLoading(true);get("graph/"+txid).then(d=>{if(seq.current!==n)return;setBase(d);setSelected(d.root_id);}).catch(e=>{if(seq.current===n)setError(String(e));}).finally(()=>{if(seq.current===n)setLoading(false);});return()=>{seq.current++;};},[txid]);
 const all=useMemo(()=>base?visibleGraph(base,branches):null,[base,branches]);
 const depth=useMemo(()=>all?levels(all):new Map<string,number>(),[all]);
 const layout=useMemo(()=>{
  if(!all)return {nodes:[] as GNode[],edges:[] as Edge[],positions:new Map<string,{x:number;y:number}>(),w:1000,h:460};
  const nodeMap=new Map(all.nodes.map(n=>[n.id,n]));
  const lo=parseBTC(min),hi=parseBTC(max),fromTs=from?Date.parse(from)/1000:null,toTs=to?Date.parse(to+"T23:59:59")/1000:null;
  const eligible=(e:Edge)=>{if(Math.abs(depth.get(e.source)||0)>maxDepth||Math.abs(depth.get(e.target)||0)>maxDepth)return false;if(e.kind!=="locking_condition"&&e.amount_satoshi!==null){let v=BigInt(e.amount_satoshi);if(lo!==null&&v<lo||hi!==null&&v>hi)return false;}const t=[nodeMap.get(e.source)?.timestamp,nodeMap.get(e.target)?.timestamp].find(x=>x!=null);if(t!=null&&(fromTs!==null&&t<fromTs||toTs!==null&&t>toTs))return false;return true;};
  let edges=all.edges.filter(eligible);const ids=new Set([all.root_id,...edges.flatMap(e=>[e.source,e.target])]);const nodes=all.nodes.filter(n=>ids.has(n.id)&&Math.abs(depth.get(n.id)||0)<=maxDepth);
  edges=edges.filter(e=>nodes.some(n=>n.id===e.source)&&nodes.some(n=>n.id===e.target));
  const groups=new Map<number,GNode[]>();for(const n of nodes){const l=depth.get(n.id)||0;const group=groups.get(l)||[];group.push(n);groups.set(l,group);}
  const keys=[...groups.keys()].sort((a,b)=>a-b);const minL=keys[0]||0,maxL=keys[keys.length-1]||0;
  let maxRows=Math.max(1,...[...groups.values()].map(a=>a.length));const w=Math.max(950,(maxL-minL+1)*255+70),h=Math.max(420,maxRows*96+76);const positions=new Map<string,{x:number;y:number}>();
  for(const l of keys){const arr=groups.get(l)!;const parentY=(n:GNode)=>{const parent=edges.find(e=>e.target===n.id&&e.kind!=="locking_condition"&&positions.has(e.source));return parent?positions.get(parent.source)!.y:Infinity;};arr.sort((a,b)=>{const ay=parentY(a),by=parentY(b);if(ay!==by&&Number.isFinite(ay)&&Number.isFinite(by))return ay-by;if(a.type===b.type)return a.id.localeCompare(b.id);return ["transaction","utxo","address","script","coinbase"].indexOf(a.type)-["transaction","utxo","address","script","coinbase"].indexOf(b.type);});arr.forEach((n,i)=>positions.set(n.id,{x:35+(l-minL)*255+(w-(maxL-minL+1)*255-70)/2,y:38+(h-arr.length*96)/2+i*96}));}
  return {nodes,edges,positions,w,h};
 },[all,depth,min,max,from,to,maxDepth]);
 const mobile=typeof window!=="undefined"&&window.matchMedia("(max-width:600px)").matches;const focus=layout.positions.get(selected)||layout.positions.get(all?.root_id||"");const view=viewport||(mobile&&focus?{x:Math.max(0,focus.x-240),y:Math.max(0,focus.y-160),w:650,h:620}:{x:0,y:0,w:layout.w,h:layout.h});
 function zoom(f:number){setViewport(v=>{const c=v||view;let w=Math.max(200,Math.min(8000,c.w*f)),h=c.h*w/c.w;return{x:c.x+(c.w-w)/2,y:c.y+(c.h-h)/2,w,h}});}
 function toggleFull(){const el=container.current;if(document.fullscreenElement===el){void document.exitFullscreen();setFull(false);return;}if(full){setFull(false);return;}if(el?.requestFullscreen){el.requestFullscreen().then(()=>setFull(true)).catch(()=>setFull(true));}else setFull(true);}
 useEffect(()=>{const fn=()=>{if(!document.fullscreenElement)setFull(false);};document.addEventListener("fullscreenchange",fn);return()=>document.removeEventListener("fullscreenchange",fn);},[]);
 function mouseDown(e:React.PointerEvent<SVGSVGElement>){
  const id=(e.target as Element).closest("[data-graph-node]")?.getAttribute("data-graph-node")||null;
  pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});svg.current?.setPointerCapture(e.pointerId);e.preventDefault();
  if(pointers.current.size===2){const [a,b]=[...pointers.current.values()];pinch.current={distance:Math.max(10,Math.hypot(a!.x-b!.x,a!.y-b!.y)),cx:(a!.x+b!.x)/2,cy:(a!.y+b!.y)/2,...view};drag.current=null;return;}
  drag.current={px:e.clientX,py:e.clientY,...view,nodeId:id,moved:false};
 }
 function mouseMove(e:React.PointerEvent<SVGSVGElement>){
  if(!pointers.current.has(e.pointerId)||!svg.current)return;pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const b=svg.current.getBoundingClientRect();
  if(pinch.current&&pointers.current.size>=2){const [a,c]=[...pointers.current.values()],p=pinch.current;const distance=Math.max(10,Math.hypot(a!.x-c!.x,a!.y-c!.y));let w=Math.max(180,Math.min(8000,p.w*p.distance/distance)),h=p.h*w/p.w;let scale=Math.max(p.w/b.width,p.h/b.height),cx=(a!.x+c!.x)/2,cy=(a!.y+c!.y)/2;setViewport({x:p.x+(p.w-w)/2-(cx-p.cx)*scale,y:p.y+(p.h-h)/2-(cy-p.cy)*scale,w,h});return;}
  const d=drag.current;if(!d)return;const dx=e.clientX-d.px,dy=e.clientY-d.py;if(Math.hypot(dx,dy)>5)d.moved=true;if(!d.moved)return;const scale=Math.max(d.w/b.width,d.h/b.height);setViewport({x:d.x-dx*scale,y:d.y-dy*scale,w:d.w,h:d.h});
 }
 function mouseUp(e:React.PointerEvent<SVGSVGElement>){
  if(!pointers.current.has(e.pointerId))return;const d=drag.current;const wasPinch=!!pinch.current;pointers.current.delete(e.pointerId);
  if(svg.current?.hasPointerCapture(e.pointerId))svg.current.releasePointerCapture(e.pointerId);
  if(wasPinch){pinch.current=null;drag.current=null;const rest=[...pointers.current.values()][0];if(rest)drag.current={px:rest.x,py:rest.y,...view,nodeId:null,moved:true};return;}
  if(e.type!=="pointercancel"&&d&&!d.moved&&d.nodeId)pick(d.nodeId);drag.current=null;
 }
 function pick(id:string){setSelected(id);setNotice("");}
 async function expand(direction:"in"|"out",more=false){if(!base||!all||loading||!selected)return;const node=all.nodes.find(n=>n.id===selected);if(!node?.expandable)return;
  if(Math.abs(depth.get(selected)||0)>=maxDepth){setNotice(L("حد عمق پیمایش رسیده است.","Depth limit reached."));return;}
  const id=selected+"|"+direction;const existing=branches.find(b=>b.id===id);
  if(existing&&!more){setBranches(bs=>bs.map(b=>b.id===id?{...b,collapsed:false}:b));setNotice(L("شاخهٔ قبلی نمایش داده شد.","Existing branch restored."));return;}
  const q=new URLSearchParams({node:selected,direction,limit:String(pageSize)});if(more&&existing?.data.next_offset!=null)q.set("offset",String(existing.data.next_offset));if(more&&existing?.data.next_cursor)q.set("cursor",existing.data.next_cursor);
  const n=seq.current;setLoading(true);setError("");setNotice("");
  try{const g=await get("expand?"+q.toString());if(n!==seq.current)return;const allLoaded=branches.reduce((g,b)=>merge(g,b.data),base);
   const total=new Set([...allLoaded.nodes,...g.nodes].filter(x=>x.type==="transaction").map(x=>x.id)).size;
   if(total>maxTx){setNotice(L("سقف تعداد تراکنش‌ها رسیده؛ حد را افزایش بده.","Transaction cap reached; raise the limit."));return;}
   setBranches(bs=>existing?bs.map(b=>b.id===id?{...b,data:merge(b.data,g),collapsed:false}:b):[...bs,{id,parent:selected,direction,data:g,collapsed:false}]);setViewport(null);
   setNotice(g.spent===false?L("این خروجی در منبع هنوز مصرف نشده است.","Source reports this output unspent."):g.consumer_input_verified?L("ورودی تراکنش مصرف‌کننده با outpoint تطبیق داده شد.","Consumer input verified against exact outpoint."):L("شاخه افزوده شد؛ گراف قبلی حفظ شد.","Branch added; prior graph preserved."));
  }catch(e){if(n===seq.current)setError(String(e));}finally{if(n===seq.current)setLoading(false);}
 }
 const node=all?.nodes.find(n=>n.id===selected);
 const typeName=(t:string)=>({transaction:L("تراکنش","Transaction"),utxo:"UTXO",address:L("آدرس","Address"),script:L("اسکریپت","Script"),coinbase:"Coinbase"} as Record<string,string>)[t]||t;
 const nodeLabel=(n:GNode)=>n.outpoint?short(n.txid||n.outpoint)+":"+n.outpoint.split(":").at(-1):short(n.address||n.txid||n.script_hash||n.id);
 const next=(dir:"in"|"out")=>branches.find(b=>b.parent===selected&&b.direction===dir&&!b.collapsed&&(b.data.next_offset!=null||b.data.next_cursor));
 const listSource=base?.list_source?.source_published_at;
 return <section ref={container} className={"omega-insight-card omega-btc-interactive"+(full?" omega-graph-full":"")} aria-label={L("اکسپلورر گراف تعاملی","Interactive graph explorer")}>
 <div className="omega-insight-title"><h2>{L("اکسپلورر گراف تعاملی","Interactive graph explorer")}</h2><span>Ω.Ψ ← Ω.Π</span></div>
 <p>{L("مسیر خرج واقعی UTXO و شرایط قفل؛ یک گره را انتخاب و شاخهٔ ورودی یا خروجی را گسترش بده. ارتباط اسکریپت/آدرس خط‌چین است، نه انتقال اضافی.","Follow actual UTXO spends and locking conditions. Select a node and expand upstream/downstream. Dotted address/script links are not extra transfers.")}</p>
 <div className="omega-graph-toolbar"><button onClick={()=>zoom(.75)} aria-label={L("بزرگ‌نمایی","Zoom in")}>＋</button><button onClick={()=>zoom(1.33)} aria-label={L("کوچک‌نمایی","Zoom out")}>−</button><button onClick={()=>setViewport({x:0,y:0,w:layout.w,h:layout.h})}>{L("تناسب","Fit")}</button><button onClick={toggleFull}>{full?L("خروج تمام‌صفحه","Exit fullscreen"):L("تمام‌صفحه","Fullscreen")}</button><button disabled={!base||loading} onClick={()=>{setBranches([]);setSelected(base?.root_id||"");setViewport(null);setError("");setNotice("");}}>{L("بازگردانی","Reset graph")}</button></div>
 <details className="omega-graph-filters"><summary>{L("فیلتر و محدودیت پیمایش","Filters and traversal limits")}</summary><div><label>{L("کمترین BTC","Min BTC")}<input inputMode="decimal" value={min} onChange={e=>setMin(e.target.value)} placeholder="0"/></label><label>{L("بیشترین BTC","Max BTC")}<input inputMode="decimal" value={max} onChange={e=>setMax(e.target.value)}/></label><label>{L("از تاریخ","From date")}<input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label>{L("تا تاریخ","To date")}<input type="date" value={to} onChange={e=>setTo(e.target.value)}/></label><label>{L("عمق","Depth")}<input type="number" min={1} max={12} value={maxDepth} onChange={e=>setMaxDepth(Math.max(1,Math.min(12,Number(e.target.value)||1)))}/></label><label>{L("حد تراکنش","Max transactions")}<input type="number" min={3} max={60} value={maxTx} onChange={e=>setMaxTx(Math.max(3,Math.min(60,Number(e.target.value)||3)))}/></label><label>{L("اندازه صفحه","Page size")}<input type="number" min={1} max={10} value={pageSize} onChange={e=>setPageSize(Math.max(1,Math.min(10,Number(e.target.value)||1)))}/></label></div><small>{L("فیلتر فقط روی گراف بارگذاری‌شده اعمال می‌شود؛ تاریخ نامعلوم حذف نمی‌شود.","Filters apply to loaded graph only; unknown dates are retained.")}</small></details>
 <div className="omega-graph-legend">{["transaction","utxo","address","script"].map(k=><span key={k}><i style={{background:COLORS[k]}}/>{typeName(k)}</span>)}<span><i style={{background:"#D90C05"}}/>#OFAC_SDN</span></div>
 {loading&&<p role="status">{L("در حال دریافت داده از سای…","Fetching data from Psi…")}</p>}{error&&<p role="alert" className="omega-graph-error">{error}</p>}{notice&&<p role="status">{notice}</p>}
 {all&&<><div className="omega-graph-viewport"><svg ref={svg} role="img" aria-label={L("گراف جهت‌دار تراکنش‌ها و UTXO","Directed transaction and UTXO graph")} viewBox={view.x+" "+view.y+" "+view.w+" "+view.h} onPointerDown={mouseDown} onPointerMove={mouseMove} onPointerUp={mouseUp} onPointerCancel={mouseUp}>
 <defs><marker id="omega-btc-arrow" markerUnits="userSpaceOnUse" markerWidth="9" markerHeight="9" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#006D77"/></marker></defs>
 {layout.edges.map(e=>{const a=layout.positions.get(e.source),b=layout.positions.get(e.target);if(!a||!b)return null;const link=e.kind==="locking_condition",x1=a.x+180,y1=a.y+31,x2=b.x,y2=b.y+31;const d=link||x2<=x1?"M"+(a.x+90)+" "+(a.y+62)+" C"+(a.x+90)+" "+(a.y+82)+" "+(b.x+90)+" "+(b.y-20)+" "+(b.x+90)+" "+b.y:"M"+x1+" "+y1+" C"+(x1+30)+" "+y1+" "+(x2-30)+" "+y2+" "+x2+" "+y2;const v=Number(e.amount_satoshi||0)/1e8;return <g key={e.id}><path d={d} fill="none" stroke={link?"#8B9398":"#006D77"} strokeWidth={link?1.5:Math.min(9,1.8+Math.log10(1+Math.max(0,v))*1.35)} strokeDasharray={link?"5 4":undefined} markerEnd={link?undefined:"url(#omega-btc-arrow)"}/>{!link&&e.amount_satoshi!=null&&<text x={(x1+x2)/2} y={(y1+y2)/2-8} textAnchor="middle" className="omega-edge-label"><title>{sat(e.amount_satoshi)}</title>{compact(e.amount_satoshi)}</text>}</g>;})}
 {layout.nodes.map(n=>{const p=layout.positions.get(n.id)!;const warn=!!n.alerts?.length;return <g key={n.id} data-graph-node={n.id} tabIndex={0} role="button" aria-label={typeName(n.type)+" "+(n.outpoint||n.address||n.txid||n.script_hash||n.id)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();pick(n.id);}}}><title>{n.id}</title><rect x={p.x} y={p.y} width="180" height="62" rx={n.type==="address"?28:9} className="omega-graph-node" stroke={warn?"#D90C05":COLORS[n.type]||"#006D77"} strokeWidth={selected===n.id?4:2}/><rect x={p.x+6} y={p.y+6} width="7" height="50" rx="3" fill={warn?"#D90C05":COLORS[n.type]||"#006D77"}/><text x={p.x+21} y={p.y+23} className="omega-node-type">{typeName(n.type)}{n.script_type?" · "+n.script_type:""}{warn?" · !":""}</text><text x={p.x+21} y={p.y+45} className="omega-node-label">{nodeLabel(n)}</text></g>;})}
 </svg></div><p className="omega-graph-stats">{layout.nodes.length} / {all.nodes.length} {L("گره","nodes")} · {layout.edges.length} / {all.edges.length} {L("یال","edges")} · {L("تراکنش","Transactions")}: {all.nodes.filter(n=>n.type==="transaction").length}</p>
 {node&&<div className="omega-node-inspector"><h3>{typeName(node.type)}</h3><p dir="ltr" className="omega-node-id">{node.outpoint||node.address||node.txid||node.script_hash||node.id}</p><p>{node.amount_satoshi?sat(node.amount_satoshi):""}{node.script_type?" · "+node.script_type:""}{node.spent===true?" · "+L("مصرف‌شده","Spent"):node.spent===false?" · "+L("مصرف‌نشده","Unspent"):""} {node.alerts?.length?node.alerts.map(x=>"#"+x).join(" "):""}</p>
 <div className="omega-graph-toolbar"><button disabled={!node.expandable||loading} onClick={()=>void expand("in")}>{L("گسترش ورودی ←","Expand incoming ←")}</button><button disabled={!node.expandable||loading} onClick={()=>void expand("out")}>{L("گسترش خروجی →","Expand outgoing →")}</button>{next("in")&&<button disabled={loading} onClick={()=>void expand("in",true)}>{L("ورودی‌های بیشتر","More incoming")}</button>}{next("out")&&<button disabled={loading} onClick={()=>void expand("out",true)}>{L("خروجی‌های بیشتر","More outgoing")}</button>}{branches.some(b=>b.parent===selected&&!b.collapsed)&&<button disabled={loading} onClick={()=>{setBranches(bs=>bs.map(b=>b.parent===selected?{...b,collapsed:true}:b));setViewport(null);}}>{L("جمع کردن شاخه","Collapse branches")}</button>}</div></div>}
 <details><summary>{L("جدول گره‌ها و یال‌های نمایش‌داده‌شده","Visible nodes and edges table")}</summary><div className="omega-graph-edge-table">{layout.edges.map(e=><div key={e.id}><button onClick={()=>pick(e.source)}>{short(e.source,14)}</button><span>{e.kind==="locking_condition"?L("قفل","Lock"):sat(e.amount_satoshi)}</span><button onClick={()=>pick(e.target)}>{short(e.target,14)}</button></div>)}</div></details></>}
 <small>{L("منبع OFAC:","OFAC publication:")} {listSource||"—"} · {L("عدم تطبیق به‌معنی نبود ریسک نیست. تراکنش‌های مشاهده‌شده، تاریخچه کامل شبکه نیست.","No match does not mean risk-free. Observed transactions are not full network history.")}</small>
 </section>;
}

