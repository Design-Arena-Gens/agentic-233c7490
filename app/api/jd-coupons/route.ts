import { NextResponse } from 'next/server';
import { fetchAllCoupons } from '../../../lib/scrapers';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const coupons = await fetchAllCoupons(controller.signal);
    clearTimeout(timer);

    return NextResponse.json({
      ok: true,
      sourceCount: coupons.length,
      coupons
    }, { status: 200 });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message ?? 'Unknown error' }, { status: 500 });
  }
}
