// src/app/api/send-certificate/__tests__/route.test.ts
import { POST } from '../route';
import { NextRequest } from 'next/server';

// Mock fetch globally
global.fetch = jest.fn();

// Mock DB history insertion
jest.mock('@/lib/db', () => ({
  insertEmailHistory: jest.fn().mockResolvedValue(true),
}));

describe('Send Certificate API Route', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.N8N_WEBHOOK_URL = 'https://test-n8n.com/webhook/certificate-email-api';
  });

  afterEach(() => {
    delete process.env.N8N_WEBHOOK_URL;
  });

  const validPayload = {
    recipient_email: 'test@example.com',
    recipient_name: 'Test User',
    certificate_image: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    subject: 'Your Certificate',
    message: 'Congratulations!',
  };

  describe('POST /api/send-certificate', () => {
    it('sends certificate via n8n webhook successfully', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ success: true }),
      });

      const request = new NextRequest('http://localhost:3000/api/send-certificate', {
        method: 'POST',
        body: JSON.stringify(validPayload),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.message).toContain('sent successfully');
      expect(global.fetch).toHaveBeenCalledWith(
        'https://test-n8n.com/webhook/certificate-email-api',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: expect.stringContaining('test@example.com'),
        })
      );
    });

    it('returns 400 for missing required fields', async () => {
      const invalidPayload = {
        recipient_email: 'test@example.com',
        // Missing other required fields
      };

      const request = new NextRequest('http://localhost:3000/api/send-certificate', {
        method: 'POST',
        body: JSON.stringify(invalidPayload),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.error).toContain('Missing required fields');
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it('validates email format', async () => {
      const invalidPayload = {
        ...validPayload,
        recipient_email: 'invalid-email',
      };

      const request = new NextRequest('http://localhost:3000/api/send-certificate', {
        method: 'POST',
        body: JSON.stringify(invalidPayload),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.error).toContain('Invalid email format');
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it('returns 500 when N8N_WEBHOOK_URL is not configured', async () => {
      delete process.env.N8N_WEBHOOK_URL;

      const request = new NextRequest('http://localhost:3000/api/send-certificate', {
        method: 'POST',
        body: JSON.stringify(validPayload),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.success).toBe(false);
      expect(data.error).toContain('N8N_WEBHOOK_URL not configured');
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it('handles n8n webhook failures', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      });

      const request = new NextRequest('http://localhost:3000/api/send-certificate', {
        method: 'POST',
        body: JSON.stringify(validPayload),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.success).toBe(false);
      expect(data.error).toContain('n8n webhook failed');
    });

    it('handles network errors', async () => {
      (global.fetch as jest.Mock).mockRejectedValue(new Error('Network timeout'));

      const request = new NextRequest('http://localhost:3000/api/send-certificate', {
        method: 'POST',
        body: JSON.stringify(validPayload),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.success).toBe(false);
      expect(data.error).toBeDefined();
    });

    it('includes optional email branding fields', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ success: true }),
      });

      const payloadWithBranding = {
        ...validPayload,
        email_header_title: 'Custom Title',
        email_header_subtitle: 'Custom Subtitle',
        primary_color: '#FF0000',
      };

      const request = new NextRequest('http://localhost:3000/api/send-certificate', {
        method: 'POST',
        body: JSON.stringify(payloadWithBranding),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          body: expect.stringContaining('Custom Title'),
        })
      );
    });

    it('adds timestamp to payload', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ success: true }),
      });

      const request = new NextRequest('http://localhost:3000/api/send-certificate', {
        method: 'POST',
        body: JSON.stringify(validPayload),
      });

      await POST(request);

      const callArgs = (global.fetch as jest.Mock).mock.calls[0][1];
      const sentPayload = JSON.parse(callArgs.body);

      expect(sentPayload.timestamp).toBeDefined();
      expect(new Date(sentPayload.timestamp)).toBeInstanceOf(Date);
    });

    it('inserts email history on n8n success', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ success: true }),
      });

      const request = new NextRequest('http://localhost:3000/api/send-certificate', {
        method: 'POST',
        body: JSON.stringify(validPayload),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);

      const db = require('@/lib/db');
      expect(db.insertEmailHistory).toHaveBeenCalledTimes(1);
      const arg = db.insertEmailHistory.mock.calls[0][0];
      expect(arg.recipientEmail).toBe(validPayload.recipient_email);
      expect(arg.status).toBe('sent');
    });

    it('returns 429 and records failed history when n8n rate-limits', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 429,
        text: async () => 'rate limited',
      });

      const request = new NextRequest('http://localhost:3000/api/send-certificate', {
        method: 'POST',
        body: JSON.stringify(validPayload),
      });

      const response = await POST(request);
      const json = await response.json();

      expect(response.status).toBe(429);
      expect(json.error).toBeDefined();

      const db = require('@/lib/db');
      expect(db.insertEmailHistory).toHaveBeenCalledTimes(1);
      expect(db.insertEmailHistory.mock.calls[0][0].status).toBe('failed');
    });
  });
});
