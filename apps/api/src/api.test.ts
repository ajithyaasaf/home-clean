import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from './index.ts';
import { MemoryPlatformStore } from './store/memory-store.ts';

describe('Home-Clean API end-to-end flow', () => {
  it('supports mock OTP login, idempotent instant booking, and Start/End OTP completion', async () => {
    const store = new MemoryPlatformStore();
    const app = createApp(store);

    // 1. Send Mock OTP for Customer
    const otpRes = await app.request('/v1/auth/send-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '9840099999', role: 'customer' }),
    });
    assert.equal(otpRes.status, 200);
    const otpJson = (await otpRes.json()) as { devOtpPreview: string };
    assert.equal(otpJson.devOtpPreview, '123456');

    // 2. Verify Customer OTP
    const verifyRes = await app.request('/v1/auth/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '9840099999', otp: '123456', role: 'customer' }),
    });
    assert.equal(verifyRes.status, 200);
    const { token: customerToken } = (await verifyRes.json()) as { token: string };

    // 3. Create Instant Booking (and test idempotency)
    const bookingPayload = {
      idempotencyKey: 'idem_test_booking_001',
      mode: 'instant',
      zoneId: 'zone_chn_velachery',
      addressId: 'addr_demo_1',
      items: [{ serviceId: 'svc_sweep_mop', quantity: 1 }],
      paymentMethod: 'upi',
    };

    const createRes = await app.request('/v1/bookings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify(bookingPayload),
    });
    assert.equal(createRes.status, 201);
    const { booking } = (await createRes.json()) as {
      booking: { id: string; status: string; partnerId: string; startOtp: string; endOtp: string };
    };
    assert.equal(booking.status, 'ASSIGNED');
    assert.equal(booking.partnerId, 'usr_pro_1');

    // Repeat with same idempotencyKey -> returns deduplicated 200
    const dupRes = await app.request('/v1/bookings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify(bookingPayload),
    });
    assert.equal(dupRes.status, 200);
    const dupJson = (await dupRes.json()) as { deduplicated: boolean };
    assert.equal(dupJson.deduplicated, true);

    // 4. Partner logs in and completes Start OTP + End OTP flow
    const proLogin = await app.request('/v1/auth/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '9840011111', otp: '123456', role: 'partner' }),
    });
    const { token: partnerToken } = (await proLogin.json()) as { token: string };

    await app.request(`/v1/partners/bookings/${booking.id}/en-route`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${partnerToken}` },
    });
    await app.request(`/v1/partners/bookings/${booking.id}/arrive`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${partnerToken}` },
    });

    const startRes = await app.request(`/v1/partners/bookings/${booking.id}/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${partnerToken}`,
      },
      body: JSON.stringify({ otp: booking.startOtp }),
    });
    assert.equal(startRes.status, 200);

    const endRes = await app.request(`/v1/partners/bookings/${booking.id}/complete`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${partnerToken}`,
      },
      body: JSON.stringify({ otp: booking.endOtp }),
    });
    assert.equal(endRes.status, 200);
    const completedJson = (await endRes.json()) as { booking: { status: string } };
    assert.equal(completedJson.booking.status, 'COMPLETED');

    // 5. Customer rates & tips
    const rateRes = await app.request(`/v1/bookings/${booking.id}/rate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({ stars: 5, tags: ['Punctual', 'Neat'], tipPaise: 3000 }),
    });
    assert.equal(rateRes.status, 200);
    const ratedJson = (await rateRes.json()) as { booking: { status: string; tipPaise: number } };
    assert.equal(ratedJson.booking.status, 'RATED');
    assert.equal(ratedJson.booking.tipPaise, 3000);

    // 6. Webhook deduplication
    const webhookPayload = JSON.stringify({
      event: 'payment.captured',
      payload: { payment: { entity: { id: 'pay_test_123' } } },
    });
    const wh1 = await app.request('/v1/payments/webhook', {
      method: 'POST',
      body: webhookPayload,
    });
    assert.equal(((await wh1.json()) as { deduplicated: boolean }).deduplicated, false);

    const wh2 = await app.request('/v1/payments/webhook', {
      method: 'POST',
      body: webhookPayload,
    });
    assert.equal(((await wh2.json()) as { deduplicated: boolean }).deduplicated, true);

    // 7. In-app chat & SOS alert flow
    const msgRes = await app.request(`/v1/bookings/${booking.id}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({ body: 'Please use Gate 2 near block B' }),
    });
    assert.equal(msgRes.status, 201);

    const sosRes = await app.request('/v1/partners/sos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${partnerToken}`,
      },
      body: JSON.stringify({ bookingId: booking.id, note: 'Test SOS' }),
    });
    assert.equal(sosRes.status, 201);

    const mapsRes = await app.request('/v1/maps/autocomplete?input=Velachery');
    assert.equal(mapsRes.status, 200);
  });
});
