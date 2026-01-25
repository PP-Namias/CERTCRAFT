// src/app/api/email-queue/__tests__/route.test.ts
import { POST, GET, DELETE, PATCH } from '../route';
import { NextRequest } from 'next/server';
import {
  insertEmailQueue,
  getEmailQueue,
  deleteEmailQueue,
  updateEmailQueueStatus,
  getEmailQueueStats,
} from '@/lib/db';

// Mock the database functions
jest.mock('@/lib/db', () => ({
  insertEmailQueue: jest.fn(),
  getEmailQueue: jest.fn(),
  deleteEmailQueue: jest.fn(),
  updateEmailQueueStatus: jest.fn(),
  getEmailQueueStats: jest.fn(),
}));

describe('Email Queue API Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const validData = {
    recipientEmail: 'test@example.com',
    recipientName: 'Test User',
    subject: 'Test Certificate',
    message: 'Congratulations!',
    certificateImage: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  };

  describe('POST /api/email-queue', () => {
    it('creates new queue item with valid data', async () => {
      const mockResult = { id: 1, ...validData, status: 'pending', createdAt: new Date().toISOString(), sentAt: null, errorMessage: null };
      (insertEmailQueue as jest.Mock).mockResolvedValue(mockResult);
      (getEmailQueueStats as jest.Mock).mockResolvedValue({ total: 10, pending: 5, sent: 3, failed: 2 });

      const request = new NextRequest('http://localhost:3000/api/email-queue', {
        method: 'POST',
        body: JSON.stringify(validData),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data.id).toBe(1);
      expect(insertEmailQueue).toHaveBeenCalledWith(validData);
    });

    it('returns 400 for missing required fields', async () => {
      const invalidData = { recipientEmail: 'test@example.com' };

      const request = new NextRequest('http://localhost:3000/api/email-queue', {
        method: 'POST',
        body: JSON.stringify(invalidData),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.error).toContain('Missing required fields');
      expect(insertEmailQueue).not.toHaveBeenCalled();
    });

    it('returns 429 when queue exceeds 50 items', async () => {
      (getEmailQueueStats as jest.Mock).mockResolvedValue({ total: 50, pending: 40, sent: 8, failed: 2 });

      const request = new NextRequest('http://localhost:3000/api/email-queue', {
        method: 'POST',
        body: JSON.stringify(validData),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(429);
      expect(data.error).toContain('Queue limit reached');
      expect(data.limit).toBe(50);
      expect(insertEmailQueue).not.toHaveBeenCalled();
    });

    it('handles database errors gracefully', async () => {
      (getEmailQueueStats as jest.Mock).mockResolvedValue({ total: 10, pending: 5, sent: 3, failed: 2 });
      (insertEmailQueue as jest.Mock).mockRejectedValue(new Error('Database connection failed'));

      const request = new NextRequest('http://localhost:3000/api/email-queue', {
        method: 'POST',
        body: JSON.stringify(validData),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.success).toBe(false);
      expect(data.error).toBeDefined();
    });
  });

  describe('GET /api/email-queue', () => {
    it('returns all queue items', async () => {
      const mockItems = [
        { id: 1, ...validData, status: 'pending', createdAt: '2026-01-18T00:00:00.000Z', sentAt: null, errorMessage: null },
        { id: 2, ...validData, status: 'sent', createdAt: '2026-01-18T00:00:00.000Z', sentAt: '2026-01-18T01:00:00.000Z', errorMessage: null },
      ];
      (getEmailQueue as jest.Mock).mockResolvedValue(mockItems);

      const request = new NextRequest('http://localhost:3000/api/email-queue');
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toHaveLength(2);
      expect(getEmailQueue).toHaveBeenCalledWith({});
    });

    it('filters by status query parameter', async () => {
      const mockItems = [
        { id: 1, ...validData, status: 'pending', createdAt: '2026-01-18T00:00:00.000Z', sentAt: null, errorMessage: null },
      ];
      (getEmailQueue as jest.Mock).mockResolvedValue(mockItems);

      const request = new NextRequest('http://localhost:3000/api/email-queue?status=pending');
      const response = await GET(request);
      const data = await response.json();

      expect(data.data).toHaveLength(1);
      expect(data.data[0].status).toBe('pending');
      expect(getEmailQueue).toHaveBeenCalledWith({ status: 'pending' });
    });

    it('searches by email or name', async () => {
      const mockItems = [
        { id: 1, recipientEmail: 'alice@example.com', recipientName: 'Alice', subject: 'Test', message: 'Test', certificateImage: 'data:...', status: 'pending', createdAt: '2026-01-18T00:00:00.000Z', sentAt: null, errorMessage: null },
      ];
      (getEmailQueue as jest.Mock).mockResolvedValue(mockItems);

      const request = new NextRequest('http://localhost:3000/api/email-queue?search=alice');
      const response = await GET(request);
      const data = await response.json();

      expect(data.data).toHaveLength(1);
      expect(data.data[0].recipientName).toBe('Alice');
      expect(getEmailQueue).toHaveBeenCalledWith({ search: 'alice' });
    });

    it('filters by date range', async () => {
      const mockItems = [
        { id: 1, ...validData, status: 'pending', createdAt: '2026-01-18T00:00:00.000Z', sentAt: null, errorMessage: null },
      ];
      (getEmailQueue as jest.Mock).mockResolvedValue(mockItems);

      const request = new NextRequest('http://localhost:3000/api/email-queue?dateFrom=2026-01-18&dateTo=2026-01-19');
      const response = await GET(request);

      expect(getEmailQueue).toHaveBeenCalledWith({
        dateFrom: '2026-01-18',
        dateTo: '2026-01-19',
      });
    });
  });

  describe('DELETE /api/email-queue', () => {
    it('deletes queue item by ID', async () => {
      (deleteEmailQueue as jest.Mock).mockResolvedValue(undefined);

      const request = new NextRequest('http://localhost:3000/api/email-queue', {
        method: 'DELETE',
        body: JSON.stringify({ id: 1 }),
      });

      const response = await DELETE(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(deleteEmailQueue).toHaveBeenCalledWith(1);
    });

    it('returns 400 for missing ID', async () => {
      const request = new NextRequest('http://localhost:3000/api/email-queue', {
        method: 'DELETE',
        body: JSON.stringify({}),
      });

      const response = await DELETE(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.error).toContain('Missing required field: id');
      expect(deleteEmailQueue).not.toHaveBeenCalled();
    });

    it('handles deletion errors', async () => {
      (deleteEmailQueue as jest.Mock).mockRejectedValue(new Error('Item not found'));

      const request = new NextRequest('http://localhost:3000/api/email-queue', {
        method: 'DELETE',
        body: JSON.stringify({ id: 999 }),
      });

      const response = await DELETE(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.success).toBe(false);
    });
  });

  describe('PATCH /api/email-queue', () => {
    it('updates item status', async () => {
      const updatedItem = {
        id: 1,
        ...validData,
        status: 'sent',
        createdAt: '2026-01-18T00:00:00.000Z',
        sentAt: '2026-01-18T01:00:00.000Z',
        errorMessage: null,
      };
      (updateEmailQueueStatus as jest.Mock).mockResolvedValue(updatedItem);

      const request = new NextRequest('http://localhost:3000/api/email-queue', {
        method: 'PATCH',
        body: JSON.stringify({
          id: 1,
          status: 'sent',
          sentAt: '2026-01-18T01:00:00.000Z',
        }),
      });

      const response = await PATCH(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data.status).toBe('sent');
      expect(data.data.sentAt).toBeDefined();
    });

    it('records error message on failure', async () => {
      const updatedItem = {
        id: 1,
        ...validData,
        status: 'failed',
        createdAt: '2026-01-18T00:00:00.000Z',
        sentAt: null,
        errorMessage: 'Network timeout',
      };
      (updateEmailQueueStatus as jest.Mock).mockResolvedValue(updatedItem);

      const request = new NextRequest('http://localhost:3000/api/email-queue', {
        method: 'PATCH',
        body: JSON.stringify({
          id: 1,
          status: 'failed',
          errorMessage: 'Network timeout',
        }),
      });

      const response = await PATCH(request);
      const data = await response.json();

      expect(data.data.status).toBe('failed');
      expect(data.data.errorMessage).toBe('Network timeout');
    });

    it('returns 400 for missing required fields', async () => {
      const request = new NextRequest('http://localhost:3000/api/email-queue', {
        method: 'PATCH',
        body: JSON.stringify({ id: 1 }), // Missing status
      });

      const response = await PATCH(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(updateEmailQueueStatus).not.toHaveBeenCalled();
    });
  });
});
