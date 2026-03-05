import { sendEmail, sendWithRetry, SenderPool } from '@/lib/email-sender'

describe('email-sender scaffold', () => {
  beforeEach(() => jest.resetAllMocks())

  it('sendEmail should call fetch and return success when ok', async () => {
    (global as any).fetch = jest.fn().mockResolvedValueOnce({ ok: true, status: 200, text: async () => JSON.stringify({ success: true }) })

    const res = await sendEmail({ email: 'a@b.com', subject: 't', message: 'm', certificateImage: 'img' })
    expect((global as any).fetch).toHaveBeenCalled()
    expect(res.success).toBe(true)
  })

  it('sendWithRetry should retry on failure and eventually fail', async () => {
    (global as any).fetch = jest.fn().mockResolvedValue({ ok: false, status: 500, json: async () => ({ success: false }) })
    const res = await sendWithRetry({ email: 'a@b.com', subject: 't', message: 'm', certificateImage: 'img' }, { maxRetries: 1, backoffFactor: 1 })
    expect(res.success).toBe(false)
    expect(res.attempts).toBeGreaterThanOrEqual(1)
  })

  it('SenderPool rotates senders', () => {
    const pool = new SenderPool()
    pool.addSender({ id: 's1', name: 'Sender 1' })
    pool.addSender({ id: 's2', name: 'Sender 2' })
    expect(pool.next()?.id).toBe('s1')
    expect(pool.next()?.id).toBe('s2')
    expect(pool.next()?.id).toBe('s1')
  })
})