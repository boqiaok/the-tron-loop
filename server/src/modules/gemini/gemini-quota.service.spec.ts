import { ConfigService } from '@nestjs/config';
import { GeminiQuotaService } from './gemini-quota.service';

describe('Gemini daily budget', () => {
  const morning = new Date('2026-10-16T15:00:00Z'); // 08:00 in Los Angeles

  it('allows requests up to the daily limit and refuses the rest', () => {
    const quota = new GeminiQuotaService(
      new ConfigService({ GEMINI_DAILY_REQUEST_LIMIT: 3 }),
    );

    const requests = Array.from({ length: 5 }, () => quota.tryConsume(morning));

    expect(requests).toEqual([true, true, true, false, false]);
  });

  it('starts a new budget at midnight Pacific time', () => {
    const quota = new GeminiQuotaService(
      new ConfigService({ GEMINI_DAILY_REQUEST_LIMIT: 1 }),
    );

    expect(quota.tryConsume(morning)).toBe(true);
    expect(quota.tryConsume(new Date('2026-10-17T06:59:00Z'))).toBe(false);
    expect(quota.tryConsume(new Date('2026-10-17T07:00:00Z'))).toBe(true);
  });
});
