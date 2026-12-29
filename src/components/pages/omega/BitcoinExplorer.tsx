import {useEffect,useState} from "react";
import {useNavigate,useParams,Link} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {L} from "../../../i18n";
import DashboardShell from "../evm/network/DashboardShell";
import BitcoinAlerts from "./BitcoinAlerts";
import InteractiveBitcoinGraph from "./InteractiveBitcoinGraph";
import {useMarketPrice} from "./NetworkFeeStats";
const BTC=/^(?:[13][1-9A-HJ-NP-Za-km-z]{25,34}|bc1[ac-hj-np-z02-9]{11,87})$/;
const HEX=/^[a-fA-F0-9]{64}$/;
const shorten=(s:string)=>s.length>20?s.slice(0,10)+"…"+s.slice(-7):s;
async function pi(method:string,params:unknown[]){const r=await fetch("/pi/api/bitcoin",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method,params}),signal:AbortSignal.timeout(24000)});const d=await r.json();if(!r.ok||d.error||d.result?.network!=="bitcoin")throw Error(d.error?.message||"OmegaPi HTTP "+r.status);return d.result;}
async function psi(path:string){const r=await fetch("/psi/api/v1/psi/bitcoin/"+path,{signal:AbortSignal.timeout(24000)});const d=await r.json();if(!r.ok||!d.ok)throw Error(d.error||"OmegaPsi HTTP "+r.status);return d;}
function amount(n:unknown){if(typeof n!=="string"||!/^\d+$/.test(n))return "—";const k=BigInt(n);return (k/100000000n)+"."+(k%100000000n).toString().padStart(8,"0")+" BTC";}
export default function BitcoinExplorer(){
 useTranslation();const market=useMarketPrice("bitcoin");const {filter,address}=useParams();const nav=useNavigate();
 const path=window.location.hash;const [query,setQuery]=useState(filter||address||"");const [kind,setKind]=useState(path.includes("/btc/graph")?"tx":"auto");const [head,setHead]=useState<any>(null);const [data,setData]=useState<any>(null);const [status,setStatus]=useState("");const [error,setError]=useState("");const [busy,setBusy]=useState(false);
 async function loadHead(){try{setHead(await pi("getBlock",["latest",0,8]));}catch(e){setStatus(String(e));}}
 useEffect(()=>{void loadHead();},[]);
 useEffect(()=>{let alive=true;setError("");setData(null);if(!filter&&!address)return;setBusy(true);setQuery(filter||address||"");(async()=>{try{
  if(address){const [balance,history,labels]=await Promise.all([pi("getBalance",[address]),pi("getAddressHistory",[address]),psi("address/"+encodeURIComponent(address))]);if(alive)setData({balance,history,labels});}
  else if(path.includes("/block/")){const b=await pi("getBlock",[filter,0,100]);if(alive)setData({block:b});}
  else if(filter){const g=await psi("tx/"+filter);if(alive)setData(g);}
 }catch(e){if(alive)setError(String(e));}finally{if(alive)setBusy(false);}})();return()=>{alive=false;};},[filter,address,path]);
 function search(e:React.FormEvent){e.preventDefault();const v=query.trim();const k=kind==="auto"?(BTC.test(v)?"address":/^\d{1,9}$/.test(v)?"block":"tx"):kind;if((k==="address"&&!BTC.test(v))||(k==="tx"&&!HEX.test(v))||(k==="block"&&!HEX.test(v)&&!/^\d{1,9}$/.test(v))){setError(L("آدرس، ارتفاع یا هش نامعتبر است","Invalid address, height or hash"));return;}nav("/btc/"+k+"/"+encodeURIComponent(v));}
 const headText=head?.block_number?.toString()||"—";
 const card=(label:string,value:unknown)=><div className="dashboard-stat-card" key={label}><div className="dashboard-stat-label">{label}</div><div className="dashboard-stat-value" dir="ltr">{String(value??"—")}</div></div>;
 const labels=(a:string)=>((data?.matched_addresses||data?.labels?.matched_addresses||[]) as any[]).filter(x=>x.address===a).map(()=>"#OFAC_SDN");
 const link=(a:string|undefined)=>a&&BTC.test(a)?<Link to={"/btc/address/"+a} title={a}>{shorten(a)} {labels(a).join(" ")}</Link>:<span>{a||"—"}</span>;
 const rows=(ids:string[])=><div className="dashboard-table-compact">{ids.map(h=><div className="dashboard-table-row" key={h}><Link className="dashboard-tx-hash omega-row-link" to={"/btc/tx/"+h} title={h}>{shorten(h)}</Link></div>)}</div>;
 const blockCard=(b:any)=><div className="dashboard-table-compact"><div className="dashboard-table-row"><Link to={"/btc/block/"+b.block_number}>{b.block_number}</Link><span>{b.transaction_count} {L("تراکنش","txs")}</span></div></div>;
 const title=(s:string)=><div className="dashboard-table-header"><h3 className="dashboard-table-title">{s}</h3><span className="dashboard-source-label">Ω.Π</span></div>;
 const tx=data?.transaction;
 return <DashboardShell native title={path.includes("/btc/graph")?L("گراف تراکنش بیت‌کوین","Bitcoin transaction graph"):L("بیت‌کوین","Bitcoin")} description={L("دادهٔ برخط بیت‌کوین از امگا پای · تحلیل تراکنش و فهرست رسمی از امگا سای","Live Bitcoin data from OmegaPi · transaction graph and official lists from OmegaPsi")}
 search={<div className="home-search-container"><form onSubmit={search}><div className="home-search-input-wrapper"><input className="home-search-input" aria-label={L("جستجو","Search")} dir="ltr" value={query} onChange={e=>setQuery(e.target.value)} placeholder={L("آدرس / هش تراکنش / ارتفاع بلاک","Address / transaction ID / block height")}/><select aria-label={L("نوع جستجو","Search type")} value={kind} onChange={e=>setKind(e.target.value)}><option value="auto">{L("خودکار","Auto")}</option><option value="tx">{L("تراکنش","Transaction")}</option><option value="block">{L("بلوک","Block")}</option><option value="address">{L("آدرس","Address")}</option></select><button type="submit">{L("جستجو","Search")}</button></div></form></div>}
 status={<p className="omega-network-status" role="status">{head?head.source+" · "+head.timestamp:status||L("در حال دریافت بلاک","Loading latest block")}</p>}
 stats={<div className="dashboard-stats-row">{card(L("قیمت BTC","BTC price"),market?.price!=null?"$"+market.price.toLocaleString():"—")}{card(L("بلاک اخیر","Latest block"),headText)}{card(L("تعداد تراکنش بلاک","Block transactions"),head?.transaction_count)}{card(L("کارمزد تراکنش منتخب","Selected transaction fee"),tx?.fee_btc!=null?tx.fee_btc+" BTC":"—")}</div>}
 blocks={<section className="dashboard-table-section">{title(L("آخرین بلاک","Latest block"))}{head?blockCard(head):<p>—</p>}</section>}
 transactions={<section className="dashboard-table-section">{title(L("تراکنش‌های منتخب از آخرین بلاک","Transactions from latest block"))}{rows(head?.transaction_ids||[])}</section>}>
 {busy&&<p>{L("در حال استعلام…","Loading…")}</p>}{error&&<p role="alert">{error}</p>}
 {data?.block&&<BitcoinAlerts mode="block" value={String(data.block.block_number)}/>}
 {data?.block&&<section className="omega-insight-card"><h2>{L("بلوک","Block")} {data.block.block_number}</h2><p>{data.block.block_hash}</p><p>{data.block.transaction_count} {L("تراکنش؛ صفحهٔ اول","transactions; first page")}</p>{rows(data.block.transaction_ids||[])}</section>}
 {data?.balance&&<BitcoinAlerts mode="address" value={data.balance.address}/>}
 {data?.balance&&<section className="omega-insight-card"><h2 dir="ltr">{data.balance.address} {labels(data.balance.address).join(" ")}</h2><p>{L("موجودی تأیید شده","Confirmed balance")}: {data.balance.confirmed_btc} BTC</p><p>{L("تعداد تراکنش‌ها","Transactions")}: {data.balance.confirmed_transaction_count}</p>{rows((data.history?.confirmed_transactions||[]).map((x:any)=>x.txid))}</section>}
 {tx&&<section className="omega-insight-card"><h2>{L("تراکنش","Transaction")}</h2><p dir="ltr">{tx.transaction_hash}</p><div className="dashboard-stats-row">{card(L("کارمزد","Fee"),tx.fee_btc+" BTC")}{card(L("مجموع خروجی شامل تغییر","Output total including change"),tx.sum_output_btc+" BTC")}{card(L("ورودی‌ها","Inputs"),tx.input_count)}{card(L("خروجی‌ها","Outputs"),tx.output_count)}</div><InteractiveBitcoinGraph txid={tx.transaction_hash}/><BitcoinAlerts mode="transaction" value={tx.transaction_hash}/><h3>{L("ورودی‌ها","Inputs")}</h3>{tx.inputs.map((x:any,i:number)=><p key={i}>{link(x.address)} · {amount(x.value_satoshi)}</p>)}<h3>{L("خروجی‌ها","Outputs")}</h3>{tx.outputs.map((x:any,i:number)=><p key={i}>{link(x.address)} · {amount(x.value_satoshi)}</p>)}</section>}
 {data&&(data.matched_addresses||data.labels)&&<section className="omega-insight-card"><h2>{L("تطبیق فهرست رسمی Ω.Ψ","Ω.Ψ official list matches")}</h2><p>{L("OFAC SDN، تطبیق دقیق؛ عدم تطبیق به معنی نبود ریسک نیست.","OFAC SDN, exact address matching; no match does not establish low risk.")}</p>{(data.matched_addresses||data.labels?.matched_addresses||[]).map((x:any)=><p key={x.address}>{x.address} #OFAC_SDN</p>)}<p>{L("تاریخ انتشار","Publication date")}: {data.source?.source_published_at||data.labels?.source?.source_published_at}</p></section>}
 {data&&<details className="omega-insight-card"><summary>{L("پاسخ خام","Raw data")}</summary><pre dir="ltr" style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{JSON.stringify(data,null,2)}</pre></details>}
 </DashboardShell>
}

