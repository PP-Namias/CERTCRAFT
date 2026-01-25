import { POST, PATCH } from '@/app/api/update-status/route'

jest.mock('@/lib/db', () => ({
  updateEmailQueueStatus: jest.fn().mockResolvedValue({ id: 1, status: 'sent' }),
}))

describe('/api/update-status route', () => {
  it('returns 400 for missing/invalid id', async () => {
    const req = new Request('http://localhost/api/update-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'sent' }),
    })

    const res: any = await POST(req as any)
    const json = await res.json()
    expect(res.status).toBe(400)
    expect(json.error).toBeDefined()
  })

  it('updates status and returns success', async () => {
    const req = new Request('http://localhost/api/update-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 1, status: 'sent' }),
    })

    const res: any = await POST(req as any)
    const json = await res.json()
    expect(res.status).toBe(200)
    expect(json.success).toBe(true)
    expect(json.data).toBeDefined()
  })

  it('returns 400 on PATCH when updates array invalid', async () => {
    const req = new Request('http://localhost/api/update-status', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ updates: [] }),
    })

    const res: any = await PATCH(req as any)
    const json = await res.json()
    expect(res.status).toBe(400)
    expect(json.error).toBeDefined()
  })

  it('batch updates and returns results', async () => {
    const req = new Request('http://localhost/api/update-status', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ updates: [{ id: 1, status: 'sent' }, { id: 2, status: 'failed' }] }),
    })

    const res: any = await PATCH(req as any)
    const json = await res.json()
    expect(res.status).toBe(200)
    expect(json.success).toBe(true)
    expect(json.results).toBeDefined()
  })
})