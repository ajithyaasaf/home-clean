/**
 * WebCrypto-based HMAC-SHA256 verification for Razorpay webhooks
 * (compatible with both Cloudflare Workers and Node 24).
 */
export async function verifyRazorpaySignature(params: {
  payload: string;
  signature: string;
  secret: string;
}): Promise<boolean> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(params.secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signatureBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(params.payload));
  const computedHex = Array.from(new Uint8Array(signatureBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  if (computedHex.length !== params.signature.length) return false;

  // Constant-time string compare
  let mismatch = 0;
  for (let i = 0; i < computedHex.length; i++) {
    mismatch |= computedHex.charCodeAt(i) ^ params.signature.charCodeAt(i);
  }
  return mismatch === 0;
}

export async function createRazorpayOrder(params: {
  amountPaise: number;
  receipt: string;
  keyId?: string;
  keySecret?: string;
}): Promise<{ id: string; amountPaise: number; currency: 'INR'; mode: 'live' | 'mock' }> {
  if (!params.keyId || !params.keySecret) {
    return {
      id: `order_mock_${crypto.randomUUID().slice(0, 10)}`,
      amountPaise: params.amountPaise,
      currency: 'INR',
      mode: 'mock',
    };
  }

  const credentials = btoa(`${params.keyId}:${params.keySecret}`);
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: params.amountPaise,
      currency: 'INR',
      receipt: params.receipt,
    }),
  });

  if (!res.ok) {
    throw new Error(`Razorpay order creation failed: ${res.status}`);
  }
  const json = (await res.json()) as { id: string; amount: number };
  return {
    id: json.id,
    amountPaise: json.amount,
    currency: 'INR',
    mode: 'live',
  };
}
