import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import { useNetwork } from "../../../../context/AppContext";
import { useNetworkDashboard } from "../../../../hooks/useNetworkDashboard";
import { resolveNetwork, getChainIdFromNetwork } from "../../../../utils/networkResolver";
import { getAllNetworks } from "../../../../config/networks";
import SearchBox from "../../../common/SearchBox";
import DashboardStats from "./DashboardStats";
import LatestBlocksTable from "./LatestBlocksTable";
import LatestTransactionsTable from "./LatestTransactionsTable";
import ProfileDisplay from "./NetworkProfileDisplay";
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
  const stale = age !== null && age > 120;

  return <DashboardShell title={networkName} description={networkConfig?.description} search={<SearchBox/>} status={<>{dashboard.error&&<p className="error-text-center">{t("errorLoadingData",{error:dashboard.error})}</p>}<p role="status" className="omega-network-status" data-stale={stale}>Source: OmegaPi RPC · {age===null?"Head timestamp unavailable":`Head age: ${age.toLocaleString()} s${stale?" · STALE — historical data, not live":""}`}</p></>} stats={<DashboardStats price={dashboard.price} gasPrice={dashboard.gasPrice} gasPrices={dashboard.gasPrices} blockNumber={dashboard.blockNumber} currency={currency} loading={dashboard.loading&&dashboard.latestBlocks.length===0} networkId={chainId}/>} blocks={<LatestBlocksTable blocks={dashboard.latestBlocks} networkId={chainId} loading={dashboard.loading&&dashboard.latestBlocks.length===0} currency={currency}/>} transactions={<LatestTransactionsTable transactions={dashboard.latestTransactions} networkId={chainId} currency={currency} loading={dashboard.loading&&dashboard.latestTransactions.length===0}/>}><ProfileDisplay network={networkConfig}/></DashboardShell>;
}
