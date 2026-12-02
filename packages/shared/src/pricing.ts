import type { BookingMode } from './schemas.ts';

export interface CatalogPricingItem {
  id: string;
  name: string;
  basePricePaise: number;
  estDurationMin: number;
}

export interface QuoteInput {
  mode: BookingMode;
  items: Array<{ service: CatalogPricingItem; quantity: number }>;
  surgeMultiplier?: number;
  promoCode?: string;
}

export interface QuoteBreakdown {
  subtotalPaise: number;
  instantFeePaise: number;
  discountPaise: number;
  gstPaise: number;
  totalPaise: number;
  estimatedDurationMin: number;
  partnerPayoutPaise: number;
}

const INSTANT_CONVENIENCE_FEE_PAISE = 1900; // ₹19 flat instant dispatch fee
const GST_RATE = 0.18;
const PARTNER_PAYOUT_SHARE = 0.8; // 80% goes to Pro on base subtotal

export function calculateBookingQuote(input: QuoteInput): QuoteBreakdown {
  if (input.items.length === 0) {
    throw new Error('Cannot calculate quote with zero items');
  }

  let rawSubtotal = 0;
  let estimatedDurationMin = 0;

  for (const line of input.items) {
    if (line.quantity <= 0) {
      throw new Error(`Invalid quantity for ${line.service.id}`);
    }
    rawSubtotal += line.service.basePricePaise * line.quantity;
    estimatedDurationMin += line.service.estDurationMin * line.quantity;
  }

  const surge = input.surgeMultiplier ?? 1;
  const subtotalPaise = Math.round(rawSubtotal * surge);
  const instantFeePaise = input.mode === 'instant' ? INSTANT_CONVENIENCE_FEE_PAISE : 0;

  let discountPaise = 0;
  if (input.mode === 'recurring') {
    // 15% recurring plan incentive
    discountPaise += Math.round(subtotalPaise * 0.15);
  }
  const normalizedPromo = input.promoCode?.trim().toUpperCase();
  if (normalizedPromo === 'CLEAN50') {
    discountPaise += Math.min(5000, subtotalPaise); // ₹50 off
  } else if (normalizedPromo === 'FIRST20') {
    discountPaise += Math.round(subtotalPaise * 0.2);
  }

  const taxablePaise = Math.max(0, subtotalPaise + instantFeePaise - discountPaise);
  const gstPaise = Math.round(taxablePaise * GST_RATE);
  const totalPaise = taxablePaise + gstPaise;
  const partnerPayoutPaise = Math.round(subtotalPaise * PARTNER_PAYOUT_SHARE);

  return {
    subtotalPaise,
    instantFeePaise,
    discountPaise,
    gstPaise,
    totalPaise,
    estimatedDurationMin,
    partnerPayoutPaise,
  };
}

export function formatINR(paise: number): string {
  const rupees = paise / 100;
  return `₹${Number.isInteger(rupees) ? rupees : rupees.toFixed(2)}`;
}
