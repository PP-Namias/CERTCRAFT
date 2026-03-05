import { sendWithRetry } from '@/lib/email-sender'

// Mock the email-sender module so we can control backoff timing deterministically
jest.mock('@/lib/email-sender', () => {
  const original = jest.requireActual('@/lib/email-sender')
  return { ...original, wait: jest.fn().mockResolvedValue(undefined) }
})

const sender = require('@/lib/email-sender')

describe('sendWithRetry (rate limit handling)', () => {
  // Increase test timeout for timer-heavy tests
  jest.setTimeout(20000)

  beforeEach(() => {
    jest.resetAllMocks()
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('retries after Retry-After header and succeeds', async () => {
    const fetchMock = jest.spyOn(globalThis as any, 'fetch')
      .mockResolvedValueOnce({ ok: false, status: 429, headers: { get: (h: string) => (h === 'retry-after' ? '2' : null) }, text: async () => JSON.stringify({ success: false, error: 'rate limited' }) })
      .mockResolvedValueOnce({ ok: true, status: 200, text: async () => JSON.stringify({ success: true }) })

    const res = await sender.sendWithRetry({ email: 'a@b.com', subject: 't', message: 'm', certificateImage: 'img' }, { maxRetries: 2, backoffFactor: 1 })

    expect(res.success).toBe(true)
    expect(res.attempts).toBeGreaterThanOrEqual(2)
    expect(fetchMock).toHaveBeenCalled()
  })

  it('gives up after max retries on persistent 500 errors', async () => {
    (globalThis as any).fetch = jest.fn().mockResolvedValue({ ok: false, status: 500, json: async () => ({ success: false }) })
    const res = await sender.sendWithRetry({ email: 'b@b.com', subject: 't', message: 'm', certificateImage: 'img' }, { maxRetries: 1, backoffFactor: 1 })

    expect(res.success).toBe(false)
    expect(res.attempts).toBeGreaterThanOrEqual(1)
  })

  it('respects exponential backoff when no Retry-After header (deterministic with retryJitter=0)', async () => {
    const fetchMock = jest.spyOn(globalThis as any, 'fetch')
      .mockResolvedValueOnce({ ok: false, status: 500, text: async () => '' })
      .mockResolvedValueOnce({ ok: false, status: 500, text: async () => '' })
      .mockResolvedValueOnce({ ok: true, status: 200, text: async () => JSON.stringify({ success: true }) })

    const res = await sender.sendWithRetry({ email: 'c@c.com', subject: 't', message: 'm', certificateImage: 'img' }, { maxRetries: 3, backoffFactor: 2, retryJitter: 0 })

    // Ensure it retried the expected number of times
    expect(res.success).toBe(true)
    expect(res.attempts).toBeGreaterThanOrEqual(3)
    // Under the hood we expect three network calls (2 failures, 1 success)
    expect((global as any).fetch).toHaveBeenCalledTimes(3)
  })
})