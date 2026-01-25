// src/components/certificate/__tests__/canvas.test.tsx
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import CertificateCanvas from '../canvas';
import { TextElement, ImageElement, CertificateTemplate } from '@/types/certificates';

describe('CertificateCanvas', () => {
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
      text: 'Certificate of Achievement',
      position: { x: 100, y: 100 },
      fontSize: 32,
      fontFamily: 'Arial',
      color: '#000000',
      fontWeight: 'bold',
      fontStyle: 'normal',
      textAlign: 'center',
    },
  ];

  const mockImageElements: ImageElement[] = [
    {
      id: 'image-1',
      src: 'data:image/png;base64,ABC...',
      position: { x: 50, y: 50 },
      width: 100,
      height: 100,
      type: 'logo',
    },
  ];

  const defaultProps = {
    template: mockTemplate,
    textElements: mockTextElements,
    imageElements: mockImageElements,
    selectedElement: null,
    selectedElementType: null,
    scale: 1,
    onSelectElement: jest.fn(),
    onUpdateTextElement: jest.fn(),
    onUpdateImageElement: jest.fn(),
    onDeleteElement: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders canvas with template background', () => {
    render(<CertificateCanvas {...defaultProps} />);
    
    const canvas = screen.getByTestId('certificate-canvas');
    expect(canvas).toBeInTheDocument();
  });

  it('renders all text elements', () => {
    render(<CertificateCanvas {...defaultProps} />);
    
    expect(screen.getByText('Certificate of Achievement')).toBeInTheDocument();
  });

  it('renders all image elements', () => {
    const { container } = render(<CertificateCanvas {...defaultProps} />);
    
    const images = container.querySelectorAll('img[src*="data:image/png"]');
    expect(images.length).toBeGreaterThan(0);
  });

  it('selects text element on click', () => {
    render(<CertificateCanvas {...defaultProps} />);
    
    const textElement = screen.getByText('Certificate of Achievement');
    fireEvent.click(textElement);
    
    expect(defaultProps.onSelectElement).toHaveBeenCalledWith('text-1', 'text');
  });

  it('highlights selected element with blue border', () => {
    const props = {
      ...defaultProps,
      selectedElement: 'text-1',
      selectedElementType: 'text' as const,
    };
    
    const { container } = render(<CertificateCanvas {...props} />);
    
    const selectedElement = container.querySelector('[data-selected="true"]');
    expect(selectedElement).toHaveStyle({ border: '2px solid #3b82f6' });
  });

  it('deselects element when clicking canvas background', () => {
    const props = {
      ...defaultProps,
      selectedElement: 'text-1',
    };
    
    const { container } = render(<CertificateCanvas {...props} />);
    
    const canvas = container.querySelector('[data-testid="certificate-canvas"]');
    fireEvent.click(canvas!);
    
    expect(defaultProps.onSelectElement).toHaveBeenCalledWith(null, null);
  });

  it('drags text element to new position', async () => {
    render(<CertificateCanvas {...defaultProps} />);
    
    const textElement = screen.getByText('Certificate of Achievement');
    
    fireEvent.mouseDown(textElement, { clientX: 100, clientY: 100 });
    fireEvent.mouseMove(document, { clientX: 200, clientY: 200 });
    fireEvent.mouseUp(document);
    
    await waitFor(() => {
      expect(defaultProps.onUpdateTextElement).toHaveBeenCalledWith(
        'text-1',
        expect.objectContaining({
          position: expect.objectContaining({
            x: expect.any(Number),
            y: expect.any(Number),
          }),
        })
      );
    });
  });

  it('shows grid overlay when enabled', () => {
    const props = {
      ...defaultProps,
      showGrid: true,
    };
    
    const { container } = render(<CertificateCanvas {...props} />);
    
    const grid = container.querySelector('svg#grid-overlay');
    expect(grid).toBeInTheDocument();
  });

  it('shows center guides when enabled', () => {
    const props = {
      ...defaultProps,
      showCenterGuides: true,
    };
    
    const { container } = render(<CertificateCanvas {...props} />);
    
    const centerLines = container.querySelectorAll('line[stroke="#22c55e"]');
    expect(centerLines.length).toBeGreaterThanOrEqual(2); // Horizontal + vertical
  });

  it('applies scale transformation to canvas', () => {
    const props = {
      ...defaultProps,
      scale: 1.5,
    };
    
    const { container } = render(<CertificateCanvas {...props} />);
    
    const canvasContainer = container.querySelector('[style*="scale(1.5)"]');
    expect(canvasContainer).toBeInTheDocument();
  });

  it('handles keyboard navigation for moving elements', () => {
    const props = {
      ...defaultProps,
      selectedElement: 'text-1',
      selectedElementType: 'text' as const,
    };
    
    render(<CertificateCanvas {...props} />);
    
    fireEvent.keyDown(document, { key: 'ArrowRight' });
    
    expect(defaultProps.onUpdateTextElement).toHaveBeenCalledWith(
      'text-1',
      expect.objectContaining({
        position: { x: 101, y: 100 }, // Moved 1px right
      })
    );
  });

  it('handles Shift+Arrow keys for faster movement', () => {
    const props = {
      ...defaultProps,
      selectedElement: 'text-1',
      selectedElementType: 'text' as const,
    };
    
    render(<CertificateCanvas {...props} />);
    
    fireEvent.keyDown(document, { key: 'ArrowDown', shiftKey: true });
    
    expect(defaultProps.onUpdateTextElement).toHaveBeenCalledWith(
      'text-1',
      expect.objectContaining({
        position: { x: 100, y: 110 }, // Moved 10px down
      })
    );
  });

  it('handles Delete key to remove selected element', () => {
    const props = {
      ...defaultProps,
      selectedElement: 'text-1',
      selectedElementType: 'text' as const,
    };
    
    render(<CertificateCanvas {...props} />);
    
    fireEvent.keyDown(document, { key: 'Delete' });
    
    expect(defaultProps.onDeleteElement).toHaveBeenCalled();
  });

  it('supports multi-select with Shift+Click', () => {
    const onElementClick = jest.fn();
    const props = {
      ...defaultProps,
      onElementClick,
    };
    
    render(<CertificateCanvas {...props} />);
    
    const textElement = screen.getByText('Certificate of Achievement');
    fireEvent.click(textElement, { shiftKey: true });
    
    expect(onElementClick).toHaveBeenCalledWith('text-1', 'text', true);
  });

  it('shows context menu on right click', async () => {
    render(<CertificateCanvas {...defaultProps} />);
    
    const textElement = screen.getByText('Certificate of Achievement');
    fireEvent.contextMenu(textElement);
    
    // Context menu should appear
    const menu = await screen.findByTestId('canvas-context-menu');
    expect(menu).toBeInTheDocument();

    const copyItem = within(menu).getByTestId('context-menu-item-copy');
    const deleteItem = within(menu).getByTestId('context-menu-item-delete');

    expect(copyItem).toBeInTheDocument();
    expect(deleteItem).toBeInTheDocument();
  });

  it('supports canvas panning with Ctrl+Drag', async () => {
    const { container } = render(<CertificateCanvas {...defaultProps} />);
    
    const canvas = container.querySelector('[data-testid="certificate-canvas"]')!;
    
    fireEvent.mouseDown(canvas, { clientX: 0, clientY: 0, ctrlKey: true });
    fireEvent.mouseMove(document, { clientX: 50, clientY: 50 });
    fireEvent.mouseUp(document);
    
    await waitFor(() => {
      const transformedElement = container.querySelector('[style*="translate"]');
      expect(transformedElement).toBeInTheDocument();
    });
  });

  it('prevents element dragging when panning', () => {
    render(<CertificateCanvas {...defaultProps} />);
    
    const textElement = screen.getByText('Certificate of Achievement');
    
    fireEvent.mouseDown(textElement, { clientX: 100, clientY: 100, ctrlKey: true });
    fireEvent.mouseMove(document, { clientX: 200, clientY: 200 });
    fireEvent.mouseUp(document);
    
    // Element should not move, only canvas should pan
    expect(defaultProps.onUpdateTextElement).not.toHaveBeenCalled();
  });

  it('respects maxWidth for text elements', () => {
    const textWithMaxWidth: TextElement[] = [
      {
        ...mockTextElements[0],
        maxWidth: 300,
      },
    ];
    
    const props = {
      ...defaultProps,
      textElements: textWithMaxWidth,
    };
    
    const { container } = render(<CertificateCanvas {...props} />);
    
    const textElement = container.querySelector('[data-max-width="300"]');
    expect(textElement).toBeInTheDocument();
  });

  it('shows bounding box for selected text element', () => {
    const textWithBoundingBox: TextElement[] = [
      {
        ...mockTextElements[0],
        showBoundingBox: true,
      },
    ];
    
    const props = {
      ...defaultProps,
      textElements: textWithBoundingBox,
      selectedElement: 'text-1',
      selectedElementType: 'text' as const,
    };
    
    const { container } = render(<CertificateCanvas {...props} />);
    
    const boundingBox = container.querySelector('[data-bounding-box="true"]');
    expect(boundingBox).toBeInTheDocument();
  });

  it('handles z-index layering correctly', () => {
    const elementsWithZIndex: TextElement[] = [
      { ...mockTextElements[0], id: 'text-1', zIndex: 1 },
      { ...mockTextElements[0], id: 'text-2', text: 'Behind', zIndex: 0 },
    ];
    
    const props = {
      ...defaultProps,
      textElements: elementsWithZIndex,
    };
    
    const { container } = render(<CertificateCanvas {...props} />);
    
    const elements = container.querySelectorAll('[data-z-index]');
    expect(elements[0]).toHaveAttribute('data-z-index', '0');
    expect(elements[1]).toHaveAttribute('data-z-index', '1');
  });
});
