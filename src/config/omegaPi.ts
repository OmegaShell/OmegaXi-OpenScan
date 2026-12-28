import type { RpcUrlsContextType } from "../types";
/** Only previously verified OmegaPi endpoints. No external provider fallback. */
export const OMEGA_PI_NETWORKS = [1, 56, 137, 42161, 10, 43114, 7686600, 7686601, 919193] as const;
export const OMEGA_PI_RPC: RpcUrlsContextType = Object.fromEntries(OMEGA_PI_NETWORKS.map((id) => [
  `eip155:${id}`, [id === 919193 ? "https://rpcnode.ir/pi/api/raakh" : `https://api.rpcnode.ir/main/evm/${id}`],
]));
