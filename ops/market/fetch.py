"""Read-only public market snapshot for OmegaXi; no credentials, trades or blockchain writes."""
import json, math, os, urllib.request, datetime, pathlib
HERE=pathlib.Path(os.environ.get("OMEGA_MARKET_DIR",str(pathlib.Path(__file__).resolve().parent)))
URL="https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=30&page=1&sparkline=true&price_change_percentage=24h"
def finite(x):return isinstance(x,(int,float)) and not isinstance(x,bool) and math.isfinite(x)
with urllib.request.urlopen(urllib.request.Request(URL,headers={"User-Agent":"OmegaXi/1.0 (public market reference)","Accept":"application/json"}),timeout=12) as response:
    raw=json.loads(response.read(800_000))
if not isinstance(raw,list) or len(raw)<10 or len(raw)>30:raise ValueError("unexpected market sample")
items=[]
for row in raw:
    if not all(isinstance(row.get(k),str) and row[k] for k in ["id","symbol","name","last_updated"]):continue
    if not finite(row.get("current_price")) or row["current_price"]<0:continue
    updated=datetime.datetime.fromisoformat(row["last_updated"].replace("Z","+00:00"))
    if (datetime.datetime.now(datetime.timezone.utc)-updated).total_seconds()>3600:continue
    spark=row.get("sparkline_in_7d",{}).get("price",[])
    if not isinstance(spark,list) or len(spark)>200 or any(not finite(x) or x<0 for x in spark):spark=[]
    items.append({"id":row["id"],"symbol":row["symbol"].upper(),"name":row["name"],"rank":row.get("market_cap_rank"),"price_usd":row["current_price"],"change_24h_pct":row.get("price_change_percentage_24h") if finite(row.get("price_change_percentage_24h")) else None,"volume_24h_usd":row.get("total_volume") if finite(row.get("total_volume")) else None,"market_cap_usd":row.get("market_cap") if finite(row.get("market_cap")) else None,"last_updated":row["last_updated"],"sparkline_7d":spark})
if len(items)<10:raise ValueError("too few valid fresh quotes")
snapshot={"source":"CoinGecko", "source_url":"https://www.coingecko.com/", "scope":"30 assets ranked by market capitalization, global spot market reference; not network-specific transfers or a trade quote","fetched_at":datetime.datetime.now(datetime.timezone.utc).isoformat(),"currency":"USD","items":items}
tmp=HERE/"market.json.tmp"
tmp.write_text(json.dumps(snapshot,ensure_ascii=False,separators=(",",":")))
os.replace(tmp,HERE/"market.json")
print("market snapshot",len(items),"assets",snapshot["fetched_at"])
