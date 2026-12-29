import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useNetworks } from "../../context/AppContext";
import { getBaseDomainUrl, getSubdomain, getSubdomainRedirect } from "../../utils/subdomainUtils";
import { getNetworkUrlPath, isBitcoinNetwork, resolveNetwork } from "../../utils/networkResolver";
import { L } from "../../i18n";
import NetworkIcon from "../common/NetworkIcon";

// OpenScan cube SVG component
const OpenScanCube = () => <img width="32" height="32" src={`${import.meta.env.BASE_URL}omega-xi.svg`} alt="OmegaXi" />;

// Arrow icon for dropdown toggle
const ChevronDown = ({ size = 12 }: { size?: number }) => (
  // biome-ignore lint/a11y/noSvgWithoutTitle: decorative icon
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M6 9l6 6 6-6"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export default function NavbarLogo() {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  // Get current subdomain info
  const subdomain = getSubdomain();
  const subdomainRedirect = getSubdomainRedirect();

  // Extract network ID from subdomain redirect path (e.g., "/1" -> 1)
  const networkIdFromSubdomain =
    subdomainRedirect && /^\/\d+$/.test(subdomainRedirect)
      ? Number(subdomainRedirect.slice(1))
      : null;

  // Extract network ID from URL path (e.g., "/1/blocks" -> 1)
  const pathSegments = location.pathname.split("/").filter(Boolean);
  const networkIdFromPath = pathSegments[0] || null;

  // Get network config from enabled networks
  const { networks } = useNetworks();

  const { t } = useTranslation();
  // Resolve the current network from path or subdomain
  const currentNetwork = useMemo(() => {
    // First try subdomain
    if (networkIdFromSubdomain) {
      return resolveNetwork(String(networkIdFromSubdomain), networks);
    }
    // Then try path
    if (networkIdFromPath) {
      return resolveNetwork(networkIdFromPath, networks);
    }
    return null;
  }, [networkIdFromSubdomain, networkIdFromPath, networks]);

  // Determine if we're currently on the subdomain for this network
  const isOnSubdomain = Boolean(subdomain && networkIdFromSubdomain);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleGoToHome = useCallback(() => {
    if (isOnSubdomain) {
      // If on subdomain, go to base domain
      const baseDomainUrl = getBaseDomainUrl();
      if (baseDomainUrl) {
        window.location.href = baseDomainUrl;
      }
    } else {
      // If on path, just go to root (respects base path for GitHub Pages)
      window.location.href = import.meta.env.BASE_URL;
    }
    setIsDropdownOpen(false);
  }, [isOnSubdomain]);

  const handleGoToNetwork = useCallback(() => {
    if (!currentNetwork) return;
    const networkId = getNetworkUrlPath(currentNetwork);
    navigate(`/${networkId}`);
    setIsDropdownOpen(false);
  }, [currentNetwork, navigate]);

  const selectedNetwork=pathSegments[0]==="native"? "native/"+(pathSegments[1]??""):pathSegments[0]??"";
  const brand=<div className="omega-brand-group"><Link to="/" className="omega-brand-link" title="OmegaXi"><OpenScanCube/><span>OmegaXi</span></Link>
  <select className="omega-network-select" aria-label={L("انتخاب شبکه","Select blockchain")} value={["1","tron","919193","56","137","42161","10","43114","7686600","7686601","native/solana","native/ton","native/aptos","btc"].includes(selectedNetwork)?selectedNetwork:""} onChange={e=>navigate(e.target.value?"/"+e.target.value:"/")}><option value="">{L("شبکه‌ها","Networks")}</option>{Object.entries({"1":"Ethereum","tron":"Tron","919193":"RAAKH","56":"BNB","137":"Polygon","42161":"Arbitrum","10":"Optimism","43114":"Avalanche","7686600":"Tokenomist","7686601":"Tokenomist Testnet","native/solana":"Solana","native/ton":"TON","native/aptos":"Aptos","btc":"Bitcoin"}).map(([value,label])=><option key={value} value={value}>{L(({Ethereum:"اتریوم",Tron:"ترون",RAAKH:"راخ",BNB:"BNB",Polygon:"پالیگان",Arbitrum:"آربیتروم",Optimism:"اپتیمیسم",Avalanche:"آوالانچ",Tokenomist:"توکنومیست",Solana:"سولانا",TON:"تون",Aptos:"آپتوس",Bitcoin:"بیت‌کوین"} as Record<string,string>)[label]||label,label)}</option>)}</select></div>;
  // Show product brand and network selector on every route.
  if (!currentNetwork) {
    return (
      brand
    );
  }

  // On a network page - show network icon with dropdown
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: container for hover dropdown
    <div className="omega-brand-group">{brand}<div
      className="navbar-logo-container"
      ref={dropdownRef}
      onMouseEnter={() => setIsDropdownOpen(true)}
      onMouseLeave={() => setIsDropdownOpen(false)}
    >
      <div className="navbar-logo-group">
        <button
          type="button"
          className="navbar-logo-arrow"
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          aria-label="Toggle menu"
          title="Toggle menu"
        >
          <ChevronDown size={14} />
        </button>

        <button
          type="button"
          className="navbar-logo-network"
          onClick={handleGoToNetwork}
          title={`Go to ${currentNetwork.name}`}
        >
          <NetworkIcon network={currentNetwork} size={28} />
        </button>
      </div>

      {isDropdownOpen && (
        <div className="navbar-logo-dropdown">
          {/* Current network home */}
          <button
            type="button"
            className="navbar-logo-dropdown-item active"
            onClick={handleGoToNetwork}
          >
            <NetworkIcon network={currentNetwork} size={24} />
            <span>{currentNetwork.name}</span>
          </button>

          {/* Divider */}
          <div className="navbar-logo-dropdown-divider" />

          {/* Blocks link */}
          <Link
            to={`/${getNetworkUrlPath(currentNetwork)}/blocks`}
            className="navbar-logo-dropdown-item"
            onClick={() => setIsDropdownOpen(false)}
          >
            <span>{t("nav.blocksMobile")}</span>
          </Link>

          {/* Transactions link */}
          <Link
            to={`/${getNetworkUrlPath(currentNetwork)}/txs`}
            className="navbar-logo-dropdown-item"
            onClick={() => setIsDropdownOpen(false)}
          >
            <span>{t("nav.txs")}</span>
          </Link>

          {/* Mempool link (Bitcoin networks only) */}
          {isBitcoinNetwork(currentNetwork) && (
            <Link
              to={`/${getNetworkUrlPath(currentNetwork)}/mempool`}
              className="navbar-logo-dropdown-item"
              onClick={() => setIsDropdownOpen(false)}
            >
              <span>{t("nav.mempool")}</span>
            </Link>
          )}

          {/* Divider */}
          <div className="navbar-logo-dropdown-divider" />

          {/* OpenScan home */}
          <button type="button" className="navbar-logo-dropdown-item" onClick={handleGoToHome}>
            <OpenScanCube />
            <span>OmegaXi</span>
          </button>
        </div>
      )}
    </div></div>
  );
}
