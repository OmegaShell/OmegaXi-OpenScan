import { L,networkDisplayName } from "../../../../i18n";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import { useNetwork } from "../../../../context/AppContext";
import { useNetworkDashboard } from "../../../../hooks/useNetworkDashboard";
import { resolveNetwork, getChainIdFromNetwork } from "../../../../utils/networkResolver";
import { getAllNetworks } from "../../../../config/networks";
import SearchBox from "../../../common/SearchBox";
import { NetworkFeeStats,useFeeSample,useMarketPrice } from "../../omega/NetworkFeeStats";
import LatestBlocksTable from "./LatestBlocksTable";
import LatestTransactionsTable from "./LatestTransactionsTable";
import ProfileDisplay from "./NetworkProfileDisplay";
import { ActivityChart } from "../../omega/OmegaInsights";
import DashboardShell from "./DashboardShell";

export default function Network() {
  const { t } = useTranslation("network");
  const { networkId } = useParams<{ networkId?: string }>();
  const network = resolveNetwork(networkId || "1", getAllNetworks());
  const networkConfig = useNetwork(networkId || "1");
  const dashboard = useNetworkDashboard(
    network || {
      type: "evm",
      networkId: "eip155:1",
      name: "Ethereum",
      shortName: "Ethereum",
      currency: "ETH",
    },
  );
  const chainId = getChainIdFromNetwork(network) || 1;

  const networkName=networkConfig?.name||"OmegaXi";
  const currency = networkConfig?.currency || "ETH";
  const head = dashboard.latestBlocks[0];
  const headSeconds = head ? Number(head.timestamp) : Number.NaN;
  const age = Number.isFinite(headSeconds) ? Math.max(0, Math.round(Date.now()/1000-headSeconds)) : null;
  const pilot=chainId===919193;
  const stale = !pilot && age !== null && age > 120;
  const {sample,loading:sampleLoading}=useFeeSample(chainId,head?.number||null);
  const feed=useMarketPrice(String(chainId));

  return <DashboardShell title={networkDisplayName(networkName)} description={L("دسترسی به شبکه از OmegaPi RPC","Network access via OmegaPi RPC")} search={<SearchBox/>} status={<>{dashboard.error&&<p className="error-text-center">{t("errorLoadingData",{error:dashboard.error})}</p>}<p role="status" className="omega-network-status" data-stale={stale}>{L("منبع: OmegaPi RPC","Source: OmegaPi RPC")} {pilot?L("· شبکه آزمایشی","· Development network"):""} · {age===null?L("زمان آخرین بلاک در دسترس نیست","Head timestamp unavailable"):L("سن آخرین بلاک: ","Head age: ")+age.toLocaleString()+L(" ثانیه"," s")+(stale?L(" · داده قدیمی (غیرزنده)"," · STALE — historical data, not live"):"")}</p></>} activity={<ActivityChart blocks={dashboard.latestBlocks.map(b=>({number:Number(b.number),count:Array.isArray(b.transactions)?b.transactions.length:null,timestamp:Number(b.timestamp)}))}/>} stats={<NetworkFeeStats network={String(chainId)} currency={currency} head={head?.number||null} loading={dashboard.loading&&dashboard.latestBlocks.length===0} price={dashboard.price} priceSource={L("استخر آن‌چین · RPC","On-chain pool · RPC")} feed={feed} sample={sample} sampleLoading={sampleLoading}/>} blocks={<LatestBlocksTable blocks={dashboard.latestBlocks} networkId={chainId} loading={dashboard.loading&&dashboard.latestBlocks.length===0} currency={currency}/>} transactions={<LatestTransactionsTable transactions={dashboard.latestTransactions} networkId={chainId} currency={currency} loading={dashboard.loading&&dashboard.latestTransactions.length===0}/>}><ProfileDisplay network={networkConfig}/></DashboardShell>;
}
