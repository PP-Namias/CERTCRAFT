// src/app/api/batch-send/__tests__/route.test.ts
import { POST } from '../route';
import { NextRequest } from 'next/server';
import { getEmailQueue, updateEmailQueueStatus } from '@/lib/db';

// Mock dependencies
jest.mock('@/lib/db');
global.fetch = jest.fn();

describe('Batch Send API Route', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.N8N_WEBHOOK_URL = 'https://test-n8n.com/webhook/certificate-email-api';
  });

  afterEach(() => {
    delete process.env.N8N_WEBHOOK_URL;
  });

  describe('POST /api/batch-send', () => {
    it('sends all pending emails successfully', async () => {
      const mockPendingItems = [
        {
          id: 1,
          recipientEmail: 'user1@example.com',
          recipientName: 'User One',
          subject: 'Certificate 1',
          message: 'Congrats!',
          certificateImage: 'data:image/png;base64,ABC123',
          status: 'pending',
          createdAt: '2026-01-18T00:00:00.000Z',
          sentAt: null,
          errorMessage: null,
        },
        {
          id: 2,
          recipientEmail: 'user2@example.com',
          recipientName: 'User Two',
          subject: 'Certificate 2',
          message: 'Congrats!',
          certificateImage: 'data:image/png;base64,DEF456',
          status: 'pending',
          createdAt: '2026-01-18T00:00:00.000Z',
          sentAt: null,
          errorMessage: null,
        },
      ];

      (getEmailQueue as jest.Mock).mockResolvedValue(mockPendingItems);
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ success: true }),
      });
      (updateEmailQueueStatus as jest.Mock).mockResolvedValue({});

      const request = new NextRequest('http://localhost:3000/api/batch-send', {
        method: 'POST',
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.results.successful).toBe(2);
      expect(data.results.failed).toBe(0);
      expect(getEmailQueue).toHaveBeenCalledWith({ status: 'pending' });
      expect(global.fetch).toHaveBeenCalledTimes(2);
      expect(updateEmailQueueStatus).toHaveBeenCalledTimes(2);
    });

    it('returns early when no pending emails exist', async () => {
      (getEmailQueue as jest.Mock).mockResolvedValue([]);

      const request = new NextRequest('http://localhost:3000/api/batch-send', {
        method: 'POST',
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.message).toContain('No pending emails');
      expect(global.fetch).not.toHaveBeenCalled();
      expect(updateEmailQueueStatus).not.toHaveBeenCalled();
    });

    it('handles mixed success and failure results', async () => {
      const mockPendingItems = [
        {
          id: 1,
          recipientEmail: 'success@example.com',
          recipientName: 'Success User',
          subject: 'Certificate',
          message: 'Congrats!',
          certificateImage: 'data:image/png;base64,ABC123',
          status: 'pending',
          createdAt: '2026-01-18T00:00:00.000Z',
          sentAt: null,
          errorMessage: null,
        },
        {
          id: 2,
          recipientEmail: 'fail@example.com',
          recipientName: 'Fail User',
          subject: 'Certificate',
          message: 'Congrats!',
          certificateImage: 'data:image/png;base64,DEF456',
          status: 'pending',
          createdAt: '2026-01-18T00:00:00.000Z',
          sentAt: null,
          errorMessage: null,
        },
      ];

      (getEmailQueue as jest.Mock).mockResolvedValue(mockPendingItems);
      (global.fetch as jest.Mock)
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => ({ success: true }),
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          statusText: 'Internal Server Error',
        });
      (updateEmailQueueStatus as jest.Mock).mockResolvedValue({});

      const request = new NextRequest('http://localhost:3000/api/batch-send', {
        method: 'POST',
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.results.successful).toBe(1);
      expect(data.results.failed).toBe(1);
      expect(data.results.errors).toHaveLength(1);
      expect(data.results.errors[0]).toContain('fail@example.com');
    });

    it('updates status to "sending" before sending', async () => {
      const mockPendingItems = [
        {
          id: 1,
          recipientEmail: 'test@example.com',
          recipientName: 'Test User',
          subject: 'Certificate',
          message: 'Congrats!',
          certificateImage: 'data:image/png;base64,ABC123',
          status: 'pending',
          createdAt: '2026-01-18T00:00:00.000Z',
          sentAt: null,
          errorMessage: null,
        },
      ];

      (getEmailQueue as jest.Mock).mockResolvedValue(mockPendingItems);
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ success: true }),
      });
      (updateEmailQueueStatus as jest.Mock).mockResolvedValue({});

      const request = new NextRequest('http://localhost:3000/api/batch-send', {
        method: 'POST',
      });

      await POST(request);

      expect(updateEmailQueueStatus).toHaveBeenCalledWith({
        id: 1,
        status: 'sending',
      });

      expect(updateEmailQueueStatus).toHaveBeenCalledWith({
        id: 1,
        status: 'sent',
        sentAt: expect.any(String),
      });
    });

    it('updates status to "failed" with error message on failure', async () => {
      const mockPendingItems = [
        {
          id: 1,
          recipientEmail: 'test@example.com',
          recipientName: 'Test User',
          subject: 'Certificate',
          message: 'Congrats!',
          certificateImage: 'data:image/png;base64,ABC123',
          status: 'pending',
          createdAt: '2026-01-18T00:00:00.000Z',
          sentAt: null,
          errorMessage: null,
        },
      ];

      (getEmailQueue as jest.Mock).mockResolvedValue(mockPendingItems);
      (global.fetch as jest.Mock).mockRejectedValue(new Error('Network timeout'));
      (updateEmailQueueStatus as jest.Mock).mockResolvedValue({});

      const request = new NextRequest('http://localhost:3000/api/batch-send', {
        method: 'POST',
      });

      await POST(request);

      expect(updateEmailQueueStatus).toHaveBeenCalledWith({
        id: 1,
        status: 'failed',
        errorMessage: expect.stringContaining('Network timeout'),
      });
    });

    it('enforces maximum batch size of 50', async () => {
      const mockPendingItems = Array.from({ length: 60 }, (_, i) => ({
        id: i + 1,
        recipientEmail: `user${i + 1}@example.com`,
        recipientName: `User ${i + 1}`,
        subject: 'Certificate',
        message: 'Congrats!',
        certificateImage: 'data:image/png;base64,ABC123',
        status: 'pending',
        createdAt: '2026-01-18T00:00:00.000Z',
        sentAt: null,
        errorMessage: null,
      }));

      (getEmailQueue as jest.Mock).mockResolvedValue(mockPendingItems);
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ success: true }),
      });
      (updateEmailQueueStatus as jest.Mock).mockResolvedValue({});

      const request = new NextRequest('http://localhost:3000/api/batch-send', {
        method: 'POST',
      });

      const response = await POST(request);
      const data = await response.json();

      expect(data.results.successful + data.results.failed).toBeLessThanOrEqual(50);
      expect(global.fetch).toHaveBeenCalledTimes(50); // Max 50 emails sent
    });

    it('includes delay between sends to avoid rate limiting', async () => {
      const mockPendingItems = [
        {
          id: 1,
          recipientEmail: 'user1@example.com',
          recipientName: 'User One',
          subject: 'Certificate',
          message: 'Congrats!',
          certificateImage: 'data:image/png;base64,ABC123',
          status: 'pending',
          createdAt: '2026-01-18T00:00:00.000Z',
          sentAt: null,
          errorMessage: null,
        },
        {
          id: 2,
          recipientEmail: 'user2@example.com',
          recipientName: 'User Two',
          subject: 'Certificate',
          message: 'Congrats!',
          certificateImage: 'data:image/png;base64,DEF456',
          status: 'pending',
          createdAt: '2026-01-18T00:00:00.000Z',
          sentAt: null,
          errorMessage: null,
        },
      ];

      (getEmailQueue as jest.Mock).mockResolvedValue(mockPendingItems);
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ success: true }),
      });
      (updateEmailQueueStatus as jest.Mock).mockResolvedValue({});

      const startTime = Date.now();
      const request = new NextRequest('http://localhost:3000/api/batch-send', {
        method: 'POST',
      });

      await POST(request);
      const endTime = Date.now();

      // Should take at least 100ms (delay between requests)
      expect(endTime - startTime).toBeGreaterThanOrEqual(100);
    });

    it('returns 500 when N8N_WEBHOOK_URL is not configured', async () => {
      delete process.env.N8N_WEBHOOK_URL;

      const mockPendingItems = [
        {
          id: 1,
          recipientEmail: 'test@example.com',
          recipientName: 'Test User',
          subject: 'Certificate',
          message: 'Congrats!',
          certificateImage: 'data:image/png;base64,ABC123',
          status: 'pending',
          createdAt: '2026-01-18T00:00:00.000Z',
          sentAt: null,
          errorMessage: null,
        },
      ];

      (getEmailQueue as jest.Mock).mockResolvedValue(mockPendingItems);

      const request = new NextRequest('http://localhost:3000/api/batch-send', {
        method: 'POST',
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.success).toBe(false);
      expect(data.error).toContain('N8N_WEBHOOK_URL not configured');
    });
  });
});
