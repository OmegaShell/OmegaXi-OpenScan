import type { ReactNode } from 'react';

/** The same visual layout is used for EVM and native network dashboards. */
export default function DashboardShell({title, description, search, status, stats, blocks, transactions, children, activity, native=false}:{title:ReactNode;description?:ReactNode;search:ReactNode;status:ReactNode;stats:ReactNode;blocks:ReactNode;transactions:ReactNode;children?:ReactNode;activity?:ReactNode;native?:boolean}){
 return <div className="container-wide"><div className={`block-display-card omega-network-dashboard${native?' omega-native':''}`}><h1 className="home-title network-title"><span className="network-title-name">{title}</span></h1>{description&&<p className="network-description">{description}</p>}{search}{status}{stats}{activity}<div className="dashboard-tables-row">{blocks}{transactions}</div>{children}</div></div>;
}
