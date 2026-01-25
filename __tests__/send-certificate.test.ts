import { POST } from '@/app/api/send-certificate/route';

describe('POST /api/send-certificate', () => {
  test('returns 400 when required fields are missing', async () => {
    const req = new Request('http://localhost/api/send-certificate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: '', subject: '', message: '' }),
    });

    const res: any = await POST(req as any);
    const json = await res.json();

    expect(res.status).toBe(400);
    expect(json.error).toBeDefined();
  });

  test('returns 200 when n8n webhook responds OK', async () => {
    // ensure global.fetch mock returns ok (jest.setup.ts defines a default)
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      text: async () => JSON.stringify({ success: true }),
    });

    const req = new Request('http://localhost/api/send-certificate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'test@example.com',
        subject: 'Test',
        message: 'Hello',
        certificateImage: 'data:image/png;base64,test',
      }),
    });

    const res: any = await POST(req as any);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
  });
});