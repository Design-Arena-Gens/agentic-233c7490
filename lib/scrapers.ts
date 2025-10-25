import * as cheerio from 'cheerio';
import { scoreCoupon, type ScoredCoupon } from './scoring';

export async function fetchAllCoupons(signal?: AbortSignal): Promise<ScoredCoupon[]> {
  const sources: Array<() => Promise<ScoredCoupon[]>> = [
    () => scrapeCouponBirds('https://www.couponbirds.com/codes/jdsports.ca'),
    () => scrapeGroupon('https://www.groupon.ca/coupons/stores/jd-sports.ca'),
    () => scrapeSavings('https://www.savings.com/ca/coupons/jd-sports-ca'),
    () => scrapeRetailMeNot('https://www.retailmenot.com/view/jdsports.ca')
  ];

  const timeout = 9000;
  const tasks = sources.map((fn) => withTimeout(fn(), timeout).catch(() => []));
  const results = await Promise.all(tasks);
  const flattened = results.flat();
  const unique = dedupeByCode(flattened);
  return unique.sort((a, b) => b.score - a.score);
}

function dedupeByCode(coupons: ScoredCoupon[]): ScoredCoupon[] {
  const seen = new Set<string>();
  const out: ScoredCoupon[] = [];
  for (const c of coupons) {
    const key = c.code.trim().toUpperCase();
    if (!key || key.length < 3) continue;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(c);
  }
  return out;
}

async function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return await Promise.race([
    p,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))
  ]);
}

async function fetchHtml(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: {
      'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
      'accept-language': 'en-US,en;q=0.9'
    },
    cache: 'no-store'
  });
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  return await res.text();
}

async function scrapeCouponBirds(url: string): Promise<ScoredCoupon[]> {
  try {
    const html = await fetchHtml(url);
    const $ = cheerio.load(html);
    const items: ScoredCoupon[] = [];
    $('.coupon-list .coupon-item').each((_, el) => {
      const code = $(el).find('.code').text().trim() || $(el).find('.copy-code').text().trim();
      const desc = $(el).find('.title, .coupon-title').text().trim();
      const verified = /verified/i.test($(el).text());
      if (code) items.push(scoreCoupon({ code, description: desc || 'CouponBirds listing', source: 'CouponBirds', verified }));
    });
    return items;
  } catch {
    return [];
  }
}

async function scrapeGroupon(url: string): Promise<ScoredCoupon[]> {
  try {
    const html = await fetchHtml(url);
    const $ = cheerio.load(html);
    const items: ScoredCoupon[] = [];
    $('[data-test-id="offer-card"]').each((_, el) => {
      const desc = $(el).find('[data-test-id="offer-title"]').text().trim();
      const code = $(el).find('[data-test-id="promo-code"]').text().trim();
      const verified = /verified/i.test($(el).text());
      if (code) items.push(scoreCoupon({ code, description: desc || 'Groupon listing', source: 'Groupon', verified }));
    });
    return items;
  } catch {
    return [];
  }
}

async function scrapeSavings(url: string): Promise<ScoredCoupon[]> {
  try {
    const html = await fetchHtml(url);
    const $ = cheerio.load(html);
    const items: ScoredCoupon[] = [];
    $('.offer-card').each((_, el) => {
      const desc = $(el).find('.offer-title').text().trim();
      const code = $(el).find('.promo-code, code').text().trim();
      const verified = /verified/i.test($(el).text());
      if (code) items.push(scoreCoupon({ code, description: desc || 'Savings.com listing', source: 'Savings.com', verified }));
    });
    return items;
  } catch {
    return [];
  }
}

async function scrapeRetailMeNot(url: string): Promise<ScoredCoupon[]> {
  try {
    const html = await fetchHtml(url);
    const $ = cheerio.load(html);
    const items: ScoredCoupon[] = [];
    $('[data-tracking-id], .offer').each((_, el) => {
      const desc = $(el).find('h3, .offer-title').text().trim();
      const code = $(el).find('code, .code').text().trim();
      const verified = /verified/i.test($(el).text());
      if (code) items.push(scoreCoupon({ code, description: desc || 'RetailMeNot listing', source: 'RetailMeNot', verified }));
    });
    return items;
  } catch {
    return [];
  }
}
