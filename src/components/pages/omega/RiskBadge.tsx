import {useEffect,useRef} from "react";
import {L} from "../../../i18n";
export type RiskEvidence={tag:string;date:string;source?:string;description?:string;private?:boolean;kind?:"label"|"warning"};
export default function RiskBadge({address,evidence}:{address:string;evidence:RiskEvidence[]}){
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>()=>{if(dialog.current?.open)dialog.current.close()},[]);
 if(!evidence.length)return null;
 const warning=evidence.some(x=>x.kind==="warning");
 return <span className={"omega-risk-badge"+(warning?" omega-risk-warning":" omega-risk-neutral")}>
 <button className="omega-risk-trigger" type="button" aria-label={L("جزئیات برچسب برای ","Attribution details for ")+address} onClick={()=>dialog.current?.showModal()}>
 {warning?<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 2.5 23 21H1z" fill="currentColor"/><path d="M12 8v6m0 3v1" stroke="white" strokeWidth="2" strokeLinecap="round"/></svg>:<span aria-hidden="true">◆</span>}<span>{evidence.map(x=>x.tag).join(" · ")}</span></button>
 <dialog ref={dialog} className="omega-risk-dialog" onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close()}}>
 <h2>{warning?L("هشدار تطبیق آدرس","Address match warning"):L("انتساب آدرس","Address attribution")}</h2><p dir="ltr" className="omega-risk-address">{address}</p>
 {evidence.map(x=><div className="omega-risk-evidence" key={x.tag}><strong>{x.tag}</strong><p>{x.description||L("این آدرس با فهرست انتخاب‌شده تطبیق دقیق دارد.","This address exactly matches a recorded list.")}</p><small>{L("منبع","Source")}: {x.source?<a href={x.source} target="_blank" rel="noreferrer">{x.tag}</a>:x.private?L("فهرست خصوصی کاربر","User's private list"):"Ω.Ψ"} · {L("تاریخ منبع","Source date")}: {x.date||"—"}</small></div>)}
 {warning&&<p className="omega-risk-caution">{L("تطبیق دقیق فهرست است؛ اثبات فیشینگ، مالکیت یا جرم نیست. نبود هشدار نیز تضمین ایمنی نیست.","Exact list match; not proof of phishing, ownership, or crime. No warning does not guarantee safety.")}</p>}
 <button type="button" className="omega-risk-close" onClick={()=>dialog.current?.close()}>{L("بستن","Close")}</button></dialog></span>
}
