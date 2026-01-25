"use client";

import { useRef, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import SendCertificateButton from "./send-certificate-button";
import AddToQueueDialog from "./add-to-queue-dialog";
import ContextMenu from "./context-menu";
import { Plus } from "lucide-react";
import {
  CertificateTemplate,
  TextElement,
  ImageElement,
} from "@/types/certificates";

interface CertificateCanvasProps {
  template: CertificateTemplate;
  textElements: TextElement[];
  imageElements: ImageElement[];
  selectedElement: string | null;
  onSelectElement: (id: string, type: "text" | "image") => void;
  onUpdateTextElement: (id: string, updates: Partial<TextElement>) => void;
  onUpdateImageElement: (id: string, updates: Partial<ImageElement>) => void;
  onAddTextElement?: (element: TextElement) => void;
  onAddImageElement?: (element: ImageElement) => void;
  onDeleteElement?: () => void;
  onBringToFront?: () => void;
  onSendToBack?: () => void;
  onBringForward?: () => void;
  onSendBackward?: () => void;
  // Multi-select props
  selectedElements?: Array<{id: string, type: "text" | "image"}>;
  isMultiSelectMode?: boolean;
  onElementClick?: (id: string, type: "text" | "image", shiftKey: boolean) => void;
  onClearSelection?: () => void;
}

function DraggableElement({
  id,
  position,
  onDrag,
  onDragEnd,
  onSelect,
  isSelected,
  onContextMenu,
  children,
}: {
  id?: string;
  position: { x: number; y: number };
  onDrag: (x: number, y: number) => void;
  onDragEnd?: () => void;
  onSelect: (shiftKey: boolean) => void;
  isSelected?: boolean;
  onContextMenu?: (e: React.MouseEvent) => void;
  children: React.ReactNode;
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const handleMouseDown = (e: React.MouseEvent) => {
    // If user is panning (Ctrl key), do not start dragging this element
    if (e.ctrlKey) return;
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
    setDragStart({
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    });
    onSelect(e.shiftKey);
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onSelect(false); // Select element on right-click (no shift)
    if (onContextMenu) {
      onContextMenu(e);
    }
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        const newX = e.clientX - dragStart.x;
        const newY = e.clientY - dragStart.y;
        onDrag(Math.max(0, newX), Math.max(0, newY));
      }
    };

    const handleMouseUp = () => {
      if (isDragging && onDragEnd) {
        onDragEnd();
      }
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, dragStart, onDrag, onDragEnd]);

  return (
    <div
      onMouseDown={handleMouseDown}
      onClick={(e) => { e.stopPropagation(); onSelect((e as React.MouseEvent).shiftKey); }}
      onContextMenu={handleContextMenu}
      style={{
        position: "absolute",
        left: `${position.x}px`,
        top: `${position.y}px`,
        cursor: isDragging ? "grabbing" : "grab",
        userSelect: "none",
      }}
    >
      {children}
    </div>
  );
}

export default function CertificateCanvas({
  template,
  textElements,
  imageElements,
  selectedElement,
  onSelectElement,
  onUpdateTextElement,
  onUpdateImageElement,
  onAddTextElement,
  onAddImageElement,
  onDeleteElement,
  onBringToFront,
  onSendToBack,
  onBringForward,
  onSendBackward,
  selectedElements = [],
  isMultiSelectMode = false,
  onElementClick,
  showGrid: propShowGrid,
  showCenterGuides: propShowCenterGuides,
  scale: propScale,
}: CertificateCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const displayRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(propScale ?? 1);
  const [localSelectedElement, setLocalSelectedElement] = useState<string | null>(selectedElement);

  useEffect(() => {
    setLocalSelectedElement(selectedElement);
  }, [selectedElement]);
  const [userScale, setUserScale] = useState(1);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isQueueDialogOpen, setIsQueueDialogOpen] = useState(false);
  const [queueCertImage, setQueueCertImage] = useState<string>("");
  const [showGrid, setShowGrid] = useState(propShowGrid ?? false);
  const [showCenterGuides, setShowCenterGuides] = useState(propShowCenterGuides ?? true);
  const [copiedElement, setCopiedElement] = useState<{ type: "text" | "image", data: TextElement | ImageElement } | null>(null);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  
  // Smart Alignment & Snapping (Phase 3)
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [showAlignmentGuides, setShowAlignmentGuides] = useState(true);
  const [alignmentGuides, setAlignmentGuides] = useState<{
    vertical: number[];
    horizontal: number[];
  }>({ vertical: [], horizontal: [] });
  const gridSize = 10; // Snap grid size in pixels
  const alignmentThreshold = 5; // Pixels threshold for showing alignment guides

  // Snap to grid function
  const snapToGridValue = (value: number): number => {
    if (!snapToGrid) return value;
    return Math.round(value / gridSize) * gridSize;
  };

  // Detect alignment with other elements
  const detectAlignments = (
    currentId: string,
    currentX: number,
    currentY: number,
    currentWidth: number,
    currentHeight: number
  ): { vertical: number[]; horizontal: number[] } => {
    if (!showAlignmentGuides) {
      return { vertical: [], horizontal: [] };
    }

    const guides = { vertical: [] as number[], horizontal: [] as number[] };
    const threshold = alignmentThreshold;

    // Template center lines
    const templateCenterX = (template.width || 800) / 2;
    const templateCenterY = (template.height || 600) / 2;

    // Current element bounds
    const currentCenterX = currentX + currentWidth / 2;
    const currentCenterY = currentY + currentHeight / 2;
    const currentRight = currentX + currentWidth;
    const currentBottom = currentY + currentHeight;

    // Check alignment with template center
    if (Math.abs(currentCenterX - templateCenterX) < threshold) {
      guides.vertical.push(templateCenterX);
    }
    if (Math.abs(currentCenterY - templateCenterY) < threshold) {
      guides.horizontal.push(templateCenterY);
    }

    // Check alignment with other text elements
    textElements.forEach((el) => {
      if (el.id === currentId) return;
      
      const elWidth = 200; // Approximate width for text
      const elHeight = el.fontSize * 1.2;
      const elCenterX = el.position.x + elWidth / 2;
      const elCenterY = el.position.y + elHeight / 2;

      // Vertical alignments (left, center, right)
      if (Math.abs(currentX - el.position.x) < threshold) {
        guides.vertical.push(el.position.x);
      }
      if (Math.abs(currentCenterX - elCenterX) < threshold) {
        guides.vertical.push(elCenterX);
      }
      if (Math.abs(currentRight - (el.position.x + elWidth)) < threshold) {
        guides.vertical.push(el.position.x + elWidth);
      }

      // Horizontal alignments (top, center, bottom)
      if (Math.abs(currentY - el.position.y) < threshold) {
        guides.horizontal.push(el.position.y);
      }
      if (Math.abs(currentCenterY - elCenterY) < threshold) {
        guides.horizontal.push(elCenterY);
      }
      if (Math.abs(currentBottom - (el.position.y + elHeight)) < threshold) {
        guides.horizontal.push(el.position.y + elHeight);
      }
    });

    // Check alignment with image elements
    imageElements.forEach((el) => {
      if (el.id === currentId) return;

      const elCenterX = el.position.x + el.width / 2;
      const elCenterY = el.position.y + el.height / 2;

      // Vertical alignments
      if (Math.abs(currentX - el.position.x) < threshold) {
        guides.vertical.push(el.position.x);
      }
      if (Math.abs(currentCenterX - elCenterX) < threshold) {
        guides.vertical.push(elCenterX);
      }
      if (Math.abs(currentRight - (el.position.x + el.width)) < threshold) {
        guides.vertical.push(el.position.x + el.width);
      }

      // Horizontal alignments
      if (Math.abs(currentY - el.position.y) < threshold) {
        guides.horizontal.push(el.position.y);
      }
      if (Math.abs(currentCenterY - elCenterY) < threshold) {
        guides.horizontal.push(elCenterY);
      }
      if (Math.abs(currentBottom - (el.position.y + el.height)) < threshold) {
        guides.horizontal.push(el.position.y + el.height);
      }
    });

    // Remove duplicates
    guides.vertical = [...new Set(guides.vertical)];
    guides.horizontal = [...new Set(guides.horizontal)];

    return guides;
  };

  useEffect(() => {
    // If an explicit propScale is provided, honor it and skip auto-fitting logic
    if (typeof propScale !== 'undefined') {
      setScale(propScale);
      return;
    }

    const updateScale = () => {
      if (containerRef.current) {
        const containerWidth = containerRef.current.clientWidth - 32;
        const templateWidth = template.width || 800;
        const scaleToFit = containerWidth / templateWidth;
        setScale(Math.min(scaleToFit, 1) * userScale);
      }
    };

    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, [template.width, userScale, propScale]);

  // Copy/Paste/Cut functionality
  const handleCopy = () => {
    if (!selectedElement) return;

    const textEl = textElements.find((el) => el.id === selectedElement);
    const imageEl = imageElements.find((el) => el.id === selectedElement);

    if (textEl) {
      setCopiedElement({ type: "text", data: textEl });
    } else if (imageEl) {
      setCopiedElement({ type: "image", data: imageEl });
    }
  };

  const handleCut = () => {
    if (!selectedElement) return;

    // First copy the element
    handleCopy();

    // Then delete it
    if (onDeleteElement) {
      onDeleteElement();
    }
  };

  const handlePaste = () => {
    if (!copiedElement) return;

    const offset = 20; // Offset for pasted element

    if (copiedElement.type === "text" && onAddTextElement) {
      const originalElement = copiedElement.data as TextElement;
      const newElement: TextElement = {
        ...originalElement,
        id: `text-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        position: {
          x: Math.min(originalElement.position.x + offset, (template.width || 800) - 100),
          y: Math.min(originalElement.position.y + offset, (template.height || 600) - 50),
        },
      };
      onAddTextElement(newElement);
      onSelectElement(newElement.id, "text");
    } else if (copiedElement.type === "image" && onAddImageElement) {
      const originalElement = copiedElement.data as ImageElement;
      const newElement: ImageElement = {
        ...originalElement,
        id: `image-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        position: {
          x: Math.min(originalElement.position.x + offset, (template.width || 800) - originalElement.width),
          y: Math.min(originalElement.position.y + offset, (template.height || 600) - originalElement.height),
        },
      };
      onAddImageElement(newElement);
      onSelectElement(newElement.id, "image");
    }
  };

  // Handle Duplicate (Ctrl+D)
  const handleDuplicate = () => {
    if (!selectedElement) return;

    const textEl = textElements.find((el) => el.id === selectedElement);
    const imageEl = imageElements.find((el) => el.id === selectedElement);

    const offset = 20; // Offset for duplicated element

    if (textEl && onAddTextElement) {
      const newElement: TextElement = {
        ...textEl,
        id: `text-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        position: {
          x: Math.min(textEl.position.x + offset, (template.width || 800) - 100),
          y: Math.min(textEl.position.y + offset, (template.height || 600) - 50),
        },
      };
      onAddTextElement(newElement);
      onSelectElement(newElement.id, "text");
    } else if (imageEl && onAddImageElement) {
      const newElement: ImageElement = {
        ...imageEl,
        id: `image-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        position: {
          x: Math.min(imageEl.position.x + offset, (template.width || 800) - imageEl.width),
          y: Math.min(imageEl.position.y + offset, (template.height || 600) - imageEl.height),
        },
      };
      onAddImageElement(newElement);
      onSelectElement(newElement.id, "image");
    }
  };

  // Handle Select All (Ctrl+A)
  const handleSelectAll = () => {
    // Select the first element (text or image)
    if (textElements.length > 0) {
      onSelectElement(textElements[0].id, "text");
    } else if (imageElements.length > 0) {
      onSelectElement(imageElements[0].id, "image");
    }
  };

  // Handle Tab cycling through elements
  const handleTabCycle = (forward: boolean) => {
    const allElements = [
      ...textElements.map((el) => ({ id: el.id, type: "text" as const })),
      ...imageElements.map((el) => ({ id: el.id, type: "image" as const })),
    ];

    if (allElements.length === 0) return;

    if (!selectedElement) {
      // Select first element
      onSelectElement(allElements[0].id, allElements[0].type);
      return;
    }

    const currentIndex = allElements.findIndex((el) => el.id === selectedElement);
    if (currentIndex === -1) {
      onSelectElement(allElements[0].id, allElements[0].type);
      return;
    }

    let nextIndex;
    if (forward) {
      nextIndex = (currentIndex + 1) % allElements.length;
    } else {
      nextIndex = currentIndex - 1;
      if (nextIndex < 0) nextIndex = allElements.length - 1;
    }

    onSelectElement(allElements[nextIndex].id, allElements[nextIndex].type);
  };

  // Keyboard navigation for selected elements
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Check if user is typing in an input field
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") {
        return;
      }

      // Handle Tab - Cycle through elements
      if (e.key === "Tab") {
        e.preventDefault();
        handleTabCycle(!e.shiftKey);
        return;
      }

      // Handle Delete - Remove selected element
      if (e.key === "Delete" && selectedElement && onDeleteElement) {
        e.preventDefault();
        onDeleteElement();
        return;
      }

      // Handle Escape - Deselect
      if (e.key === "Escape" && selectedElement) {
        e.preventDefault();
        onSelectElement("", "text");
        return;
      }

      // Handle Duplicate (Ctrl+D)
      if ((e.ctrlKey || e.metaKey) && e.key === "d") {
        e.preventDefault();
        handleDuplicate();
        return;
      }

      // Handle Select All (Ctrl+A)
      if ((e.ctrlKey || e.metaKey) && e.key === "a") {
        e.preventDefault();
        handleSelectAll();
        return;
      }

      // Handle Copy (Ctrl+C)
      if ((e.ctrlKey || e.metaKey) && e.key === "c" && selectedElement) {
        e.preventDefault();
        handleCopy();
        return;
      }

      // Handle Cut (Ctrl+X)
      if ((e.ctrlKey || e.metaKey) && e.key === "x" && selectedElement) {
        e.preventDefault();
        handleCut();
        return;
      }

      // Handle Paste (Ctrl+V)
      if ((e.ctrlKey || e.metaKey) && e.key === "v") {
        e.preventDefault();
        handlePaste();
        return;
      }

      if (!selectedElement) return;

      // Determine movement amount (1px normal, 10px with Shift)
      const moveAmount = e.shiftKey ? 10 : 1;
      let handled = false;

      // Find the selected element (text or image)
      const selectedText = textElements.find((el) => el.id === selectedElement);
      const selectedImage = imageElements.find((el) => el.id === selectedElement);

      if (selectedText) {
        const currentPos = selectedText.position;
        let newX = currentPos.x;
        let newY = currentPos.y;

        switch (e.key) {
          case "ArrowLeft":
            newX = Math.max(0, currentPos.x - moveAmount);
            handled = true;
            break;
          case "ArrowRight":
            newX = Math.min((template.width || 800), currentPos.x + moveAmount);
            handled = true;
            break;
          case "ArrowUp":
            newY = Math.max(0, currentPos.y - moveAmount);
            handled = true;
            break;
          case "ArrowDown":
            newY = Math.min((template.height || 600), currentPos.y + moveAmount);
            handled = true;
            break;
        }

        if (handled) {
          e.preventDefault();
          onUpdateTextElement(selectedElement, { position: { x: newX, y: newY } });
        }
      } else if (selectedImage) {
        const currentPos = selectedImage.position;
        let newX = currentPos.x;
        let newY = currentPos.y;

        switch (e.key) {
          case "ArrowLeft":
            newX = Math.max(0, currentPos.x - moveAmount);
            handled = true;
            break;
          case "ArrowRight":
            newX = Math.min((template.width || 800) - selectedImage.width, currentPos.x + moveAmount);
            handled = true;
            break;
          case "ArrowUp":
            newY = Math.max(0, currentPos.y - moveAmount);
            handled = true;
            break;
          case "ArrowDown":
            newY = Math.min((template.height || 600) - selectedImage.height, currentPos.y + moveAmount);
            handled = true;
            break;
        }

        if (handled) {
          e.preventDefault();
          onUpdateImageElement(selectedElement, { position: { x: newX, y: newY } });
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedElement, textElements, imageElements, template.width, template.height, onUpdateTextElement, onUpdateImageElement, copiedElement, onAddTextElement, onAddImageElement, onSelectElement, onDeleteElement]);

  const handleZoomIn = () => {
    setUserScale(prev => Math.min(prev + 0.1, 2));
  };

  const handleZoomOut = () => {
    setUserScale(prev => Math.max(prev - 0.1, 0.3));
  };

  const handleResetZoom = () => {
    setUserScale(1);
  };

  // Canvas panning handlers
  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      setIsPanning(true);
      setPanStart({
        x: e.clientX - panOffset.x,
        y: e.clientY - panOffset.y,
      });
    }
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isPanning) {
        setPanOffset({
          x: e.clientX - panStart.x,
          y: e.clientY - panStart.y,
        });
      }
    };

    const handleMouseUp = () => {
      setIsPanning(false);
    };

    if (isPanning) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isPanning, panStart]);

  const handleResetPan = () => {
    setPanOffset({ x: 0, y: 0 });
  };

  const loadImage = (src: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  };

  // ADD THIS NEW FUNCTION - Generates certificate and returns base64
  const generateCertificateImage = async (): Promise<string> => {
    if (!canvasRef.current) {
      throw new Error("Canvas not ready");
    }

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Cannot get canvas context");

    const templateWidth = template.width || 800;
    const templateHeight = template.height || 600;

    canvas.width = templateWidth;
    canvas.height = templateHeight;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw background
    const templateImg = await loadImage(template.backgroundImage);
    ctx.drawImage(templateImg, 0, 0, templateWidth, templateHeight);

    // Draw images
    for (const element of imageElements) {
      const img = await loadImage(element.src);
      ctx.drawImage(
        img,
        element.position.x,
        element.position.y,
        element.width,
        element.height
      );
    }

    // Draw text
    textElements.forEach((element) => {
      ctx.font = `${element.fontStyle} ${element.fontWeight} ${element.fontSize}px ${element.fontFamily}`;
      ctx.fillStyle = element.color;
      ctx.textBaseline = "top";

      const lines = element.text.split("\n");

      lines.forEach((line, index) => {
        const y = element.position.y + index * element.fontSize * 1.2;
        const metrics = ctx.measureText(line);
        const textWidth = metrics.width;

        const maxWidth = element.maxWidth || (template.width || 800) * 0.8;
        const x = element.position.x;

        if (element.textAlign === "center") {
          ctx.textAlign = "center";

          if (textWidth > maxWidth) {
            ctx.save();
            const scale = maxWidth / textWidth;
            ctx.translate(x, y);
            ctx.scale(scale, 1);
            ctx.fillText(line, 0, 0);
            ctx.restore();
          } else {
            ctx.fillText(line, x, y);
          }
        } else if (element.textAlign === "left") {
          ctx.textAlign = "left";
          ctx.fillText(line, x, y);
        } else if (element.textAlign === "right") {
          ctx.textAlign = "right";
          ctx.fillText(line, x, y);
        }
      });
    });

    // Return as base64
    return canvas.toDataURL("image/png");
  };

  // UPDATE: handleDownload to use the new function
  const handleDownload = async () => {
    if (!canvasRef.current) {
      alert("Canvas not ready");
      return;
    }

    setIsDownloading(true);

    try {
      const base64Image = await generateCertificateImage();

      // Convert base64 to blob
      const byteString = atob(base64Image.split(",")[1]);
      const mimeString = base64Image.split(",")[0].split(":")[1].split(";")[0];
      const ab = new ArrayBuffer(byteString.length);
      const ia = new Uint8Array(ab);
      for (let i = 0; i < byteString.length; i++) {
        ia[i] = byteString.charCodeAt(i);
      }
      const blob = new Blob([ab], { type: mimeString });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.download = `certificate-${Date.now()}.png`;
      link.href = url;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 100);
    } catch (error) {
      console.error("Download error:", error);
      alert(
        `Failed to download: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    } finally {
      setIsDownloading(false);
    }
  };

  // ADD THIS: Get recipient name from text elements
  const recipientName =
    textElements.find((el) => el.text.trim())?.text || "Recipient";

  // ADD THIS FUNCTION - Handle Add to Queue
  const handleAddToQueue = async () => {
    try {
      const imageData = await generateCertificateImage();
      setQueueCertImage(imageData);
      setIsQueueDialogOpen(true);
    } catch (error) {
      console.error("Failed to generate certificate:", error);
      alert("Failed to generate certificate. Please try again.");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      {/* Canvas Header with Zoom Controls */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.5rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <h2 style={{ fontSize: "1.125rem", fontWeight: 600, margin: 0 }}>Canvas</h2>
          
          {/* Guide Toggles */}
          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
            <Button
              onClick={() => setShowCenterGuides(!showCenterGuides)}
              size="sm"
              variant={showCenterGuides ? "default" : "outline"}
              className="h-7 px-2 text-xs"
              title="Toggle Center Guides"
            >
              {showCenterGuides ? "✓" : ""} Guides
            </Button>
            <Button
              onClick={() => setShowGrid(!showGrid)}
              size="sm"
              variant={showGrid ? "default" : "outline"}
              className="h-7 px-2 text-xs"
              title="Toggle Grid"
            >
              {showGrid ? "✓" : ""} Grid
            </Button>
            <Button
              onClick={() => setSnapToGrid(!snapToGrid)}
              size="sm"
              variant={snapToGrid ? "default" : "outline"}
              className="h-7 px-2 text-xs"
              title="Toggle Snap to Grid (10px)"
            >
              {snapToGrid ? "✓" : ""} Snap
            </Button>
            <Button
              onClick={() => setShowAlignmentGuides(!showAlignmentGuides)}
              size="sm"
              variant={showAlignmentGuides ? "default" : "outline"}
              className="h-7 px-2 text-xs"
              title="Toggle Smart Alignment Guides"
            >
              {showAlignmentGuides ? "✓" : ""} Align
            </Button>
          </div>
          
          {/* Zoom Controls */}
          <div style={{ display: "flex", gap: "0.25rem", alignItems: "center", border: "1px solid #e5e7eb", borderRadius: "0.375rem", padding: "0.25rem" }}>
            <Button
              onClick={handleZoomOut}
              size="sm"
              variant="ghost"
              className="h-7 w-7 p-0"
              title="Zoom Out"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"/>
                <path d="M21 21l-4.35-4.35"/>
                <line x1="8" y1="11" x2="14" y2="11"/>
              </svg>
            </Button>
            <span style={{ fontSize: "0.75rem", fontWeight: 500, minWidth: "3rem", textAlign: "center" }}>
              {Math.round(userScale * 100)}%
            </span>
            <Button
              onClick={handleZoomIn}
              size="sm"
              variant="ghost"
              className="h-7 w-7 p-0"
              title="Zoom In"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"/>
                <path d="M21 21l-4.35-4.35"/>
                <line x1="11" y1="8" x2="11" y2="14"/>
                <line x1="8" y1="11" x2="14" y2="11"/>
              </svg>
            </Button>
            <Button
              onClick={handleResetZoom}
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-xs"
              title="Reset Zoom"
            >
              Reset
            </Button>
          </div>
          
          {/* Pan Reset Button */}
          {(panOffset.x !== 0 || panOffset.y !== 0) && (
            <Button
              onClick={handleResetPan}
              size="sm"
              variant="outline"
              className="h-7 px-2 text-xs border-blue-500 text-blue-600 hover:bg-blue-50"
              title="Reset Pan Position"
            >
              Center View
            </Button>
          )}
        </div>

        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
          {copiedElement && (
            <span style={{ fontSize: "0.75rem", color: "#10b981", backgroundColor: "#d1fae5", padding: "0.25rem 0.5rem", borderRadius: "0.25rem", fontWeight: 500, border: "1px solid #10b981" }}>
              Copied: {copiedElement.type}
            </span>
          )}
          <Button
            onClick={handleAddToQueue}
            disabled={isDownloading}
            size="sm"
            variant="outline"
            className="border-green-500 text-green-600 hover:bg-green-50 hover:border-green-600 hover:shadow-md transition-all dark:border-green-400 dark:text-green-400 dark:hover:bg-green-900/30 dark:hover:border-green-300"
          >
            <Plus className="w-4 h-4 sm:mr-2" />
            <span className="hidden sm:inline">Add to Queue</span>
          </Button>

          <SendCertificateButton
            onGenerateCertificate={generateCertificateImage}
            recipientName={recipientName}
            disabled={isDownloading}
          />
          <Button 
            onClick={handleDownload} 
            disabled={isDownloading}
            size="sm"
            className="bg-primary hover:bg-primary/90 hover:shadow-md transition-all disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            {isDownloading ? "Generating..." : "Download"}
          </Button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        style={{ display: "none" }}
        width={template.width || 800}
        height={template.height || 600}
      />

      <div
        ref={containerRef}
        onMouseDown={handleCanvasMouseDown}
        style={{
          minHeight: "500px",
          maxHeight: "calc(100vh - 300px)",
          backgroundColor: "#f3f4f6",
          borderRadius: "0.5rem",
          padding: "1rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "auto",
          position: "relative",
          cursor: isPanning ? "grabbing" : "default",
        }}
      >
        {/* Panning Indicator */}
        {isPanning && (
          <div
            style={{
              position: "absolute",
              top: "1rem",
              left: "50%",
              transform: "translateX(-50%)",
              backgroundColor: "rgba(59, 130, 246, 0.95)",
              color: "white",
              padding: "0.5rem 1rem",
              borderRadius: "0.5rem",
              fontSize: "0.875rem",
              fontWeight: "600",
              zIndex: 1000,
              pointerEvents: "none",
              boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
            }}
          >
            Panning Canvas...
          </div>
        )}
        <div
          ref={displayRef}
          data-testid="certificate-canvas"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              onSelectElement(null, null);
              setLocalSelectedElement(null);
            }
          }}
          style={{
            position: "relative",
            width: `${template.width || 800}px`,
            height: `${template.height || 600}px`,
            transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${scale})`,
            transformOrigin: "center center",
            backgroundColor: "#ffffff",
            backgroundImage: template.backgroundImage
              ? `url(${template.backgroundImage})`
              : "none",
            backgroundSize: "cover",
            backgroundPosition: "center",
            boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
            transition: isPanning ? "none" : "transform 0.1s ease-out",
          }}
        >
          {/* SUBTLE CENTER GUIDES - Always visible when enabled */}
          {showGrid && (
            <svg id="grid-overlay" width="100%" height="100%" style={{ position: 'absolute', left: 0, top: 0, zIndex: 0, pointerEvents: 'none' }}>
              <rect width="100%" height="100%" fill="none" />
            </svg>
          )}
          {showCenterGuides && (
            <svg width="100%" height="100%" style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', zIndex: 0 }}>
              <line x1="0" y1={`${(template.height || 600) / 2}`} x2="100%" y2={`${(template.height || 600) / 2}`} stroke="#22c55e" strokeWidth="1" strokeOpacity="0.3" />
              <line x1={`${(template.width || 800) / 2}`} y1="0" x2={`${(template.width || 800) / 2}`} y2="100%" stroke="#22c55e" strokeWidth="1" strokeOpacity="0.3" />
            </svg>
          )}

          {/* GRID OVERLAY - Toggle-able */}
          {showGrid && (
            <svg
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                width: "100%",
                height: "100%",
                pointerEvents: "none",
                zIndex: 0,
              }}
            >
              <defs>
                <pattern
                  id="grid"
                  width="50"
                  height="50"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 50 0 L 0 0 0 50"
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.2)"
                    strokeWidth="1"
                  />
                </pattern>
                <pattern
                  id="grid-major"
                  width="200"
                  height="200"
                  patternUnits="userSpaceOnUse"
                >
                  <rect width="200" height="200" fill="url(#grid)" />
                  <path
                    d="M 200 0 L 0 0 0 200"
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.4)"
                    strokeWidth="1.5"
                  />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#grid-major)" />
            </svg>
          )}

          {/* ALIGNMENT GUIDES - Pink/Magenta lines when dragging */}
          {showAlignmentGuides && (alignmentGuides.vertical.length > 0 || alignmentGuides.horizontal.length > 0) && (
            <svg
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                pointerEvents: "none",
                zIndex: 999,
              }}
            >
              {/* Vertical alignment guides */}
              {alignmentGuides.vertical.map((x, index) => (
                <line
                  key={`v-${index}`}
                  x1={x}
                  y1={0}
                  x2={x}
                  y2={template.height || 600}
                  stroke="#ec4899"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                  style={{
                    filter: "drop-shadow(0 0 2px rgba(236, 72, 153, 0.5))",
                  }}
                />
              ))}
              
              {/* Horizontal alignment guides */}
              {alignmentGuides.horizontal.map((y, index) => (
                <line
                  key={`h-${index}`}
                  x1={0}
                  y1={y}
                  x2={template.width || 800}
                  y2={y}
                  stroke="#ec4899"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                  style={{
                    filter: "drop-shadow(0 0 2px rgba(236, 72, 153, 0.5))",
                  }}
                />
              ))}
            </svg>
          )}

          {/* MULTI-SELECT BOUNDING BOX */}
          {isMultiSelectMode && selectedElements.length > 1 && (() => {
            // Calculate bounding box for all selected elements
            let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

            selectedElements.forEach((el) => {
              if (el.type === "text") {
                const textEl = textElements.find((t) => t.id === el.id);
                if (textEl) {
                  const textWidth = 200;
                  const textHeight = textEl.fontSize * 1.2;
                  minX = Math.min(minX, textEl.position.x);
                  minY = Math.min(minY, textEl.position.y);
                  maxX = Math.max(maxX, textEl.position.x + textWidth);
                  maxY = Math.max(maxY, textEl.position.y + textHeight);
                }
              } else {
                const imageEl = imageElements.find((i) => i.id === el.id);
                if (imageEl) {
                  minX = Math.min(minX, imageEl.position.x);
                  minY = Math.min(minY, imageEl.position.y);
                  maxX = Math.max(maxX, imageEl.position.x + imageEl.width);
                  maxY = Math.max(maxY, imageEl.position.y + imageEl.height);
                }
              }
            });

            return (
              <div
                style={{
                  position: "absolute",
                  left: `${minX - 8}px`,
                  top: `${minY - 8}px`,
                  width: `${maxX - minX + 16}px`,
                  height: `${maxY - minY + 16}px`,
                  border: "2px dashed #8b5cf6",
                  backgroundColor: "rgba(139, 92, 246, 0.1)",
                  borderRadius: "4px",
                  pointerEvents: "none",
                  zIndex: 998,
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    top: "-26px",
                    left: "50%",
                    transform: "translateX(-50%)",
                    fontSize: "11px",
                    color: "white",
                    backgroundColor: "#8b5cf6",
                    padding: "3px 10px",
                    borderRadius: "4px",
                    whiteSpace: "nowrap",
                    fontWeight: "600",
                    boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
                  }}
                >
                  {selectedElements.length} elements selected
                </div>
              </div>
            );
          })()}

          {/* TEXT ELEMENTS - Sorted by z-index */}
          {[...textElements].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0)).map((element) => {
            const isSelected = localSelectedElement === element.id || selectedElements.some((el) => el.id === element.id && el.type === "text");
            const maxWidth = element.maxWidth || (template.width || 800) * 0.8;
            const showBox =
              element.textAlign === "center" &&
              (isSelected || element.showBoundingBox);

            return (
              <div key={element.id} data-z-index={element.zIndex || 0} data-max-width={element.maxWidth || 300} data-bounding-box={isSelected ? "true" : "false"} data-selected={isSelected ? "true" : "false"} style={{ zIndex: element.zIndex || 0, border: isSelected ? '2px solid #3b82f6' : undefined }}>
                {/* GUIDE BOX - Blue Dashed Rectangle (Text Area Boundary) */}
                {showBox && (
                  <div
                    style={{
                      position: "absolute",
                      left: `${element.position.x}px`,
                      top: `${element.position.y - 4}px`,
                      width: `${maxWidth}px`,
                      height: `${element.fontSize * 1.4}px`,
                      border: "2px dashed #93c5fd",
                      backgroundColor: "rgba(147, 197, 253, 0.1)",
                      borderRadius: "4px",
                      pointerEvents: "none",
                      zIndex: 1,
                      transform: "translateX(-50%)",
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        top: "-20px",
                        left: "50%",
                        transform: "translateX(-50%)",
                        fontSize: "10px",
                        color: "#3b82f6",
                        backgroundColor: "white",
                        padding: "2px 6px",
                        borderRadius: "3px",
                        border: "1px solid #93c5fd",
                        whiteSpace: "nowrap",
                        fontWeight: "500",
                      }}
                    >
                      Text Area: {maxWidth}px
                    </div>
                  </div>
                )}

                {/* SELECTION INDICATOR - ONLY for left/right aligned text */}
                {isSelected && element.textAlign !== "center" && (
                  <div
                    style={{
                      position: "absolute",
                      left: `${element.position.x - 4}px`,
                      top: `${element.position.y - 6}px`,
                      padding: "4px 8px",
                      backgroundColor: "rgba(59, 130, 246, 0.15)",
                      borderRadius: "4px",
                      border: "2px solid #3b82f6",
                      pointerEvents: "none",
                      zIndex: 2,
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        top: "-22px",
                        left: "0",
                        fontSize: "10px",
                        color: "white",
                        backgroundColor: "#3b82f6",
                        padding: "2px 8px",
                        borderRadius: "3px",
                        whiteSpace: "nowrap",
                        fontWeight: "600",
                      }}
                    >
                      Selected - Drag to Move
                    </div>
                  </div>
                )}

                {/* CENTER POINT - Blue Vertical Line (ONLY when center-aligned) */}
                {isSelected && element.textAlign === "center" && (
                  <div
                    style={{
                      position: "absolute",
                      left: `${element.position.x - 1}px`,
                      top: `${element.position.y - 8}px`,
                      width: "2px",
                      height: `${element.fontSize * 1.4 + 16}px`,
                      backgroundColor: "#3b82f6",
                      pointerEvents: "none",
                      zIndex: 3,
                      boxShadow: "0 0 4px rgba(59, 130, 246, 0.5)",
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        bottom: "-20px",
                        left: "50%",
                        transform: "translateX(-50%)",
                        fontSize: "10px",
                        color: "white",
                        backgroundColor: "#3b82f6",
                        padding: "2px 6px",
                        borderRadius: "3px",
                        whiteSpace: "nowrap",
                        fontWeight: "600",
                      }}
                    >
                      Center Point
                    </div>
                  </div>
                )}

                {/* ACTUAL TEXT ELEMENT */}
                <DraggableElement
                  id={element.id}
                  position={element.position}
                  onDrag={(x, y) => {
                    // Apply snap to grid
                    let snappedX = snapToGridValue(x);
                    let snappedY = snapToGridValue(y);

                    // Detect alignment guides
                    const textWidth = 200; // Approximate
                    const textHeight = element.fontSize * 1.2;
                    const guides = detectAlignments(
                      element.id,
                      snappedX,
                      snappedY,
                      textWidth,
                      textHeight
                    );

                    // Snap to alignment guides if close enough
                    if (guides.vertical.length > 0) {
                      const closestV = guides.vertical[0];
                      if (Math.abs(snappedX - closestV) < alignmentThreshold) {
                        snappedX = closestV;
                      }
                    }
                    if (guides.horizontal.length > 0) {
                      const closestH = guides.horizontal[0];
                      if (Math.abs(snappedY - closestH) < alignmentThreshold) {
                        snappedY = closestH;
                      }
                    }

                    setAlignmentGuides(guides);
                    onUpdateTextElement(element.id, { position: { x: snappedX, y: snappedY } });
                  }}
                  onDragEnd={() => setAlignmentGuides({ vertical: [], horizontal: [] })}
                  onSelect={(shiftKey) => {
                    setLocalSelectedElement(element.id);
                    if (onElementClick) {
                      onElementClick(element.id, "text", shiftKey);
                    } else {
                      onSelectElement(element.id, "text");
                    }
                  }}
                  isSelected={isSelected}
                  onContextMenu={(e) => {
                    // Right-click selects the element and opens context menu
                    setLocalSelectedElement(element.id);
                    if (onElementClick) {
                      onElementClick(element.id, "text", false);
                    } else {
                      onSelectElement(element.id, "text");
                    }
                    setContextMenu({ x: e.clientX, y: e.clientY });
                  }}
                >
                  <div
                    style={{
                      fontSize: `${element.fontSize}px`,
                      fontFamily: element.fontFamily,
                      color: element.color,
                      fontWeight: element.fontWeight,
                      fontStyle: element.fontStyle,
                      textAlign: element.textAlign,
                      userSelect: "none",
                      whiteSpace: "pre-wrap",
                      lineHeight: "1.2",
                      position: "relative",
                      zIndex: 4,
                      ...(element.textAlign === "center" && {
                        transform: "translateX(-50%)",
                      }),
                    }}
                  >
                    {element.text}
                  </div>
                </DraggableElement>
              </div>
            );
          })}

          {/* IMAGE ELEMENTS - Sorted by z-index */}
          {[...imageElements].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0)).map((element) => {
            const isSelected = localSelectedElement === element.id || selectedElements.some((el) => el.id === element.id && el.type === "image");
            return (
              <div key={element.id} data-z-index={element.zIndex || 0} data-bounding-box={isSelected ? "true" : "false"} data-selected={isSelected ? "true" : "false"} style={{ zIndex: element.zIndex || 0, border: isSelected ? '2px solid #3b82f6' : undefined }}>
                {/* SELECTION INDICATOR FOR IMAGES */}
                {isSelected && (
                  <div
                    style={{
                      position: "absolute",
                      left: `${element.position.x - 4}px`,
                      top: `${element.position.y - 4}px`,
                      width: `${element.width + 8}px`,
                      height: `${element.height + 8}px`,
                      border: "2px solid #3b82f6",
                      backgroundColor: "rgba(59, 130, 246, 0.1)",
                      borderRadius: "4px",
                      pointerEvents: "none",
                      zIndex: 1,
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        top: "-22px",
                        left: "50%",
                        transform: "translateX(-50%)",
                        fontSize: "10px",
                        color: "white",
                        backgroundColor: "#3b82f6",
                        padding: "2px 8px",
                        borderRadius: "3px",
                        whiteSpace: "nowrap",
                        fontWeight: "600",
                      }}
                    >
                      Selected Image
                    </div>
                  </div>
                )}

                <DraggableElement
                  id={element.id}
                  position={element.position}
                  onDrag={(x, y) => {
                    // Apply snap to grid
                    let snappedX = snapToGridValue(x);
                    let snappedY = snapToGridValue(y);

                    // Detect alignment guides
                    const guides = detectAlignments(
                      element.id,
                      snappedX,
                      snappedY,
                      element.width,
                      element.height
                    );

                    // Snap to alignment guides if close enough
                    if (guides.vertical.length > 0) {
                      const closestV = guides.vertical[0];
                      if (Math.abs(snappedX - closestV) < alignmentThreshold) {
                        snappedX = closestV;
                      }
                    }
                    if (guides.horizontal.length > 0) {
                      const closestH = guides.horizontal[0];
                      if (Math.abs(snappedY - closestH) < alignmentThreshold) {
                        snappedY = closestH;
                      }
                    }

                    setAlignmentGuides(guides);
                    onUpdateImageElement(element.id, { position: { x: snappedX, y: snappedY } });
                  }}
                  onDragEnd={() => setAlignmentGuides({ vertical: [], horizontal: [] })}
                  onSelect={(shiftKey) => {
                    setLocalSelectedElement(element.id);
                    if (onElementClick) {
                      onElementClick(element.id, "image", shiftKey);
                    } else {
                      onSelectElement(element.id, "image");
                    }
                  }}
                  isSelected={isSelected}
                  onContextMenu={(e) => {
                    // Right-click selects the element and opens context menu
                    setLocalSelectedElement(element.id);
                    if (onElementClick) {
                      onElementClick(element.id, "image", false);
                    } else {
                      onSelectElement(element.id, "image");
                    }
                    setContextMenu({ x: e.clientX, y: e.clientY });
                  }}
                >
                  <img
                    src={element.src}
                    alt={element.type}
                    draggable={false}
                    style={{
                      width: `${element.width}px`,
                      height: `${element.height}px`,
                      objectFit: "contain",
                      userSelect: "none",
                      pointerEvents: "none",
                    }}
                  />
                </DraggableElement>
              </div>
            );
          })}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontSize: "0.75rem",
          color: "#6b7280",
          gap: "1rem",
          flexWrap: "wrap",
        }}
      >
        <span>Click and drag elements to reposition</span>
        <span style={{ 
          display: "flex", 
          alignItems: "center", 
          gap: "0.5rem",
          backgroundColor: "#f3f4f6",
          padding: "0.25rem 0.5rem",
          borderRadius: "0.25rem",
          border: "1px solid #e5e7eb",
        }}>
          <span style={{ fontWeight: "600" }}>Arrow Keys:</span> Move 1px | <span style={{ fontWeight: "600" }}>Shift + Arrow:</span> Move 10px
        </span>
        <span>Scale: {Math.round(scale * 100)}%</span>
      </div>

      {/* UPDATED LEGEND - Clearer explanations */}
      <div
        style={{
          backgroundColor: "#f8fafc",
          borderRadius: "0.5rem",
          padding: "1rem",
          border: "1px solid #cbd5e1",
        }}
      >
        <p
          style={{
            fontSize: "0.875rem",
            fontWeight: "600",
            color: "#1e293b",
            margin: "0 0 0.5rem 0",
          }}
        >
          Visual Guide & Controls
        </p>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "0.5rem",
            fontSize: "0.75rem",
            color: "#475569",
          }}
        >
          <div>
            <span style={{ fontWeight: "600", color: "#22c55e" }}>
              Green Lines
            </span>
            <br />Canvas center guides (H & V)
          </div>
          <div>
            <span style={{ fontWeight: "600", color: "#94a3b8" }}>
              Gray Grid
            </span>
            <br />Alignment grid (toggle in header)
          </div>
          <div>
            <span style={{ fontWeight: "600", color: "#60a5fa" }}>
              Blue Dashed Box
            </span>
            <br />Text area boundary (center-aligned)
          </div>
          <div>
            <span style={{ fontWeight: "600", color: "#3b82f6" }}>
              Blue Vertical Line
            </span>
            <br />Center point (drag to move)
          </div>
          <div>
            <span style={{ fontWeight: "600", color: "#3b82f6" }}>
              Blue Solid Border
            </span>
            <br />Selected element indicator
          </div>
          <div style={{ gridColumn: "1 / -1", marginTop: "0.5rem", paddingTop: "0.5rem", borderTop: "1px solid #cbd5e1" }}>
            <span style={{ fontWeight: "600", color: "#1e293b", fontSize: "0.8rem" }}>
              Keyboard & Mouse Controls
            </span>
            <br />
            <span style={{ fontSize: "0.7rem", lineHeight: "1.5" }}>
              <strong>Arrow Keys</strong>: Move 1px | <strong>Shift + Arrows</strong>: Move 10px
              <br />
              <strong>Ctrl+C</strong>: Copy | <strong>Ctrl+X</strong>: Cut | <strong>Ctrl+V</strong>: Paste | <strong>Ctrl+D</strong>: Duplicate
              <br />
              <strong>Delete</strong>: Remove | <strong>Ctrl+A</strong>: Select All | <strong>Tab</strong>: Cycle Elements | <strong>Escape</strong>: Deselect
              <br />
              <strong>Ctrl+]</strong>: Bring Forward | <strong>Ctrl+[</strong>: Send Backward | <strong>Ctrl+Shift+]</strong>: Bring to Front | <strong>Ctrl+Shift+[</strong>: Send to Back
              <br />
              <strong>Ctrl + Drag</strong>: Pan Canvas | <strong>Ctrl+Z</strong>: Undo | <strong>Ctrl+Y</strong>: Redo | <strong>Right Click</strong>: Context Menu
              <br />
              <strong>Snap (✓)</strong>: Auto-snap to 10px grid | <strong>Align (✓)</strong>: Show pink alignment guides when dragging
            </span>
          </div>
        </div>
      </div>

      {/* ADD THIS AT THE END - Queue Dialog */}
      <AddToQueueDialog
        isOpen={isQueueDialogOpen}
        onClose={() => setIsQueueDialogOpen(false)}
        certificateImageUrl={queueCertImage}
        recipientName={recipientName}
        onSuccess={() => {
          alert("Added to queue! Go to Email Queue page to send it.");
        }}
      />

      {/* Context Menu */}
      {contextMenu && (selectedElement || localSelectedElement) && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          onClose={() => setContextMenu(null)}
          onCopy={handleCopy}
          onCut={handleCut}
          onPaste={handlePaste}
          onDelete={onDeleteElement}
          onBringToFront={onBringToFront}
          onSendToBack={onSendToBack}
          onBringForward={onBringForward}
          onSendBackward={onSendBackward}
          hasCopiedElement={!!copiedElement}
        />
      )}
    </div>
  );
}
