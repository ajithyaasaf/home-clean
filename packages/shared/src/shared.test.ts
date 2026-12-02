import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calculateBookingQuote, formatINR } from './pricing.ts';
import { assertBookingTransition, canTransitionBooking } from './state-machine.ts';

describe('calculateBookingQuote', () => {
  const services = [
    { id: 'svc_sweep', name: 'Sweeping & Mopping', basePricePaise: 14900, estDurationMin: 45 },
    { id: 'svc_dishes', name: 'Utensil Cleaning', basePricePaise: 9900, estDurationMin: 30 },
  ];

  it('computes instant booking with ₹19 fee and 18% GST', () => {
    const quote = calculateBookingQuote({
      mode: 'instant',
      items: [
        { service: services[0]!, quantity: 1 },
        { service: services[1]!, quantity: 1 },
      ],
    });

    assert.equal(quote.subtotalPaise, 24800);
    assert.equal(quote.instantFeePaise, 1900);
    assert.equal(quote.discountPaise, 0);
    assert.equal(quote.gstPaise, Math.round(26700 * 0.18));
    assert.equal(quote.totalPaise, 26700 + quote.gstPaise);
    assert.equal(quote.estimatedDurationMin, 75);
    assert.equal(quote.partnerPayoutPaise, Math.round(24800 * 0.8));
  });

  it('applies 15% discount on recurring bookings plus promo code', () => {
    const quote = calculateBookingQuote({
      mode: 'recurring',
      items: [{ service: services[0]!, quantity: 2 }],
      promoCode: 'clean50',
    });

    assert.equal(quote.subtotalPaise, 29800);
    assert.equal(quote.instantFeePaise, 0);
    assert.equal(quote.discountPaise, Math.round(29800 * 0.15) + 5000);
    assert.equal(formatINR(14900), '₹149');
  });
});

describe('booking state machine', () => {
  it('allows valid partner progression from ASSIGNED -> COMPLETED', () => {
    assert.equal(canTransitionBooking('ASSIGNED', 'EN_ROUTE'), true);
    assert.doesNotThrow(() => assertBookingTransition('ARRIVED', 'IN_PROGRESS', 'partner'));
    assert.doesNotThrow(() => assertBookingTransition('IN_PROGRESS', 'COMPLETED', 'partner'));
  });

  it('blocks customer from forcing EN_ROUTE or IN_PROGRESS', () => {
    assert.throws(() => assertBookingTransition('ASSIGNED', 'EN_ROUTE', 'customer'));
    assert.equal(canTransitionBooking('COMPLETED', 'CANCELLED'), false);
  });
});
