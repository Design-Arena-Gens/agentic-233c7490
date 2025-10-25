"use client";

import { useEffect, useMemo, useState } from 'react';

type Coupon = {
  code: string;
  description: string;
  source: string;
  score: number;
  type: 'percent' | 'amount' | 'unknown';
  value?: number;
  verified?: boolean;
};

export default function HomePage() {
  const [loading, setLoading] = useState(false);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [error, setError] = useState<string | null>(null);

  const best = useMemo(() => {
    if (coupons.length === 0) return null;
    return [...coupons].sort((a, b) => b.score - a.score)[0];
  }, [coupons]);

  async function fetchCoupons() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/jd-coupons', { next: { revalidate: 0 } });
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      const data = await res.json();
      setCoupons(data.coupons ?? []);
    } catch (e: any) {
      setError(e?.message ?? 'Unknown error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchCoupons();
  }, []);

  return (
    <div className="container">
      <div className="card">
        <h1 className="h1">JD Sports Canada Coupon Finder</h1>
        <p className="muted">Automatically aggregates public coupon codes and picks the best candidate.</p>
        <div style={{ height: 12 }} />
        <div className="row">
          <button className="button" onClick={fetchCoupons} disabled={loading}>
            {loading ? 'Searching…' : 'Find Best Coupon'}
          </button>
          {best && (
            <span className="badge">Top pick</span>
          )}
        </div>
        <div style={{ height: 16 }} />
        {error && <div className="badge" style={{ borderColor: '#fecaca', background: '#fef2f2', color: '#b91c1c' }}>Error: {error}</div>}
        {best && (
          <div style={{ marginTop: 12 }}>
            <div className="muted">Best code</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6 }}>
              <div className="code">{best.code}</div>
              <div className="badge">{best.type === 'percent' ? `${best.value}% off` : best.type === 'amount' ? `$${best.value} off` : 'General'}</div>
              {best.verified && <div className="badge">Verified</div>}
              <div className="small">from {best.source}</div>
            </div>
            <div className="small" style={{ marginTop: 6 }}>{best.description}</div>
          </div>
        )}
        <div style={{ height: 20 }} />
        <div className="muted" style={{ fontWeight: 600, marginBottom: 6 }}>All found codes</div>
        <ul className="list">
          {coupons.map((c) => (
            <li key={`${c.source}-${c.code}`}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="code">{c.code}</span>
                  <span className="badge">{c.source}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="badge">{c.type === 'percent' ? `${c.value}%` : c.type === 'amount' ? `$${c.value}` : 'Unknown'}</span>
                  {c.verified && <span className="badge">Verified</span>}
                </div>
              </div>
              <div className="small" style={{ marginTop: 4 }}>{c.description}</div>
            </li>
          ))}
          {coupons.length === 0 && !loading && (
            <li className="small">No codes found right now. Try again later.</li>
          )}
        </ul>
        <div className="footer">Not affiliated with JD Sports. Scrapes public sources; accuracy not guaranteed.</div>
      </div>
    </div>
  );
}
