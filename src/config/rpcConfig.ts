// src/config/rpcConfig.ts
import type { RpcUrlsContextType } from "../types";
import { OMEGA_PI_RPC } from "./omegaPi";

/**
 * Get RPC URLs for a given network identifier (returns array for fallback support)
 *
 * @param networkId - The network ID (CAIP-2 format, e.g., "eip155:1")
 * @param rpcUrlsMap - RPC URLs map from context/storage
 */
export function getRPCUrls(networkId: string, rpcUrlsMap: RpcUrlsContextType): string[] {
  const urls = OMEGA_PI_RPC[networkId];
  return urls ?? [];
}
