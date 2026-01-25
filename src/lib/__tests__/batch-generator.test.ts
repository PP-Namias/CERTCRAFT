// src/lib/__tests__/batch-generator.test.ts
import {
  parseRecipientsFile,
  extractPlaceholders,
  validateRecipientData,
} from '../batch-generator'
import type { BatchRecipient } from '@/types/batch'

describe('Batch Generator Utilities', () => {
  describe('parseRecipientsFile', () => {
    it('parses valid JSON file', async () => {
      const mockFile = new File(
        [JSON.stringify({ recipients: [{ name: 'John Doe', email: 'john@example.com' }] })],
        'recipients.json',
        { type: 'application/json' }
      )

      const result = await parseRecipientsFile(mockFile)
      
      expect(result).toHaveLength(1)
      expect(result[0]).toEqual({
        name: 'John Doe',
        email: 'john@example.com',
        title: '',
        date: '',
        customFields: {},
      })
    })

    it('throws error for invalid JSON', async () => {
      const mockFile = new File(
        ['invalid json'],
        'recipients.json',
        { type: 'application/json' }
      )

      await expect(parseRecipientsFile(mockFile)).rejects.toThrow()
    })

    it('throws error for missing recipients array', async () => {
      const mockFile = new File(
        [JSON.stringify({ data: [] })],
        'recipients.json',
        { type: 'application/json' }
      )

      await expect(parseRecipientsFile(mockFile)).rejects.toThrow(/recipients/i)
    })

    it('validates email format in recipients', async () => {
      const mockFile = new File(
        [JSON.stringify({ recipients: [{ name: 'John', email: 'invalid-email' }] })],
        'recipients.json',
        { type: 'application/json' }
      )

      await expect(parseRecipientsFile(mockFile)).rejects.toThrow(/email/i)
    })
  })

  describe('extractPlaceholders', () => {
    it('extracts placeholders from text elements', () => {
      const textElements = [
        { id: '1', text: 'Certificate for {{name}}', position: { x: 0, y: 0 }, fontSize: 24, fontFamily: 'Arial', color: '#000', fontWeight: 'normal' as const, fontStyle: 'normal' as const, textAlign: 'center' as const },
        { id: '2', text: 'Awarded on {{date}}', position: { x: 0, y: 50 }, fontSize: 18, fontFamily: 'Arial', color: '#000', fontWeight: 'normal' as const, fontStyle: 'normal' as const, textAlign: 'center' as const },
        { id: '3', text: 'For {{title}}', position: { x: 0, y: 100 }, fontSize: 20, fontFamily: 'Arial', color: '#000', fontWeight: 'normal' as const, fontStyle: 'normal' as const, textAlign: 'center' as const },
      ]

      const placeholders = extractPlaceholders(textElements)
      
      expect(placeholders).toContain('name')
      expect(placeholders).toContain('date')
      expect(placeholders).toContain('title')
      expect(placeholders).toHaveLength(3)
    })

    it('handles duplicate placeholders', () => {
      const textElements = [
        { id: '1', text: 'Name: {{name}}', position: { x: 0, y: 0 }, fontSize: 24, fontFamily: 'Arial', color: '#000', fontWeight: 'normal' as const, fontStyle: 'normal' as const, textAlign: 'center' as const },
        { id: '2', text: 'Full Name: {{name}}', position: { x: 0, y: 50 }, fontSize: 18, fontFamily: 'Arial', color: '#000', fontWeight: 'normal' as const, fontStyle: 'normal' as const, textAlign: 'center' as const },
      ]

      const placeholders = extractPlaceholders(textElements)
      
      expect(placeholders).toEqual(['name'])
    })

    it('returns empty array when no placeholders', () => {
      const textElements = [
        { id: '1', text: 'Certificate of Achievement', position: { x: 0, y: 0 }, fontSize: 24, fontFamily: 'Arial', color: '#000', fontWeight: 'normal' as const, fontStyle: 'normal' as const, textAlign: 'center' as const },
      ]

      const placeholders = extractPlaceholders(textElements)
      
      expect(placeholders).toHaveLength(0)
    })
  })

  describe('validateRecipientData', () => {
    it('validates recipients have all required placeholders', () => {
      const recipients: BatchRecipient[] = [
        { name: 'John Doe', email: 'john@example.com', title: 'Developer', date: '2026-01-01', customFields: {} },
      ]
      const requiredPlaceholders = ['name', 'title', 'date']

      const result = validateRecipientData(recipients, requiredPlaceholders)
      
      expect(result.valid).toBe(true)
      expect(result.errors).toHaveLength(0)
    })

    it('detects missing required fields', () => {
      const recipients: BatchRecipient[] = [
        { name: 'John Doe', email: 'john@example.com', title: '', date: '', customFields: {} },
      ]
      const requiredPlaceholders = ['name', 'title']

      const result = validateRecipientData(recipients, requiredPlaceholders)
      
      expect(result.valid).toBe(false)
      expect(result.errors[0]).toMatch(/title/i)
    })

    it('handles custom fields', () => {
      const recipients: BatchRecipient[] = [
        {
          name: 'John Doe',
          email: 'john@example.com',
          customFields: { instructor: 'Jane Smith', course: 'Web Development' },
        },
      ]
      const requiredPlaceholders = ['name', 'instructor', 'course']

      const result = validateRecipientData(recipients, requiredPlaceholders)
      
      expect(result.valid).toBe(true)
    })

    it('validates multiple recipients', () => {
      const recipients: BatchRecipient[] = [
        { name: 'John Doe', email: 'john@example.com', title: 'Developer' },
        { name: 'Jane Smith', email: 'jane@example.com' }, // Missing title
      ]
      const requiredPlaceholders = ['name', 'title']

      const result = validateRecipientData(recipients, requiredPlaceholders)
      
      expect(result.valid).toBe(false)
      expect(result.errors.length).toBeGreaterThan(0)
    })
  })

  describe('BatchCertificateGenerator class', () => {
    beforeEach(() => {
        // Mock Image to immediately trigger onload
      // @ts-ignore
      global.Image = class {
        onload: any = null;
        onerror: any = null;
        src: string = "";
        get crossOrigin() { return undefined; }
        set crossOrigin(_v: any) {}
        set srcVal(v: string) {
          this.src = v;
          setTimeout(() => this.onload && this.onload());
        }
        set src(v: string) {
          // trigger onload asynchronously
          setTimeout(() => this.onload && this.onload());
        }
      } as any;

      // Mock canvas 2D context since JSDOM doesn't implement it
      const mockCtx: any = {
        clearRect: jest.fn(),
        drawImage: jest.fn(),
        measureText: jest.fn(() => ({ width: 50 })),
        fillText: jest.fn(),
        save: jest.fn(),
        restore: jest.fn(),
        scale: jest.fn(),
        translate: jest.fn(),
        fillRect: jest.fn(),
        textBaseline: "top",
        font: "",
        fillStyle: "#000",
        textAlign: "left",
      };

      // @ts-ignore
      HTMLCanvasElement.prototype.getContext = jest.fn(() => mockCtx);

      jest.spyOn(window, "alert").mockImplementation(() => {});
      (global.fetch as any) = jest.fn().mockResolvedValue({ ok: true, status: 200 });
    });

    afterEach(() => {
      jest.clearAllMocks();
      jest.useRealTimers();
    });

    it('generates a preview data URL', async () => {
      const { BatchCertificateGenerator } = await import('@/lib/batch-generator');
      const gen = new BatchCertificateGenerator();
      const template = { id: 't1', backgroundImage: '/img.png', width: 200, height: 100 } as any;
      const recipient = { name: 'Alice', email: 'a@b.com' } as any;
      const dataUrl = await gen.generatePreview(recipient, template, [], []);
      expect(typeof dataUrl).toBe('string');
      expect(dataUrl.startsWith('data:image/png')).toBe(true);
    });

    it('generates batch and queues email', async () => {
      const { BatchCertificateGenerator } = await import('@/lib/batch-generator');
      const gen = new BatchCertificateGenerator();
      const template = { id: 't1', backgroundImage: '/img.png', width: 200, height: 100 } as any;
      const recipient = { name: 'Alice', email: 'a@b.com', title: 'T' } as any;
      const progress: any[] = [];
      const onProgress = (p: any) => progress.push(p);

      const p = gen.generateBatch([recipient], template, [], [], onProgress, 'Subject {{name}}', 'Hello {{name}}!');

      // Await the batch operation (image loads are mocked to call onload)
      await p;

      expect((global.fetch as jest.Mock).mock.calls.length).toBeGreaterThanOrEqual(1);
      expect(progress.some((s) => s.status === 'complete')).toBe(true);
      expect(window.alert).toHaveBeenCalled();
    }, 15000);
  })
})
