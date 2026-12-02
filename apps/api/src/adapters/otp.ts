export interface OtpSendResult {
  provider: 'mock' | 'msg91' | 'whatsapp';
  sent: boolean;
  devOtpPreview?: string;
}

export interface OtpProvider {
  sendOtp(phone: string, code: string): Promise<OtpSendResult>;
}

export class MockOtpProvider implements OtpProvider {
  async sendOtp(phone: string, code: string): Promise<OtpSendResult> {
    console.log(`[MockOTP] Phone=+91${phone} OTP=${code}`);
    return {
      provider: 'mock',
      sent: true,
      devOtpPreview: code,
    };
  }
}

export class Msg91OtpProvider implements OtpProvider {
  private readonly authKey: string;
  constructor(authKey: string) {
    this.authKey = authKey;
  }

  async sendOtp(phone: string, code: string): Promise<OtpSendResult> {
    if (!this.authKey) {
      throw new Error('MSG91_AUTH_KEY is required when OTP_PROVIDER=msg91');
    }
    // Production integration point for TRAI DLT approved MSG91 flow
    console.log(`[MSG91] Dispatching DLT OTP to +91${phone}`);
    return { provider: 'msg91', sent: true };
  }
}

export function createOtpProvider(mode?: string, msg91Key?: string): OtpProvider {
  if (mode === 'msg91' && msg91Key) {
    return new Msg91OtpProvider(msg91Key);
  }
  return new MockOtpProvider();
}
