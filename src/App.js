import React, { useEffect, useState, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchCoins,
  fetchCoinDetail,
  setSearch,
  setSort,
  clearSelectedCoin,
} from "./store/cryptoSlice";
import "./App.css";

// ─── Helpers ────────────────────────────────────────────────────────────────

function fmt(n, decimals = 2) {
  if (n === null || n === undefined) return "—";
  if (Math.abs(n) >= 1e12) return `$${(n / 1e12).toFixed(2)}T`;
  if (Math.abs(n) >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (Math.abs(n) >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  return `$${n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
}

function fmtPct(n) {
  if (n === null || n === undefined) return "—";
  const sign = n >= 0 ? "+" : "";
  return `${sign}${n.toFixed(2)}%`;
}

function PctBadge({ value }) {
  if (value === null || value === undefined) return <span className="pct-badge neutral">—</span>;
  const cls = value >= 0 ? "up" : "down";
  return <span className={`pct-badge ${cls}`}>{fmtPct(value)}</span>;
}

// ─── Sparkline ───────────────────────────────────────────────────────────────

function Sparkline({ data, positive }) {
  if (!data || data.length < 2) return null;
  const w = 80, h = 32;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - ((v - min) / range) * h;
    return `${x},${y}`;
  });
  const color = positive ? "#00D4FF" : "#FF4D6D";
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="sparkline">
      <polyline
        points={pts.join(" ")}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// ─── Ticker Tape ─────────────────────────────────────────────────────────────

function TickerTape({ coins }) {
  if (!coins.length) return <div className="ticker-tape" />;
  const items = [...coins, ...coins];
  return (
    <div className="ticker-tape">
      <div className="ticker-inner">
        {items.map((c, i) => (
          <span key={i} className="ticker-item">
            <img src={c.image} alt={c.symbol} className="ticker-icon" />
            <span className="ticker-symbol">{c.symbol.toUpperCase()}</span>
            <span className="ticker-price">{fmt(c.current_price)}</span>
            <span className={`ticker-change ${c.price_change_percentage_24h >= 0 ? "up" : "down"}`}>
              {fmtPct(c.price_change_percentage_24h)}
            </span>
            <span className="ticker-sep">·</span>
          </span>
        ))}
      </div>
    </div>
  );
}

// ─── Coin Detail Modal ────────────────────────────────────────────────────────

function CoinModal({ coin, loading, onClose }) {
  useEffect(() => {
    const handler = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>
        {loading || !coin ? (
          <div className="modal-loading">
            <div className="spinner" />
            <p>Loading...</p>
          </div>
        ) : (
          <>
            <div className="modal-header">
              <img src={coin.image?.large} alt={coin.name} className="modal-icon" />
              <div>
                <h2 className="modal-name">{coin.name}</h2>
                <span className="modal-symbol">{coin.symbol?.toUpperCase()}</span>
                <span className="modal-rank">#{coin.market_cap_rank}</span>
              </div>
              <div className="modal-price-block">
                <div className="modal-price">{fmt(coin.market_data?.current_price?.usd)}</div>
                <PctBadge value={coin.market_data?.price_change_percentage_24h} />
              </div>
            </div>

            <div className="modal-stats">
              {[
                ["Market Cap", fmt(coin.market_data?.market_cap?.usd)],
                ["24h Volume", fmt(coin.market_data?.total_volume?.usd)],
                ["Circulating Supply", `${(coin.market_data?.circulating_supply || 0).toLocaleString()} ${coin.symbol?.toUpperCase()}`],
                ["All-Time High", fmt(coin.market_data?.ath?.usd)],
                ["All-Time Low", fmt(coin.market_data?.atl?.usd)],
                ["24h High", fmt(coin.market_data?.high_24h?.usd)],
                ["24h Low", fmt(coin.market_data?.low_24h?.usd)],
                ["1h Change", null],
                ["7d Change", null],
                ["30d Change", null],
              ].map(([label, val], i) => {
                if (label === "1h Change") return (
                  <div key={i} className="stat-box">
                    <span className="stat-label">{label}</span>
                    <PctBadge value={coin.market_data?.price_change_percentage_1h_in_currency?.usd} />
                  </div>
                );
                if (label === "7d Change") return (
                  <div key={i} className="stat-box">
                    <span className="stat-label">{label}</span>
                    <PctBadge value={coin.market_data?.price_change_percentage_7d} />
                  </div>
                );
                if (label === "30d Change") return (
                  <div key={i} className="stat-box">
                    <span className="stat-label">{label}</span>
                    <PctBadge value={coin.market_data?.price_change_percentage_30d} />
                  </div>
                );
                return (
                  <div key={i} className="stat-box">
                    <span className="stat-label">{label}</span>
                    <span className="stat-val">{val}</span>
                  </div>
                );
              })}
            </div>

            {coin.description?.en && (
              <div className="modal-desc">
                <h3>About</h3>
                <p dangerouslySetInnerHTML={{ __html: coin.description.en.split(". ").slice(0, 3).join(". ") + "." }} />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ─── Sort Arrow ───────────────────────────────────────────────────────────────

function SortArrow({ field, sortBy, sortDir }) {
  if (sortBy !== field) return <span className="sort-arrow neutral">↕</span>;
  return <span className="sort-arrow active">{sortDir === "asc" ? "↑" : "↓"}</span>;
}

// ─── Main App ─────────────────────────────────────────────────────────────────

export default function App() {
  const dispatch = useDispatch();
  const { filteredCoins, loading, error, searchQuery, sortBy, sortDir, selectedCoin, detailLoading, lastUpdated } =
    useSelector((s) => s.crypto);
  const [showModal, setShowModal] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    dispatch(fetchCoins());
    intervalRef.current = setInterval(() => dispatch(fetchCoins()), 60000);
    return () => clearInterval(intervalRef.current);
  }, [dispatch]);

  const handleCoinClick = (id) => {
    dispatch(fetchCoinDetail(id));
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    dispatch(clearSelectedCoin());
  };

  const handleSort = (field) => dispatch(setSort({ field }));

  const top10 = filteredCoins.slice(0, 10);

  const cols = [
    { label: "#", field: "market_cap_rank", w: "48px" },
    { label: "Coin", field: "name", w: "180px" },
    { label: "Price", field: "current_price", w: "120px" },
    { label: "1h %", field: "price_change_percentage_1h_in_currency", w: "90px" },
    { label: "24h %", field: "price_change_percentage_24h", w: "90px" },
    { label: "7d %", field: "price_change_percentage_7d_in_currency", w: "90px" },
    { label: "Market Cap", field: "market_cap", w: "140px" },
    { label: "Volume (24h)", field: "total_volume", w: "140px" },
    { label: "7d Chart", field: null, w: "100px" },
  ];

  return (
    <div className="app">
      <TickerTape coins={top10} />

      <header className="header">
        <div className="header-inner">
          <div className="logo">
            <span className="logo-icon">◈</span>
            <span className="logo-text">CryptoTrack</span>
          </div>
          <div className="header-right">
            {lastUpdated && (
              <span className="last-updated">
                Updated {new Date(lastUpdated).toLocaleTimeString()}
              </span>
            )}
            <button className="refresh-btn" onClick={() => dispatch(fetchCoins())} disabled={loading}>
              {loading ? <span className="spinner-sm" /> : "↻"} Refresh
            </button>
          </div>
        </div>
      </header>

      <main className="main">
        {/* Hero Stats */}
        <section className="hero-stats">
          {[
            { label: "Tracking", value: filteredCoins.length + " coins" },
            {
              label: "Total Mkt Cap",
              value: fmt(filteredCoins.reduce((s, c) => s + (c.market_cap || 0), 0)),
            },
            {
              label: "Top Gainer (24h)",
              value: filteredCoins.length
                ? (() => {
                    const top = [...filteredCoins].sort(
                      (a, b) => (b.price_change_percentage_24h || 0) - (a.price_change_percentage_24h || 0)
                    )[0];
                    return top ? `${top.symbol.toUpperCase()} ${fmtPct(top.price_change_percentage_24h)}` : "—";
                  })()
                : "—",
              up: true,
            },
            {
              label: "Top Loser (24h)",
              value: filteredCoins.length
                ? (() => {
                    const bot = [...filteredCoins].sort(
                      (a, b) => (a.price_change_percentage_24h || 0) - (b.price_change_percentage_24h || 0)
                    )[0];
                    return bot ? `${bot.symbol.toUpperCase()} ${fmtPct(bot.price_change_percentage_24h)}` : "—";
                  })()
                : "—",
              down: true,
            },
          ].map((s, i) => (
            <div key={i} className="hero-stat-card">
              <span className="hero-stat-label">{s.label}</span>
              <span className={`hero-stat-value ${s.up ? "up" : s.down ? "down" : ""}`}>{s.value}</span>
            </div>
          ))}
        </section>

        {/* Search */}
        <div className="search-row">
          <div className="search-wrap">
            <span className="search-icon">⌕</span>
            <input
              className="search-input"
              placeholder="Search coins by name or symbol..."
              value={searchQuery}
              onChange={(e) => dispatch(setSearch(e.target.value))}
            />
            {searchQuery && (
              <button className="search-clear" onClick={() => dispatch(setSearch(""))}>✕</button>
            )}
          </div>
          <span className="result-count">{filteredCoins.length} results</span>
        </div>

        {/* Table */}
        {error ? (
          <div className="error-state">
            <p>⚠ {error}</p>
            <button onClick={() => dispatch(fetchCoins())}>Try Again</button>
          </div>
        ) : loading && !filteredCoins.length ? (
          <div className="loading-state">
            <div className="spinner-lg" />
            <p>Fetching live market data...</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="coin-table">
              <thead>
                <tr>
                  {cols.map((col) => (
                    <th
                      key={col.label}
                      style={{ width: col.w, minWidth: col.w }}
                      className={col.field ? "sortable" : ""}
                      onClick={() => col.field && handleSort(col.field)}
                    >
                      {col.label}
                      {col.field && <SortArrow field={col.field} sortBy={sortBy} sortDir={sortDir} />}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredCoins.map((coin) => (
                  <tr key={coin.id} className="coin-row" onClick={() => handleCoinClick(coin.id)}>
                    <td className="rank">{coin.market_cap_rank}</td>
                    <td className="coin-name-cell">
                      <img src={coin.image} alt={coin.name} className="coin-icon" />
                      <div>
                        <div className="coin-name">{coin.name}</div>
                        <div className="coin-symbol">{coin.symbol.toUpperCase()}</div>
                      </div>
                    </td>
                    <td className="price mono">{fmt(coin.current_price)}</td>
                    <td><PctBadge value={coin.price_change_percentage_1h_in_currency} /></td>
                    <td><PctBadge value={coin.price_change_percentage_24h} /></td>
                    <td><PctBadge value={coin.price_change_percentage_7d_in_currency} /></td>
                    <td className="mono">{fmt(coin.market_cap)}</td>
                    <td className="mono">{fmt(coin.total_volume)}</td>
                    <td>
                      <Sparkline
                        data={coin.sparkline_in_7d?.price}
                        positive={(coin.price_change_percentage_7d_in_currency || 0) >= 0}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredCoins.length === 0 && !loading && (
              <div className="empty-state">No coins match "{searchQuery}"</div>
            )}
          </div>
        )}
      </main>

      {showModal && (
        <CoinModal coin={selectedCoin} loading={detailLoading} onClose={handleCloseModal} />
      )}
    </div>
  );
}