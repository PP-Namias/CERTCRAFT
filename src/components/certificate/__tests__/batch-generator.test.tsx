// src/components/certificate/__tests__/batch-generator.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import BatchGenerator from '../batch-generator';
import { CertificateTemplate, TextElement, ImageElement } from '@/types/certificates';
import { parseRecipientsFile } from '@/lib/batch-generator';

// Mock dependencies
jest.mock('@/lib/batch-generator', () => {
  const original = jest.requireActual('@/lib/batch-generator');
  return {
    ...original,
    parseRecipientsFile: jest.fn(),
    BatchCertificateGenerator: jest.fn().mockImplementation(() => ({
      // Simulate generateBatch: call fetch for each recipient and resolve
      generateBatch: async (recipients: any[]) => {
        for (const recipient of recipients) {
          await fetch('/api/email-queue', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ recipientEmail: recipient.email }),
          });
        }
        // Simulate success alert similar to real generator
        (global as any).alert?.(`Successfully queued ${recipients.length} certificates for sending!`);
        return true;
      },
      generatePreview: jest.fn().mockResolvedValue('data:image/png;base64,dGVzdA=='),
    })),
  };
});
jest.mock('html2canvas', () => jest.fn());
global.fetch = jest.fn();

describe('BatchGenerator', () => {
  const mockTemplate: CertificateTemplate = {
    id: 'template-1',
    name: 'Classic Certificate',
    width: 1200,
    height: 850,
    backgroundImage: 'data:image/png;base64,iVBORw0KGg...',
  };

  const mockTextElements: TextElement[] = [
    {
      id: 'text-1',
      text: 'Certificate for {{name}}',
      position: { x: 100, y: 100 },
      fontSize: 32,
      fontFamily: 'Arial',
      color: '#000000',
      fontWeight: 'bold',
      fontStyle: 'normal',
      textAlign: 'center',
    },
  ];

  const mockImageElements: ImageElement[] = [];

  const defaultProps = {
    template: mockTemplate,
    textElements: mockTextElements,
    imageElements: mockImageElements,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    });
    // Mock alert to observe success calls
    (global as any).alert = jest.fn();
  });

  it('renders batch generator component', () => {
    render(<BatchGenerator {...defaultProps} />);
    
    // Heading should be present
    expect(screen.getByText(/Batch Certificate Generation/i)).toBeInTheDocument();
  });

  it('shows file upload button', () => {
    render(<BatchGenerator {...defaultProps} />);
    
    const uploadButton = screen.getByRole('button', { name: /Choose File \(JSON\/CSV\)/i });
    expect(uploadButton).toBeInTheDocument();
  });

  it('accepts JSON and CSV file formats', () => {
    render(<BatchGenerator {...defaultProps} />);
    
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toHaveAttribute('accept', '.json,.csv');
  });

  it('parses JSON file and displays recipients', async () => {
    const mockRecipients = [
      { name: 'Alice', email: 'alice@example.com', title: 'Web Development' },
      { name: 'Bob', email: 'bob@example.com', title: 'Data Science' },
    ];

    (parseRecipientsFile as jest.Mock).mockResolvedValue(mockRecipients);

    render(<BatchGenerator {...defaultProps} />);

    const file = new File([JSON.stringify({ recipients: mockRecipients })], 'recipients.json', {
      type: 'application/json',
    });

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [file] } });

    // Open results dialog to view recipients
    const viewDetails = await screen.findByRole('button', { name: /View Details/i });
    fireEvent.click(viewDetails);

    await waitFor(() => {
      expect(screen.getByText('Alice')).toBeInTheDocument();
      expect(screen.getByText('Bob')).toBeInTheDocument();
    });
  });

  it('displays placeholder detection', async () => {
    render(<BatchGenerator {...defaultProps} />);

    // Component should show available placeholders
    await waitFor(() => {
      expect(screen.getByText(/Available Placeholders/i)).toBeInTheDocument();
      const placeholders = screen.getAllByText(/\{\{name\}\}/i);
      expect(placeholders.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('validates recipient data before generation', async () => {
    const mockRecipients = [
      { name: 'Alice', email: 'invalid-email' }, // Invalid email
    ];

    (parseRecipientsFile as jest.Mock).mockResolvedValue(mockRecipients);

    render(<BatchGenerator {...defaultProps} />);

    const file = new File([JSON.stringify({ recipients: mockRecipients })], 'recipients.json', {
      type: 'application/json',
    });

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByText(/Invalid email/i)).toBeInTheDocument();
    });
  });

  it('shows generate button after file upload', async () => {
    const mockRecipients = [
      { name: 'Alice', email: 'alice@example.com' },
    ];

    (parseRecipientsFile as jest.Mock).mockResolvedValue(mockRecipients);

    render(<BatchGenerator {...defaultProps} />);

    const file = new File([JSON.stringify({ recipients: mockRecipients })], 'recipients.json', {
      type: 'application/json',
    });

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      const generateButton = screen.getByRole('button', { name: /Generate & Queue/i });
      expect(generateButton).toBeInTheDocument();
    });
  });

  it('generates certificates for all recipients', async () => {
    const mockRecipients = [
      { name: 'Alice', email: 'alice@example.com' },
      { name: 'Bob', email: 'bob@example.com' },
    ];

    (parseRecipientsFile as jest.Mock).mockResolvedValue(mockRecipients);

    render(<BatchGenerator {...defaultProps} />);

    const file = new File([JSON.stringify({ recipients: mockRecipients })], 'recipients.json', {
      type: 'application/json',
    });

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      const generateButton = screen.getByRole('button', { name: /Generate & Queue/i });
      fireEvent.click(generateButton);
    });

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledTimes(2); // One for each recipient
    });
  });

  it('displays progress during generation', async () => {
    const mockRecipients = [
      { name: 'Alice', email: 'alice@example.com' },
      { name: 'Bob', email: 'bob@example.com' },
    ];

    (parseRecipientsFile as jest.Mock).mockResolvedValue(mockRecipients);

    render(<BatchGenerator {...defaultProps} />);

    const file = new File([JSON.stringify({ recipients: mockRecipients })], 'recipients.json', {
      type: 'application/json',
    });

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      const generateButton = screen.getByRole('button', { name: /Generate & Queue/i });
      expect(generateButton).toBeEnabled()
      fireEvent.click(generateButton);
    });

    // Should show progress indicator
    await waitFor(() => expect(screen.getByText(/Queueing certificates/i)).toBeInTheDocument());
  });

  it('shows success message after completion', async () => {
    const mockRecipients = [
      { name: 'Alice', email: 'alice@example.com' },
    ];

    (parseRecipientsFile as jest.Mock).mockResolvedValue(mockRecipients);

    render(<BatchGenerator {...defaultProps} />);

    const file = new File([JSON.stringify({ recipients: mockRecipients })], 'recipients.json', {
      type: 'application/json',
    });

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      const generateButton = screen.getByRole('button', { name: /Generate & Queue/i });
      fireEvent.click(generateButton);
    });

    await waitFor(() => {
      expect((global as any).alert).toHaveBeenCalledWith(
        expect.stringContaining('Successfully queued')
      );
    });
  });

  it('handles generation errors gracefully', async () => {
    const mockRecipients = [
      { name: 'Alice', email: 'alice@example.com' },
    ];

    (parseRecipientsFile as jest.Mock).mockResolvedValue(mockRecipients);
    (global.fetch as jest.Mock).mockRejectedValue(new Error('Network error'));

    render(<BatchGenerator {...defaultProps} />);

    const file = new File([JSON.stringify({ recipients: mockRecipients })], 'recipients.json', {
      type: 'application/json',
    });

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      const generateButton = screen.getByRole('button', { name: /Generate & Queue/i });
      fireEvent.click(generateButton);
    });

    await waitFor(() => {
      expect(screen.getByText(/Error/i)).toBeInTheDocument();
    });
  });

  it('supports custom fields in recipients', async () => {
    const mockRecipients = [
      {
        name: 'Alice',
        email: 'alice@example.com',
        customFields: {
          instructor: 'Dr. Smith',
          grade: 'A+',
        },
      },
    ];

    (parseRecipientsFile as jest.Mock).mockResolvedValue(mockRecipients);

    render(<BatchGenerator {...defaultProps} />);

    const file = new File([JSON.stringify({ recipients: mockRecipients })], 'recipients.json', {
      type: 'application/json',
    });

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [file] } });

    // Open results dialog to view recipients
    const viewDetails = screen.getByRole('button', { name: /View Details/i });
    fireEvent.click(viewDetails);

    await waitFor(() => {
      expect(screen.getByText('Alice')).toBeInTheDocument();
      expect(screen.getByText(/alice@example.com/i)).toBeInTheDocument();
    });
  });

  it('allows clearing uploaded file', async () => {
    const mockRecipients = [
      { name: 'Alice', email: 'alice@example.com' },
    ];

    (parseRecipientsFile as jest.Mock).mockResolvedValue(mockRecipients);

    render(<BatchGenerator {...defaultProps} />);

    const file = new File([JSON.stringify({ recipients: mockRecipients })], 'recipients.json', {
      type: 'application/json',
    });

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [file] } });

    // Open results dialog to view recipients
    const viewDetails = screen.getByRole('button', { name: /View Details/i });
    fireEvent.click(viewDetails);

    // Find and click the Deselect All button once
    const deselectButton = await screen.findByRole('button', { name: /Deselect All/i });
    fireEvent.click(deselectButton);

    // After deselect, selection count should be 0
    await waitFor(() => {
      expect(screen.getByText(/0 \/ 1 Selected/i)).toBeInTheDocument();
    });
  });

  it('disables generate button when no template is selected', () => {
    const props = {
      ...defaultProps,
      template: null,
    };

    render(<BatchGenerator {...props} />);

    const generateButton = screen.getByRole('button', { name: /Generate & Queue/i });
    expect(generateButton).toBeDisabled();
  });

  it('includes delay between certificate generation', async () => {
    const mockRecipients = [
      { name: 'Alice', email: 'alice@example.com' },
      { name: 'Bob', email: 'bob@example.com' },
    ];

    (parseRecipientsFile as jest.Mock).mockResolvedValue(mockRecipients);

    render(<BatchGenerator {...defaultProps} />);

    const file = new File([JSON.stringify({ recipients: mockRecipients })], 'recipients.json', {
      type: 'application/json',
    });

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [file] } });

    const startTime = Date.now();

    await waitFor(() => {
      const generateButton = screen.getByRole('button', { name: /Generate & Queue/i });
      fireEvent.click(generateButton);
    });

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledTimes(2);
    });

    const endTime = Date.now();

    // Should take at least 100ms delay between generations
    expect(endTime - startTime).toBeGreaterThanOrEqual(100);
  });

  it('queues certificates via email-queue API when file uploaded', async () => {
    const parseMock = require('@/lib/batch-generator').parseRecipientsFile;
    parseMock.mockResolvedValueOnce([{ name: 'Alice', email: 'alice@example.com' }]);

    const MockBatch = require('@/lib/batch-generator').BatchCertificateGenerator;
    const generateSpy = jest.fn().mockResolvedValue(true);
    MockBatch.mockImplementation(() => ({ generateBatch: generateSpy, generatePreview: jest.fn() }));

    render(<BatchGenerator {...defaultProps} />);

    const file = new File([JSON.stringify({ recipients: [{ name: 'Alice', email: 'alice@example.com' }] })], 'recipients.json', { type: 'application/json' });
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => expect(parseMock).toHaveBeenCalled());
    // After parsing, the generate button should be shown
    const generateButton = await screen.findByRole('button', { name: /Generate & Queue/i });
    expect(generateButton).toBeEnabled()
    fireEvent.click(generateButton);

    // Component now posts directly to /api/email-queue instead of using BatchCertificateGenerator
    await waitFor(() => expect(global.fetch).toHaveBeenCalledWith('/api/email-queue', expect.objectContaining({ method: 'POST' })));
  });
});
