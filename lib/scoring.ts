export type Coupon = {
  code: string;
  description: string;
  source: string;
  verified?: boolean;
};

export type ScoredCoupon = Coupon & {
  score: number;
  type: 'percent' | 'amount' | 'unknown';
  value?: number;
};

const PERCENT_REGEX = /(\d{1,2})\s*%/i;
const AMOUNT_REGEX = /\$\s*(\d{1,3})/i;
const CODE_PERCENT_HINT = /(\d{1,2})\s*(?:OFF|PCT|PERCENT)/i;
const CODE_AMOUNT_HINT = /(\d{1,3})\s*(?:OFF|SAVE|BUCKS|CAD)/i;

export function scoreCoupon(coupon: Coupon): ScoredCoupon {
  const text = `${coupon.description} ${coupon.code}`;
  const percentMatch = text.match(PERCENT_REGEX) || coupon.code.match(CODE_PERCENT_HINT);
  const amountMatch = text.match(AMOUNT_REGEX) || coupon.code.match(CODE_AMOUNT_HINT);

  let type: 'percent' | 'amount' | 'unknown' = 'unknown';
  let value: number | undefined;
  let base = 0;

  if (percentMatch) {
    type = 'percent';
    value = clampNumber(parseInt(percentMatch[1], 10), 0, 95);
    base = (value ?? 0) * 2; // prioritize percent discounts
  } else if (amountMatch) {
    type = 'amount';
    value = clampNumber(parseInt(amountMatch[1], 10), 0, 500);
    base = (value ?? 0);
  }

  // small signal boosts
  if (/site\s*wide|store\s*wide|entire\s*site/i.test(text)) base += 5;
  if (/free\s*shipping/i.test(text)) base += 4;
  if (/new\s*customer|first\s*order/i.test(text)) base += 1;
  if (/student/i.test(text)) base -= 1; // less general

  if (coupon.verified) base += 6;

  // Penalize generic/expired language
  if (/expired|no\s*longer\s*valid/i.test(text)) base -= 50;
  if (/deal|sale\s*only/i.test(text)) base -= 8;

  const score = Math.max(0, base);
  return { ...coupon, score, type, value };
}

function clampNumber(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}
