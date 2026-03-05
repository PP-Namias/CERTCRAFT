"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import ProtectedRoute from "@/components/auth/protected-route";
import { useAuth } from "@/hooks/use-auth";
import CertificateCanvas from "@/components/certificate/canvas";
import TextControls from "@/components/certificate/text-controls";
import BatchGenerator from "@/components/certificate/batch-generator";
import GeneratorTour from "@/components/onboarding/generator-tour";
import SidebarNav from "@/components/layout/sidebar-nav";
import {
  TextElement,
  ImageElement,
  CertificateTemplate,
} from "@/types/certificates";
import {
  Plus,
  Image as ImageIcon,
  Upload,
  FileImage,
  LogOut,
  Layers,
  HelpCircle,
  X,
  Mail,
  Users,
  Save,
  FolderOpen,
} from "lucide-react";
import {
  saveTemplate,
  getUserTemplates,
} from "@/lib/firestore";

const CERTIFICATE_WIDTH = 1200;
const CERTIFICATE_HEIGHT = 850;

const pageVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.3 } },
};

const headerVariants = {
  hidden: { y: -20, opacity: 0 },
  visible: { y: 0, opacity: 1, transition: { duration: 0.4 } },
};

function GeneratorContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, logout } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const templateInputRef = useRef<HTMLInputElement>(null);

  const [template, setTemplate] = useState<CertificateTemplate | null>(null);
  const [textElements, setTextElements] = useState<TextElement[]>([]);
  const [imageElements, setImageElements] = useState<ImageElement[]>([]);
  const [selectedElement, setSelectedElement] = useState<string | null>(null);
  const [selectedElementType, setSelectedElementType] = useState<
    "text" | "image" | null
  >(null);
  
  // Multi-select state
  const [selectedElements, setSelectedElements] = useState<Array<{id: string, type: "text" | "image"}>>([]);
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false);
  
  const [activeTab, setActiveTab] = useState<"single" | "batch">("single");
  const [showTour, setShowTour] = useState(false);
  const [availableTemplates, setAvailableTemplates] = useState<
    CertificateTemplate[]
  >([]);
  const [loadingTemplates, setLoadingTemplates] = useState(true);
  const [showEmailTutorial, setShowEmailTutorial] = useState(false);
  const [showPropertiesPanel, setShowPropertiesPanel] = useState(false);
  
  // Firestore saved templates
  const [userTemplates, setUserTemplates] = useState<CertificateTemplate[]>([]);
  const [savingTemplate, setSavingTemplate] = useState(false);

  // Undo/Redo History
  const [history, setHistory] = useState<Array<{textElements: TextElement[], imageElements: ImageElement[]}>>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const isUndoRedoAction = useRef(false);

  useEffect(() => {
    // Load available templates
    const loadTemplates = async () => {
      try {
        const templates: CertificateTemplate[] = [];

        for (let i = 1; i <= 20; i++) {
          const templatePath = `/certificates/template${i}.png`;

          try {
            const response = await fetch(templatePath, { method: "HEAD" });

            if (response.ok) {
              templates.push({
                id: `template-${i}`,
                name: `Template ${i}`,
                backgroundImage: templatePath,
                width: CERTIFICATE_WIDTH,
                height: CERTIFICATE_HEIGHT,
              });
            } else {
              break;
            }
          } catch {
            break;
          }
        }

        setAvailableTemplates(templates);

        // Check if a template was specified in URL
        const templateParam = searchParams.get("template");
        if (templateParam) {
          const templateNumber = parseInt(templateParam);
          const selectedTemplate = templates.find(
            (t) => t.id === `template-${templateNumber}`
          );
          if (selectedTemplate) {
            setTemplate(selectedTemplate);
          }
        } else if (templates.length > 0) {
          // Default to template1 if no template specified and templates exist
          setTemplate(templates[0]);
        }
      } catch (err) {
        console.error("Error loading templates:", err);
      } finally {
        setLoadingTemplates(false);
      }
    };

    loadTemplates();

    // Check if user has seen generator tour
    const hasSeenGeneratorTour = localStorage.getItem("hasSeenGeneratorTour");
    if (!hasSeenGeneratorTour) {
      const timer = setTimeout(() => setShowTour(true), 800);
      return () => clearTimeout(timer);
    }

    // Check if user has seen email tutorial
    const hasSeenEmailTutorial = localStorage.getItem("hasSeenEmailTutorial");
    if (!hasSeenEmailTutorial && !showTour) {
      const timer = setTimeout(() => setShowEmailTutorial(true), 2000);
      return () => clearTimeout(timer);
    }
  }, [searchParams]);

  // Save to history whenever elements change (for undo/redo)
  useEffect(() => {
    if (isUndoRedoAction.current) {
      isUndoRedoAction.current = false;
      return;
    }

    // Only save if there are elements
    if (textElements.length > 0 || imageElements.length > 0) {
      const newState = { textElements: [...textElements], imageElements: [...imageElements] };
      
      // Remove any future history if we're not at the end
      const newHistory = history.slice(0, historyIndex + 1);
      newHistory.push(newState);
      
      // Limit history to last 50 states
      if (newHistory.length > 50) {
        newHistory.shift();
      } else {
        setHistoryIndex(historyIndex + 1);
      }
      
      setHistory(newHistory);
    }
  }, [textElements, imageElements]);

  // Undo/Redo keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Check if user is typing
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") {
        return;
      }

      // Escape: Clear selection
      if (e.key === "Escape") {
        e.preventDefault();
        clearSelection();
        return;
      }

      // Ctrl+A: Select all elements
      if ((e.ctrlKey || e.metaKey) && e.key === "a") {
        e.preventDefault();
        selectAll();
        return;
      }

      // Delete: Delete selected element(s)
      if (e.key === "Delete") {
        e.preventDefault();
        deleteSelectedElements();
        return;
      }

      // Z-Index Controls
      // Bring Forward: Ctrl+]
      if ((e.ctrlKey || e.metaKey) && e.key === "]") {
        e.preventDefault();
        bringForward();
        return;
      }

      // Send Backward: Ctrl+[
      if ((e.ctrlKey || e.metaKey) && e.key === "[") {
        e.preventDefault();
        sendBackward();
        return;
      }

      // Bring to Front: Ctrl+Shift+]
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "}") {
        e.preventDefault();
        bringToFront();
        return;
      }

      // Send to Back: Ctrl+Shift+[
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "{") {
        e.preventDefault();
        sendToBack();
        return;
      }

      // Undo: Ctrl+Z
      if ((e.ctrlKey || e.metaKey) && e.key === "z" && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
        return;
      }

      // Redo: Ctrl+Y or Ctrl+Shift+Z
      if (((e.ctrlKey || e.metaKey) && e.key === "y") || 
          ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "z")) {
        e.preventDefault();
        handleRedo();
        return;
      }

      // Arrow Keys: Move selected element(s)
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        
        if (isMultiSelectMode && selectedElements.length > 0) {
          // Move group
          if (e.key === "ArrowLeft") handleGroupMove(-step, 0);
          if (e.key === "ArrowRight") handleGroupMove(step, 0);
          if (e.key === "ArrowUp") handleGroupMove(0, -step);
          if (e.key === "ArrowDown") handleGroupMove(0, step);
        } else if (selectedElement && selectedElementType) {
          // Move single element (existing logic handled by canvas)
        }
        return;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [historyIndex, history, selectedElement, selectedElementType, textElements, imageElements, isMultiSelectMode, selectedElements]);

  const handleUndo = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      const state = history[newIndex];
      
      isUndoRedoAction.current = true;
      setTextElements(state.textElements);
      setImageElements(state.imageElements);
      setHistoryIndex(newIndex);
      setSelectedElement(null);
      setSelectedElementType(null);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      const state = history[newIndex];
      
      isUndoRedoAction.current = true;
      setTextElements(state.textElements);
      setImageElements(state.imageElements);
      setHistoryIndex(newIndex);
      setSelectedElement(null);
      setSelectedElementType(null);
    }
  };

  const handleTourComplete = () => {
    setShowTour(false);
    localStorage.setItem("hasSeenGeneratorTour", "true");
  };

  const handleShowTour = () => {
    setShowTour(true);
  };

  const handleEmailTutorialComplete = () => {
    setShowEmailTutorial(false);
    localStorage.setItem("hasSeenEmailTutorial", "true");
  };

  const handleShowEmailTutorial = () => {
    setShowEmailTutorial(true);
  };

  const addTextElement = () => {
    const newText: TextElement = {
      id: `text-${Date.now()}`,
      text: "New Text",
      position: { x: CERTIFICATE_WIDTH / 2, y: 100 }, // Center position
      fontSize: 24,
      fontFamily: "Arial",
      color: "#000000",
      fontWeight: "normal",
      fontStyle: "normal",
      textAlign: "center", // Always use center alignment by default
    };
    setTextElements([...textElements, newText]);
    setSelectedElement(newText.id);
    setSelectedElementType("text");
  };

  const addImageElement = (src: string) => {
    const newImage: ImageElement = {
      id: `image-${Date.now()}`,
      src,
      position: { x: 150, y: 150 },
      width: 150,
      height: 100,
      type: "signature",
    };
    setImageElements([...imageElements, newImage]);
    setSelectedElement(newImage.id);
    setSelectedElementType("image");
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const MAX_IMAGES = 5;
      if (imageElements.length >= MAX_IMAGES) {
        alert(`Maximum of ${MAX_IMAGES} images allowed`);
        e.target.value = ""; // Reset input
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const imageUrl = event.target?.result as string;
        addImageElement(imageUrl);
        e.target.value = ""; // Reset input for next upload
      };
      reader.readAsDataURL(file);
    }
  };

  const handleTemplateUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const imageUrl = event.target?.result as string;
        const newTemplate: CertificateTemplate = {
          id: "custom-" + Date.now(),
          name: "Custom",
          backgroundImage: imageUrl,
          width: CERTIFICATE_WIDTH,
          height: CERTIFICATE_HEIGHT,
        };
        setTemplate(newTemplate);
      };
      reader.readAsDataURL(file);
    }
  };

  // Firestore Template Management
  const handleSaveTemplate = async () => {
    if (!user || !template) {
      alert("Please select a template and ensure you're logged in");
      return;
    }

    if (textElements.length === 0 && imageElements.length === 0) {
      alert("Add some text or images before saving the template");
      return;
    }

    const templateName = prompt("Enter a name for this template:", "My Certificate Template");
    if (!templateName) return;

    setSavingTemplate(true);
    try {
      await saveTemplate(user.uid, {
        name: templateName,
        backgroundImage: template.backgroundImage,
        width: template.width || CERTIFICATE_WIDTH,
        height: template.height || CERTIFICATE_HEIGHT,
        textElements,
        imageElements,
        isPublic: false, // Private by default
      });

      alert(`✓ Template "${templateName}" saved successfully!`);
      
      // Refresh user templates list
      await loadUserTemplates();
    } catch (error) {
      console.error("Error saving template:", error);
      alert("× Failed to save template. Please try again.");
    } finally {
      setSavingTemplate(false);
    }
  };

  const loadUserTemplates = async () => {
    if (!user) return;

    try {
      const templates = await getUserTemplates(user.uid);
      setUserTemplates(templates);
    } catch (error) {
      console.error("Error loading user templates:", error);
    }
  };

  const handleLoadTemplate = (savedTemplate: CertificateTemplate) => {
    setTemplate({
      id: savedTemplate.id,
      name: savedTemplate.name,
      backgroundImage: savedTemplate.backgroundImage,
      width: savedTemplate.width || CERTIFICATE_WIDTH,
      height: savedTemplate.height || CERTIFICATE_HEIGHT,
    });

    if (savedTemplate.textElements) {
      setTextElements(savedTemplate.textElements);
    }
    if (savedTemplate.imageElements) {
      setImageElements(savedTemplate.imageElements);
    }

    alert(`✓ Template "${savedTemplate.name}" loaded successfully!`);
  };

  // Load user templates on mount
  useEffect(() => {
    if (user) {
      loadUserTemplates();
    }
  }, [user]);

  const updateTextElement = (id: string, updates: Partial<TextElement>) => {
    setTextElements(
      textElements.map((el) => (el.id === id ? { ...el, ...updates } : el))
    );
  };

  const updateImageElement = (id: string, updates: Partial<ImageElement>) => {
    setImageElements(
      imageElements.map((el) => (el.id === id ? { ...el, ...updates } : el))
    );
  };

  const deleteElement = () => {
    if (selectedElementType === "text") {
      setTextElements(textElements.filter((el) => el.id !== selectedElement));
    } else if (selectedElementType === "image") {
      setImageElements(imageElements.filter((el) => el.id !== selectedElement));
    }
    setSelectedElement(null);
    setSelectedElementType(null);
  };

  // Z-Index Control Functions
  const bringToFront = () => {
    if (!selectedElement || !selectedElementType) return;

    if (selectedElementType === "text") {
      const maxZ = Math.max(...textElements.map((el) => el.zIndex || 0), 0);
      setTextElements(
        textElements.map((el) =>
          el.id === selectedElement ? { ...el, zIndex: maxZ + 1 } : el
        )
      );
    } else if (selectedElementType === "image") {
      const maxZ = Math.max(...imageElements.map((el) => el.zIndex || 0), 0);
      setImageElements(
        imageElements.map((el) =>
          el.id === selectedElement ? { ...el, zIndex: maxZ + 1 } : el
        )
      );
    }
  };

  const sendToBack = () => {
    if (!selectedElement || !selectedElementType) return;

    if (selectedElementType === "text") {
      const minZ = Math.min(...textElements.map((el) => el.zIndex || 0), 0);
      setTextElements(
        textElements.map((el) =>
          el.id === selectedElement ? { ...el, zIndex: minZ - 1 } : el
        )
      );
    } else if (selectedElementType === "image") {
      const minZ = Math.min(...imageElements.map((el) => el.zIndex || 0), 0);
      setImageElements(
        imageElements.map((el) =>
          el.id === selectedElement ? { ...el, zIndex: minZ - 1 } : el
        )
      );
    }
  };

  const bringForward = () => {
    if (!selectedElement || !selectedElementType) return;

    if (selectedElementType === "text") {
      const currentZ = textElements.find((el) => el.id === selectedElement)?.zIndex || 0;
      setTextElements(
        textElements.map((el) =>
          el.id === selectedElement ? { ...el, zIndex: currentZ + 1 } : el
        )
      );
    } else if (selectedElementType === "image") {
      const currentZ = imageElements.find((el) => el.id === selectedElement)?.zIndex || 0;
      setImageElements(
        imageElements.map((el) =>
          el.id === selectedElement ? { ...el, zIndex: currentZ + 1 } : el
        )
      );
    }
  };

  const sendBackward = () => {
    if (!selectedElement || !selectedElementType) return;

    if (selectedElementType === "text") {
      const currentZ = textElements.find((el) => el.id === selectedElement)?.zIndex || 0;
      setTextElements(
        textElements.map((el) =>
          el.id === selectedElement ? { ...el, zIndex: currentZ - 1 } : el
        )
      );
    } else if (selectedElementType === "image") {
      const currentZ = imageElements.find((el) => el.id === selectedElement)?.zIndex || 0;
      setImageElements(
        imageElements.map((el) =>
          el.id === selectedElement ? { ...el, zIndex: currentZ - 1 } : el
        )
      );
    }
  };

  // Multi-Select Helper Functions
  const handleElementClick = (id: string, type: "text" | "image", shiftKey: boolean) => {
    if (shiftKey) {
      // Shift+click: Toggle element in multi-select
      setIsMultiSelectMode(true);
      
      const isAlreadySelected = selectedElements.some((el) => el.id === id && el.type === type);
      
      if (isAlreadySelected) {
        // Remove from selection
        setSelectedElements(selectedElements.filter((el) => !(el.id === id && el.type === type)));
        
        // If no elements left selected, exit multi-select mode
        if (selectedElements.length === 1) {
          setIsMultiSelectMode(false);
          setSelectedElement(null);
          setSelectedElementType(null);
        }
      } else {
        // Add to selection
        setSelectedElements([...selectedElements, { id, type }]);
        
        // Clear single selection
        setSelectedElement(null);
        setSelectedElementType(null);
      }
    } else {
      // Normal click: Single selection
      setIsMultiSelectMode(false);
      setSelectedElements([]);
      setSelectedElement(id);
      setSelectedElementType(type);
    }
  };

  const clearSelection = () => {
    setSelectedElement(null);
    setSelectedElementType(null);
    setSelectedElements([]);
    setIsMultiSelectMode(false);
  };

  const selectAll = () => {
    const allElements = [
      ...textElements.map((el) => ({ id: el.id, type: "text" as const })),
      ...imageElements.map((el) => ({ id: el.id, type: "image" as const })),
    ];
    
    if (allElements.length > 0) {
      setIsMultiSelectMode(true);
      setSelectedElements(allElements);
      setSelectedElement(null);
      setSelectedElementType(null);
    }
  };

  const deleteSelectedElements = () => {
    if (isMultiSelectMode && selectedElements.length > 0) {
      // Delete all selected elements
      const selectedTextIds = selectedElements.filter((el) => el.type === "text").map((el) => el.id);
      const selectedImageIds = selectedElements.filter((el) => el.type === "image").map((el) => el.id);
      
      setTextElements(textElements.filter((el) => !selectedTextIds.includes(el.id)));
      setImageElements(imageElements.filter((el) => !selectedImageIds.includes(el.id)));
      
      clearSelection();
    } else if (selectedElement) {
      // Delete single selected element
      deleteElement();
    }
  };

  // Group Move: Move all selected elements together
  const handleGroupMove = (deltaX: number, deltaY: number) => {
    if (!isMultiSelectMode || selectedElements.length === 0) return;

    const selectedTextIds = selectedElements.filter((el) => el.type === "text").map((el) => el.id);
    const selectedImageIds = selectedElements.filter((el) => el.type === "image").map((el) => el.id);

    // Update text elements
    setTextElements(textElements.map((el) => {
      if (selectedTextIds.includes(el.id)) {
        return {
          ...el,
          position: {
            x: Math.max(0, el.position.x + deltaX),
            y: Math.max(0, el.position.y + deltaY),
          },
        };
      }
      return el;
    }));

    // Update image elements
    setImageElements(imageElements.map((el) => {
      if (selectedImageIds.includes(el.id)) {
        return {
          ...el,
          position: {
            x: Math.max(0, el.position.x + deltaX),
            y: Math.max(0, el.position.y + deltaY),
          },
        };
      }
      return el;
    }));
  };

  // Alignment Functions for Multi-Select
  const alignLeft = () => {
    if (!isMultiSelectMode || selectedElements.length < 2) return;

    const allPositions = selectedElements.map((el) => {
      const element = el.type === "text" 
        ? textElements.find((t) => t.id === el.id)
        : imageElements.find((i) => i.id === el.id);
      return element?.position.x || 0;
    });

    const leftmost = Math.min(...allPositions);

    const selectedTextIds = selectedElements.filter((el) => el.type === "text").map((el) => el.id);
    const selectedImageIds = selectedElements.filter((el) => el.type === "image").map((el) => el.id);

    setTextElements(textElements.map((el) =>
      selectedTextIds.includes(el.id) ? { ...el, position: { ...el.position, x: leftmost } } : el
    ));

    setImageElements(imageElements.map((el) =>
      selectedImageIds.includes(el.id) ? { ...el, position: { ...el.position, x: leftmost } } : el
    ));
  };

  const alignRight = () => {
    if (!isMultiSelectMode || selectedElements.length < 2) return;

    const allRightEdges = selectedElements.map((el) => {
      if (el.type === "text") {
        const element = textElements.find((t) => t.id === el.id);
        return (element?.position.x || 0) + 200; // Approximate text width
      } else {
        const element = imageElements.find((i) => i.id === el.id);
        return (element?.position.x || 0) + (element?.width || 0);
      }
    });

    const rightmost = Math.max(...allRightEdges);

    const selectedTextIds = selectedElements.filter((el) => el.type === "text").map((el) => el.id);
    const selectedImageIds = selectedElements.filter((el) => el.type === "image").map((el) => el.id);

    setTextElements(textElements.map((el) =>
      selectedTextIds.includes(el.id) ? { ...el, position: { ...el.position, x: rightmost - 200 } } : el
    ));

    setImageElements(imageElements.map((el) =>
      selectedImageIds.includes(el.id) ? { ...el, position: { ...el.position, x: rightmost - (el.width || 0) } } : el
    ));
  };

  const alignTop = () => {
    if (!isMultiSelectMode || selectedElements.length < 2) return;

    const allPositions = selectedElements.map((el) => {
      const element = el.type === "text" 
        ? textElements.find((t) => t.id === el.id)
        : imageElements.find((i) => i.id === el.id);
      return element?.position.y || 0;
    });

    const topmost = Math.min(...allPositions);

    const selectedTextIds = selectedElements.filter((el) => el.type === "text").map((el) => el.id);
    const selectedImageIds = selectedElements.filter((el) => el.type === "image").map((el) => el.id);

    setTextElements(textElements.map((el) =>
      selectedTextIds.includes(el.id) ? { ...el, position: { ...el.position, y: topmost } } : el
    ));

    setImageElements(imageElements.map((el) =>
      selectedImageIds.includes(el.id) ? { ...el, position: { ...el.position, y: topmost } } : el
    ));
  };

  const alignBottom = () => {
    if (!isMultiSelectMode || selectedElements.length < 2) return;

    const allBottomEdges = selectedElements.map((el) => {
      if (el.type === "text") {
        const element = textElements.find((t) => t.id === el.id);
        const fontSize = element?.fontSize || 24;
        return (element?.position.y || 0) + fontSize * 1.2;
      } else {
        const element = imageElements.find((i) => i.id === el.id);
        return (element?.position.y || 0) + (element?.height || 0);
      }
    });

    const bottommost = Math.max(...allBottomEdges);

    const selectedTextIds = selectedElements.filter((el) => el.type === "text").map((el) => el.id);
    const selectedImageIds = selectedElements.filter((el) => el.type === "image").map((el) => el.id);

    setTextElements(textElements.map((el) => {
      if (selectedTextIds.includes(el.id)) {
        const fontSize = el.fontSize || 24;
        return { ...el, position: { ...el.position, y: bottommost - fontSize * 1.2 } };
      }
      return el;
    }));

    setImageElements(imageElements.map((el) =>
      selectedImageIds.includes(el.id) ? { ...el, position: { ...el.position, y: bottommost - (el.height || 0) } } : el
    ));
  };

  const alignCenterHorizontal = () => {
    if (!isMultiSelectMode || selectedElements.length < 2) return;

    const centerX = CERTIFICATE_WIDTH / 2;

    const selectedTextIds = selectedElements.filter((el) => el.type === "text").map((el) => el.id);
    const selectedImageIds = selectedElements.filter((el) => el.type === "image").map((el) => el.id);

    setTextElements(textElements.map((el) =>
      selectedTextIds.includes(el.id) ? { ...el, position: { ...el.position, x: centerX - 100 } } : el
    ));

    setImageElements(imageElements.map((el) =>
      selectedImageIds.includes(el.id) ? { ...el, position: { ...el.position, x: centerX - (el.width || 0) / 2 } } : el
    ));
  };

  const alignCenterVertical = () => {
    if (!isMultiSelectMode || selectedElements.length < 2) return;

    const centerY = CERTIFICATE_HEIGHT / 2;

    const selectedTextIds = selectedElements.filter((el) => el.type === "text").map((el) => el.id);
    const selectedImageIds = selectedElements.filter((el) => el.type === "image").map((el) => el.id);

    setTextElements(textElements.map((el) => {
      if (selectedTextIds.includes(el.id)) {
        const fontSize = el.fontSize || 24;
        return { ...el, position: { ...el.position, y: centerY - fontSize * 0.6 } };
      }
      return el;
    }));

    setImageElements(imageElements.map((el) =>
      selectedImageIds.includes(el.id) ? { ...el, position: { ...el.position, y: centerY - (el.height || 0) / 2 } } : el
    ));
  };

  // Distribute Spacing Functions
  const distributeHorizontal = () => {
    if (!isMultiSelectMode || selectedElements.length < 3) return;

    // Get all selected elements with positions
    const elements = selectedElements.map((el) => {
      if (el.type === "text") {
        const element = textElements.find((t) => t.id === el.id);
        return { ...el, x: element?.position.x || 0, width: 200 };
      } else {
        const element = imageElements.find((i) => i.id === el.id);
        return { ...el, x: element?.position.x || 0, width: element?.width || 0 };
      }
    });

    // Sort by x position
    elements.sort((a, b) => a.x - b.x);

    const first = elements[0];
    const last = elements[elements.length - 1];
    const totalSpace = (last.x + last.width) - first.x;
    const totalElementWidth = elements.reduce((sum, el) => sum + el.width, 0);
    const spacing = (totalSpace - totalElementWidth) / (elements.length - 1);

    // Calculate new positions
    let currentX = first.x;
    elements.forEach((el, index) => {
      if (index === 0 || index === elements.length - 1) {
        // Keep first and last elements in place
        currentX += el.width + spacing;
        return;
      }

      // Update element position
      if (el.type === "text") {
        setTextElements((prev) =>
          prev.map((t) => (t.id === el.id ? { ...t, position: { ...t.position, x: currentX } } : t))
        );
      } else {
        setImageElements((prev) =>
          prev.map((i) => (i.id === el.id ? { ...i, position: { ...i.position, x: currentX } } : i))
        );
      }

      currentX += el.width + spacing;
    });
  };

  const distributeVertical = () => {
    if (!isMultiSelectMode || selectedElements.length < 3) return;

    // Get all selected elements with positions
    const elements = selectedElements.map((el) => {
      if (el.type === "text") {
        const element = textElements.find((t) => t.id === el.id);
        const fontSize = element?.fontSize || 24;
        return { ...el, y: element?.position.y || 0, height: fontSize * 1.2 };
      } else {
        const element = imageElements.find((i) => i.id === el.id);
        return { ...el, y: element?.position.y || 0, height: element?.height || 0 };
      }
    });

    // Sort by y position
    elements.sort((a, b) => a.y - b.y);

    const first = elements[0];
    const last = elements[elements.length - 1];
    const totalSpace = (last.y + last.height) - first.y;
    const totalElementHeight = elements.reduce((sum, el) => sum + el.height, 0);
    const spacing = (totalSpace - totalElementHeight) / (elements.length - 1);

    // Calculate new positions
    let currentY = first.y;
    elements.forEach((el, index) => {
      if (index === 0 || index === elements.length - 1) {
        // Keep first and last elements in place
        currentY += el.height + spacing;
        return;
      }

      // Update element position
      if (el.type === "text") {
        setTextElements((prev) =>
          prev.map((t) => (t.id === el.id ? { ...t, position: { ...t.position, y: currentY } } : t))
        );
      } else {
        setImageElements((prev) =>
          prev.map((i) => (i.id === el.id ? { ...i, position: { ...i.position, y: currentY } } : i))
        );
      }

      currentY += el.height + spacing;
    });
  };

  // Match Size Functions
  const matchWidth = () => {
    if (!isMultiSelectMode || selectedElements.length < 2) return;

    // Get the first selected element's width as reference
    const referenceElement = selectedElements[0];
    let referenceWidth = 0;

    if (referenceElement.type === "text") {
      referenceWidth = 200; // Default text width
    } else {
      const imageEl = imageElements.find((i) => i.id === referenceElement.id);
      referenceWidth = imageEl?.width || 100;
    }

    const selectedImageIds = selectedElements.filter((el) => el.type === "image").map((el) => el.id);

    // Only update image elements (text width is fixed)
    setImageElements(imageElements.map((el) =>
      selectedImageIds.includes(el.id) ? { ...el, width: referenceWidth } : el
    ));
  };

  const matchHeight = () => {
    if (!isMultiSelectMode || selectedElements.length < 2) return;

    // Get the first selected element's height as reference
    const referenceElement = selectedElements[0];
    let referenceHeight = 0;

    if (referenceElement.type === "text") {
      const textEl = textElements.find((t) => t.id === referenceElement.id);
      const fontSize = textEl?.fontSize || 24;
      referenceHeight = fontSize * 1.2;
    } else {
      const imageEl = imageElements.find((i) => i.id === referenceElement.id);
      referenceHeight = imageEl?.height || 100;
    }

    const selectedImageIds = selectedElements.filter((el) => el.type === "image").map((el) => el.id);

    // Only update image elements (text height is based on fontSize)
    setImageElements(imageElements.map((el) =>
      selectedImageIds.includes(el.id) ? { ...el, height: referenceHeight } : el
    ));
  };

  const matchSize = () => {
    if (!isMultiSelectMode || selectedElements.length < 2) return;

    // Get the first selected element's size as reference
    const referenceElement = selectedElements[0];
    let referenceWidth = 0;
    let referenceHeight = 0;

    if (referenceElement.type === "text") {
      referenceWidth = 200; // Default text width
      const textEl = textElements.find((t) => t.id === referenceElement.id);
      const fontSize = textEl?.fontSize || 24;
      referenceHeight = fontSize * 1.2;
    } else {
      const imageEl = imageElements.find((i) => i.id === referenceElement.id);
      referenceWidth = imageEl?.width || 100;
      referenceHeight = imageEl?.height || 100;
    }

    const selectedImageIds = selectedElements.filter((el) => el.type === "image").map((el) => el.id);

    // Only update image elements
    setImageElements(imageElements.map((el) =>
      selectedImageIds.includes(el.id) ? { ...el, width: referenceWidth, height: referenceHeight } : el
    ));
  };

  const selectedTextElement = textElements.find(
    (el) => el.id === selectedElement
  );
  const selectedImageElement = imageElements.find(
    (el) => el.id === selectedElement
  );

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={pageVariants}
      style={{
        minHeight: "100vh",
        backgroundColor: "#f9fafb",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Floating Sidebar Navigation */}
      <SidebarNav />

      {/* Tour Overlay */}
      {showTour && <GeneratorTour onComplete={handleTourComplete} />}

      {/* Email Tutorial Overlay */}
      <AnimatePresence>
        {showEmailTutorial && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={handleEmailTutorialComplete}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl max-w-2xl w-full p-8 relative"
            >
              <button
                onClick={handleEmailTutorialComplete}
                className="absolute top-4 right-4 p-2 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="text-center mb-6">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: "spring" }}
                  className="w-20 h-20 bg-linear-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-4"
                >
                  <Mail className="w-10 h-10 text-white" />
                </motion.div>
                <h2 className="text-3xl font-bold mb-2">
                  Send Certificates via Email
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                  Learn how to send certificates to recipients
                </p>
              </div>

              <div className="space-y-6">
                <motion.div
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center font-bold shrink-0">
                      1
                    </div>
                    <div>
                      <h3 className="font-semibold mb-1">
                        Create Your Certificate
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Design your certificate using the canvas. Add text and
                        images.
                      </p>
                    </div>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.4 }}
                  className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 bg-green-500 text-white rounded-full flex items-center justify-center font-bold shrink-0">
                      2
                    </div>
                    <div>
                      <h3 className="font-semibold mb-1">
                        Single Email (Quick Send)
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                        Look for the <strong>"Send via Email"</strong> button in
                        the canvas area.
                      </p>
                      <ul className="text-sm text-gray-600 dark:text-gray-400 space-y-1 ml-4">
                        <li>
                          • Choose from 4 email presets (Event, KPI, Internship,
                          UMak)
                        </li>
                        <li>• Customize subject and message</li>
                        <li>• Enter recipient's email</li>
                        <li>• Click "Send Certificate" to send immediately</li>
                      </ul>
                    </div>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.5 }}
                  className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 bg-purple-500 text-white rounded-full flex items-center justify-center font-bold shrink-0">
                      3
                    </div>
                    <div>
                      <h3 className="font-semibold mb-1 flex items-center gap-2">
                        <Layers className="w-4 h-4" />
                        Batch Generation (Multiple Emails)
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                        Click the <strong>"Batch Generation"</strong> tab on the
                        right panel.
                      </p>
                      <ul className="text-sm text-gray-600 dark:text-gray-400 space-y-1 ml-4">
                        <li>
                          • Use placeholders like {`{{name}}`}, {`{{email}}`},{" "}
                          {`{{title}}`}
                        </li>
                        <li>• Upload JSON file with recipient data</li>
                        <li>• Select recipients with checkboxes</li>
                        <li>• Queue certificates for sending later</li>
                        <li>• Manage queue in Email Queue page</li>
                      </ul>
                    </div>
                  </div>
                </motion.div>
              </div>

              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.6 }}
                className="mt-6 flex gap-3"
              >
                <Button
                  onClick={() => {
                    handleEmailTutorialComplete();
                    setActiveTab("batch");
                  }}
                  className="flex-1 bg-purple-600 hover:bg-purple-700"
                >
                  <Layers className="w-4 h-4 mr-2" />
                  Try Batch Generation
                </Button>
                <Button
                  onClick={handleEmailTutorialComplete}
                  variant="outline"
                  className="flex-1"
                >
                  Got it!
                </Button>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Navigation Bar */}
      <motion.header
        initial="hidden"
        animate="visible"
        variants={headerVariants}
        style={{
          backgroundColor: "#ffffff",
          borderBottom: "1px solid #e5e7eb",
          boxShadow: "0 1px 2px 0 rgba(0, 0, 0, 0.05)",
        }}
      >
        <div
          style={{
            maxWidth: "100%",
            padding: "0.75rem 1.5rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "1rem",
          }}
        >
          {/* Left: Back + Title */}
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push("/dashboard")}
              >
                ← Back
              </Button>
            </motion.div>
            <h1 style={{ fontSize: "1.25rem", fontWeight: 700, margin: 0 }}>
              Certificate Generator
            </h1>
          </div>

          {/* Center: Quick Actions */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              flex: 1,
              justifyContent: "center",
            }}
          >
            {/* Template Selection */}
            <div
              style={{
                display: "flex",
                gap: "0.5rem",
                alignItems: "center",
                flexWrap: "wrap",
              }}
              data-tour="template-selector"
            >
              <span
                style={{
                  fontSize: "0.875rem",
                  fontWeight: 500,
                  color: "#6b7280",
                }}
              >
                Template:
              </span>
              {loadingTemplates ? (
                <span style={{ fontSize: "0.75rem", color: "#9ca3af" }}>
                  Loading...
                </span>
              ) : availableTemplates.length > 0 ? (
                <>
                  {availableTemplates.map((t, index) => (
                    <motion.div
                      key={t.id}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.05 }}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <Button
                        variant={template?.id === t.id ? "default" : "outline"}
                        size="sm"
                        onClick={() => setTemplate(t)}
                      >
                        {t.name}
                      </Button>
                    </motion.div>
                  ))}
                </>
              ) : (
                <span style={{ fontSize: "0.75rem", color: "#9ca3af" }}>
                  No templates found
                </span>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => templateInputRef.current?.click()}
              >
                <Upload className="w-4 h-4 mr-1" />
                Custom
              </Button>
              <input
                ref={templateInputRef}
                type="file"
                accept="image/*"
                onChange={handleTemplateUpload}
                style={{ display: "none" }}
              />
            </div>

            <div
              style={{
                width: "1px",
                height: "24px",
                backgroundColor: "#e5e7eb",
                margin: "0 0.5rem",
              }}
            />

            {/* Template Save/Load */}
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Button
                size="sm"
                data-testid="save-template-btn"
                variant="outline"
                onClick={handleSaveTemplate}
                disabled={!template || savingTemplate || (textElements.length === 0 && imageElements.length === 0)}
                className="hover:bg-green-50 hover:border-green-400 dark:hover:bg-green-900/30 dark:hover:border-green-500"
              >
                <Save className="w-4 h-4 mr-1" />
                {savingTemplate ? "Saving..." : "Save"}
              </Button>
            </motion.div>
            {Array.isArray(userTemplates) && userTemplates.length > 0 && (
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button
                  size="sm"
                  data-testid="my-templates-btn"
                  variant="outline"
                  onClick={() => {
                    // Show simple selection dialog
                    const templateNames = userTemplates.map((t, i) => `${i + 1}. ${t.name}`).join("\n");
                    const choice = prompt(`Select a template to load:\n\n${templateNames}\n\nEnter number (1-${userTemplates.length}):`);
                    if (choice) {
                      const index = parseInt(choice) - 1;
                      if (index >= 0 && index < userTemplates.length) {
                        handleLoadTemplate(userTemplates[index]);
                      } else {
                        alert("Invalid selection");
                      }
                    }
                  }}
                  className="hover:bg-blue-50 hover:border-blue-400 dark:hover:bg-blue-900/30 dark:hover:border-blue-500"
                >
                  <FolderOpen className="w-4 h-4 mr-1" />
                  My Templates ({userTemplates.length})
                </Button>
              </motion.div>
            )}

            <div
              style={{
                width: "1px",
                height: "24px",
                backgroundColor: "#e5e7eb",
                margin: "0 0.5rem",
              }}
            />

            {/* Add Elements */}
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Button
                size="sm"
                onClick={addTextElement}
                disabled={!template}
                data-tour="add-text-btn"
              >
                <Plus className="w-4 h-4 mr-1" />
                Add Text
              </Button>
            </motion.div>
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Button
                size="sm"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                disabled={!template || imageElements.length >= 5}
                data-tour="add-image-btn"
                className="hover:bg-blue-50 hover:border-blue-400 dark:hover:bg-blue-900/30 dark:hover:border-blue-500"
              >
                <ImageIcon className="w-4 h-4 mr-1" />
                Add Image{" "}
                {imageElements.length > 0 && `(${imageElements.length}/5)`}
              </Button>
            </motion.div>
            <input
              ref={fileInputRef}
              data-testid="template-upload-input"
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              style={{ display: "none" }}
            />
          </div>

          {/* Right: User + Logout */}
          <div
            style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}
          >
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="hidden sm:block">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleShowEmailTutorial}
                style={{ color: "#10b981" }}
              >
                <Mail className="w-4 h-4 mr-1" />
                <span className="hidden lg:inline">Email Guide</span>
              </Button>
            </motion.div>
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="hidden sm:block">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleShowTour}
                style={{ color: "#3b82f6" }}
              >
                <HelpCircle className="w-4 h-4 mr-1" />
                <span className="hidden lg:inline">Help</span>
              </Button>
            </motion.div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }} className="hidden md:flex">
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt="Profile"
                  style={{
                    width: "32px",
                    height: "32px",
                    borderRadius: "50%",
                    border: "2px solid #d1d5db",
                  }}
                />
              ) : (
                <div
                  style={{
                    width: "32px",
                    height: "32px",
                    borderRadius: "50%",
                    background: "linear-gradient(135deg, #3b82f6 0%, #9333ea 100%)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "white",
                    fontWeight: "bold",
                    fontSize: "0.875rem",
                  }}
                >
                  {user?.displayName?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
                </div>
              )}
              <span style={{ fontSize: "0.875rem", color: "#6b7280" }} className="hidden lg:inline">
                {user?.displayName || user?.email}
              </span>
            </div>
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Button variant="ghost" size="sm" onClick={logout}>
                <LogOut className="w-4 h-4 mr-1" />
                <span className="hidden sm:inline">Logout</span>
              </Button>
            </motion.div>
          </div>
        </div>
      </motion.header>

      {/* Main Content Area */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "row",
          overflow: "hidden",
          position: "relative",
        }}
        className="flex-col lg:flex-row"
      >
        {/* Canvas Area - Left Side */}
        <div
          style={{
            flex: 1,
            overflow: "auto",
            padding: "1.5rem",
            minWidth: 0,
          }}
          className="w-full lg:w-auto"
          data-tour="canvas-area"
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "0.5rem",
              boxShadow: "0 1px 3px 0 rgba(0, 0, 0, 0.1)",
              padding: "1.5rem",
              height: "100%",
            }}
          >
            {template ? (
              <div data-tour="download-btn">
                <CertificateCanvas
                  template={template}
                  textElements={textElements}
                  imageElements={imageElements}
                  selectedElement={selectedElement}
                  onSelectElement={(id, type) => {
                    setSelectedElement(id);
                    setSelectedElementType(type);
                  }}
                  onUpdateTextElement={updateTextElement}
                  onUpdateImageElement={updateImageElement}
                  onAddTextElement={(element) => {
                    setTextElements([...textElements, element]);
                    setSelectedElement(element.id);
                    setSelectedElementType("text");
                  }}
                  onAddImageElement={(element) => {
                    setImageElements([...imageElements, element]);
                    setSelectedElement(element.id);
                    setSelectedElementType("image");
                  }}
                  onDeleteElement={deleteElement}
                  onBringToFront={bringToFront}
                  onSendToBack={sendToBack}
                  onBringForward={bringForward}
                  onSendBackward={sendBackward}
                  selectedElements={selectedElements}
                  isMultiSelectMode={isMultiSelectMode}
                  onElementClick={handleElementClick}
                  onClearSelection={clearSelection}
                />
              </div>
            ) : (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  height: "100%",
                  minHeight: "500px",
                  border: "2px dashed #d1d5db",
                  borderRadius: "0.5rem",
                }}
              >
                <div style={{ textAlign: "center" }}>
                  <FileImage
                    style={{
                      width: "64px",
                      height: "64px",
                      margin: "0 auto 1rem",
                      color: "#9ca3af",
                    }}
                  />
                  <p
                    style={{
                      fontSize: "1.125rem",
                      fontWeight: 500,
                      color: "#6b7280",
                      marginBottom: "0.5rem",
                    }}
                  >
                    No template selected
                  </p>
                  <p
                    style={{
                      fontSize: "0.875rem",
                      color: "#9ca3af",
                    }}
                  >
                    Select a template from the top bar to get started
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Properties Panel - Right Side - Desktop */}
        <div
          style={{
            width: "380px",
            backgroundColor: "#ffffff",
            borderLeft: "1px solid #e5e7eb",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
          className="hidden lg:flex"
          data-tour="properties-panel"
        >
          {/* Tab Switcher */}
          <div
            style={{
              display: "flex",
              borderBottom: "1px solid #e5e7eb",
            }}
          >
            <motion.button
              whileHover={{ backgroundColor: "#f3f4f6" }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setActiveTab("single")}
              style={{
                flex: 1,
                padding: "0.75rem 1rem",
                fontSize: "0.875rem",
                fontWeight: 500,
                border: "none",
                backgroundColor: activeTab === "single" ? "#ffffff" : "#f9fafb",
                color: activeTab === "single" ? "#1f2937" : "#6b7280",
                borderBottom:
                  activeTab === "single" ? "2px solid #3b82f6" : "none",
                cursor: "pointer",
                transition: "all 0.2s",
              }}
            >
              Single Certificate
            </motion.button>
            <motion.button
              whileHover={{ backgroundColor: "#f3f4f6" }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setActiveTab("batch")}
              style={{
                flex: 1,
                padding: "0.75rem 1rem",
                fontSize: "0.875rem",
                fontWeight: 500,
                border: "none",
                backgroundColor: activeTab === "batch" ? "#ffffff" : "#f9fafb",
                color: activeTab === "batch" ? "#1f2937" : "#6b7280",
                borderBottom:
                  activeTab === "batch" ? "2px solid #3b82f6" : "none",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.5rem",
                transition: "all 0.2s",
                position: "relative",
              }}
              data-tour="batch-tab"
            >
              <Layers className="w-4 h-4" />
              Batch Generation
              {activeTab === "batch" && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1 -right-1 w-3 h-3 bg-purple-500 rounded-full"
                />
              )}
            </motion.button>
          </div>

          {/* Tab Content */}
          {activeTab === "single" ? (
            <>
              <div
                style={{
                  padding: "1rem 1.5rem",
                  borderBottom: "1px solid #e5e7eb",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <h2
                  style={{
                    fontSize: "1rem",
                    fontWeight: 600,
                    margin: 0,
                  }}
                >
                  {selectedTextElement
                    ? "Text Properties"
                    : selectedImageElement
                    ? "Image Properties"
                    : "Properties"}
                </h2>
                {(selectedTextElement || selectedImageElement) && (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={deleteElement}
                  >
                    Delete
                  </Button>
                )}
              </div>

              <div
                style={{
                  flex: 1,
                  overflowY: "auto",
                  padding: "1.5rem",
                }}
              >
                {/* MULTI-SELECT ALIGNMENT TOOLBAR */}
                {isMultiSelectMode && selectedElements.length > 1 && (
                  <div style={{ marginBottom: "1.5rem" }}>
                    <h3 style={{ fontSize: "0.875rem", fontWeight: 600, marginBottom: "0.75rem", color: "#8b5cf6" }}>
                      Multi-Select Actions ({selectedElements.length} elements)
                    </h3>
                    
                    {/* Alignment Controls */}
                    <div style={{ marginBottom: "1rem" }}>
                      <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 600, marginBottom: "0.5rem" }}>
                        Align
                      </label>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.5rem" }}>
                        <Button variant="outline" size="sm" onClick={alignLeft} title="Align Left">
                          <svg width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                            <path d="M2 2h12v2H2V2zm0 4h8v2H2V6zm0 4h10v2H2v-2z"/>
                          </svg>
                        </Button>
                        <Button variant="outline" size="sm" onClick={alignCenterHorizontal} title="Align Center Horizontal">
                          <svg width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                            <path d="M2 2h12v2H2V2zm2 4h8v2H4V6zm1 4h6v2H5v-2z"/>
                          </svg>
                        </Button>
                        <Button variant="outline" size="sm" onClick={alignRight} title="Align Right">
                          <svg width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                            <path d="M2 2h12v2H2V2zm4 4h8v2H6V6zm2 4h6v2H8v-2z"/>
                          </svg>
                        </Button>
                        <Button variant="outline" size="sm" onClick={alignTop} title="Align Top">
                          <svg width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                            <path d="M2 2h2v12H2V2zm4 0h2v8H6V2zm4 0h2v10h-2V2z"/>
                          </svg>
                        </Button>
                        <Button variant="outline" size="sm" onClick={alignCenterVertical} title="Align Center Vertical">
                          <svg width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                            <path d="M2 4h2v8H2V4zm4 2h2v4H6V6zm4 1h2v2h-2V7z"/>
                          </svg>
                        </Button>
                        <Button variant="outline" size="sm" onClick={alignBottom} title="Align Bottom">
                          <svg width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                            <path d="M2 2h2v12H2V2zm4 4h2v8H6V6zm4 2h2v8h-2V8z"/>
                          </svg>
                        </Button>
                      </div>
                    </div>

                    {/* Distribute Controls */}
                    {selectedElements.length >= 3 && (
                      <div style={{ marginBottom: "1rem" }}>
                        <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 600, marginBottom: "0.5rem" }}>
                          Distribute
                        </label>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "0.5rem" }}>
                          <Button variant="outline" size="sm" onClick={distributeHorizontal} title="Distribute Horizontally">
                            <svg width="16" height="16" fill="currentColor" viewBox="0 0 16 16" style={{ marginRight: "0.25rem" }}>
                              <path d="M2 6h2v4H2V6zm5 0h2v4H7V6zm5 0h2v4h-2V6z"/>
                            </svg>
                            Horizontal
                          </Button>
                          <Button variant="outline" size="sm" onClick={distributeVertical} title="Distribute Vertically">
                            <svg width="16" height="16" fill="currentColor" viewBox="0 0 16 16" style={{ marginRight: "0.25rem" }}>
                              <path d="M6 2h4v2H6V2zm0 5h4v2H6V7zm0 5h4v2H6v-2z"/>
                            </svg>
                            Vertical
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* Match Size Controls */}
                    <div style={{ marginBottom: "1rem" }}>
                      <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 600, marginBottom: "0.5rem" }}>
                        Match Size (First Selected)
                      </label>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.5rem" }}>
                        <Button variant="outline" size="sm" onClick={matchWidth} title="Match Width">
                          <svg width="16" height="16" fill="currentColor" viewBox="0 0 16 16" style={{ marginRight: "0.25rem" }}>
                            <path d="M2 4v8h2V4H2zm10 0v8h2V4h-2zm-8 3h8v2H4V7z"/>
                          </svg>
                          Width
                        </Button>
                        <Button variant="outline" size="sm" onClick={matchHeight} title="Match Height">
                          <svg width="16" height="16" fill="currentColor" viewBox="0 0 16 16" style={{ marginRight: "0.25rem" }}>
                            <path d="M4 2h8v2H4V2zm0 10h8v2H4v-2zm3-8v8h2V4H7z"/>
                          </svg>
                          Height
                        </Button>
                        <Button variant="outline" size="sm" onClick={matchSize} title="Match Both Width & Height">
                          <svg width="16" height="16" fill="currentColor" viewBox="0 0 16 16" style={{ marginRight: "0.25rem" }}>
                            <path d="M2 2v12h12V2H2zm2 2h8v8H4V4z"/>
                          </svg>
                          Both
                        </Button>
                      </div>
                    </div>

                    {/* Group Actions */}
                    <div>
                      <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 600, marginBottom: "0.5rem" }}>
                        Group Actions
                      </label>
                      <div style={{ display: "flex", gap: "0.5rem" }}>
                        <Button variant="outline" size="sm" onClick={clearSelection} style={{ flex: 1 }}>
                          Clear Selection
                        </Button>
                        <Button variant="destructive" size="sm" onClick={deleteSelectedElements} style={{ flex: 1 }}>
                          Delete All
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {selectedTextElement ? (
                  <TextControls
                    element={selectedTextElement}
                    onUpdate={(updates) =>
                      updateTextElement(selectedTextElement.id, updates)
                    }
                  />
                ) : selectedImageElement ? (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "1rem",
                    }}
                  >
                    <div>
                      <label
                        style={{
                          display: "block",
                          fontSize: "0.875rem",
                          fontWeight: 600,
                          marginBottom: "0.5rem",
                        }}
                      >
                        Width (px)
                      </label>
                      <input
                        type="number"
                        value={selectedImageElement.width}
                        onChange={(e) =>
                          updateImageElement(selectedImageElement.id, {
                            width: parseInt(e.target.value) || 100,
                          })
                        }
                        style={{
                          width: "100%",
                          padding: "0.5rem 0.75rem",
                          border: "2px solid #e5e7eb",
                          borderRadius: "0.5rem",
                          fontSize: "0.875rem",
                        }}
                      />
                    </div>
                    <div>
                      <label
                        style={{
                          display: "block",
                          fontSize: "0.875rem",
                          fontWeight: 600,
                          marginBottom: "0.5rem",
                        }}
                      >
                        Height (px)
                      </label>
                      <input
                        type="number"
                        value={selectedImageElement.height}
                        onChange={(e) =>
                          updateImageElement(selectedImageElement.id, {
                            height: parseInt(e.target.value) || 100,
                          })
                        }
                        style={{
                          width: "100%",
                          padding: "0.5rem 0.75rem",
                          border: "2px solid #e5e7eb",
                          borderRadius: "0.5rem",
                          fontSize: "0.875rem",
                        }}
                      />
                    </div>
                    <div
                      style={{
                        backgroundColor: "#eff6ff",
                        padding: "0.75rem",
                        borderRadius: "0.5rem",
                      }}
                    >
                      <p
                        style={{
                          fontSize: "0.75rem",
                          color: "#1e40af",
                          margin: 0,
                        }}
                      >
                        💡 <strong>Tip:</strong> Use images with transparent
                        backgrounds (PNG) for best results
                      </p>
                    </div>
                  </div>
                ) : (
                  <div
                    style={{
                      textAlign: "center",
                      padding: "3rem 1rem",
                      color: "#9ca3af",
                    }}
                  >
                    <div
                      style={{
                        width: "48px",
                        height: "48px",
                        margin: "0 auto 1rem",
                        borderRadius: "50%",
                        backgroundColor: "#f3f4f6",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <svg
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="M12 2v20M2 12h20" />
                      </svg>
                    </div>
                    <p
                      style={{
                        fontSize: "0.875rem",
                        fontWeight: 500,
                        marginBottom: "0.5rem",
                      }}
                    >
                      No element selected
                    </p>
                    <p style={{ fontSize: "0.75rem" }}>
                      Click on a text or image element in the canvas to edit its
                      properties
                    </p>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div
              style={{
                flex: 1,
                overflowY: "auto",
                padding: "1.5rem",
              }}
            >
              <BatchGenerator
                template={template}
                textElements={textElements}
                imageElements={imageElements}
              />
            </div>
          )}
        </div>

        {/* Mobile Properties Panel - Sliding Drawer */}
        <AnimatePresence>
          {showPropertiesPanel && (
            <>
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowPropertiesPanel(false)}
                style={{
                  position: "fixed",
                  inset: 0,
                  backgroundColor: "rgba(0, 0, 0, 0.5)",
                  zIndex: 40,
                }}
                className="lg:hidden"
              />
              
              {/* Drawer */}
              <motion.div
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "spring", damping: 30, stiffness: 300 }}
                style={{
                  position: "fixed",
                  right: 0,
                  top: 0,
                  bottom: 0,
                  width: "85vw",
                  maxWidth: "400px",
                  backgroundColor: "#ffffff",
                  boxShadow: "-4px 0 6px -1px rgba(0, 0, 0, 0.1)",
                  display: "flex",
                  flexDirection: "column",
                  zIndex: 50,
                }}
                className="lg:hidden"
              >
                {/* Drawer Header */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "1rem 1.5rem",
                    borderBottom: "1px solid #e5e7eb",
                  }}
                >
                  <h3 style={{ fontSize: "1.125rem", fontWeight: 600, margin: 0 }}>
                    {activeTab === "single" ? "Properties" : "Batch Generator"}
                  </h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowPropertiesPanel(false)}
                  >
                    <X className="w-5 h-5" />
                  </Button>
                </div>

                {/* Tab Switcher */}
                <div
                  style={{
                    display: "flex",
                    borderBottom: "1px solid #e5e7eb",
                  }}
                >
                  <button
                    onClick={() => setActiveTab("single")}
                    style={{
                      flex: 1,
                      padding: "0.75rem 1rem",
                      fontSize: "0.875rem",
                      fontWeight: 500,
                      border: "none",
                      backgroundColor: activeTab === "single" ? "#ffffff" : "#f9fafb",
                      color: activeTab === "single" ? "#1f2937" : "#6b7280",
                      borderBottom: activeTab === "single" ? "2px solid #3b82f6" : "none",
                      cursor: "pointer",
                    }}
                  >
                    Single Certificate
                  </button>
                  <button
                    onClick={() => setActiveTab("batch")}
                    style={{
                      flex: 1,
                      padding: "0.75rem 1rem",
                      fontSize: "0.875rem",
                      fontWeight: 500,
                      border: "none",
                      backgroundColor: activeTab === "batch" ? "#ffffff" : "#f9fafb",
                      color: activeTab === "batch" ? "#1f2937" : "#6b7280",
                      borderBottom: activeTab === "batch" ? "2px solid #3b82f6" : "none",
                      cursor: "pointer",
                    }}
                  >
                    <Users className="w-4 h-4 inline mr-1" />
                    Batch
                  </button>
                </div>

                {/* Drawer Content */}
                {activeTab === "single" ? (
                  <>
                    <div
                      style={{
                        padding: "1rem 1.5rem",
                        borderBottom: "1px solid #e5e7eb",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <h2 style={{ fontSize: "0.875rem", fontWeight: 600, margin: 0 }}>
                        {selectedTextElement
                          ? "Text Properties"
                          : selectedImageElement
                          ? "Image Properties"
                          : "Properties"}
                      </h2>
                      {(selectedTextElement || selectedImageElement) && (
                        <Button variant="destructive" size="sm" onClick={deleteElement}>
                          Delete
                        </Button>
                      )}
                    </div>
                    <div style={{ flex: 1, overflowY: "auto", padding: "1.5rem" }}>
                      {selectedTextElement ? (
                        <TextControls
                          element={selectedTextElement}
                          onUpdate={(updates) =>
                            updateTextElement(selectedTextElement.id, updates)
                          }
                        />
                      ) : selectedImageElement ? (
                        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                          <div>
                            <label
                              style={{
                                display: "block",
                                fontSize: "0.875rem",
                                fontWeight: 600,
                                marginBottom: "0.5rem",
                              }}
                            >
                              Width (px)
                            </label>
                            <input
                              type="number"
                              value={selectedImageElement.width}
                              onChange={(e) =>
                                updateImageElement(selectedImageElement.id, {
                                  width: parseInt(e.target.value) || 100,
                                })
                              }
                              style={{
                                width: "100%",
                                padding: "0.5rem 0.75rem",
                                border: "2px solid #e5e7eb",
                                borderRadius: "0.5rem",
                                fontSize: "0.875rem",
                              }}
                            />
                          </div>
                          <div>
                            <label
                              style={{
                                display: "block",
                                fontSize: "0.875rem",
                                fontWeight: 600,
                                marginBottom: "0.5rem",
                              }}
                            >
                              Height (px)
                            </label>
                            <input
                              type="number"
                              value={selectedImageElement.height}
                              onChange={(e) =>
                                updateImageElement(selectedImageElement.id, {
                                  height: parseInt(e.target.value) || 100,
                                })
                              }
                              style={{
                                width: "100%",
                                padding: "0.5rem 0.75rem",
                                border: "2px solid #e5e7eb",
                                borderRadius: "0.5rem",
                                fontSize: "0.875rem",
                              }}
                            />
                          </div>
                        </div>
                      ) : (
                        <div style={{ textAlign: "center", padding: "3rem 1rem", color: "#9ca3af" }}>
                          <p style={{ fontSize: "0.875rem" }}>
                            No element selected. Click on a text or image element to edit.
                          </p>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div style={{ flex: 1, overflowY: "auto", padding: "1.5rem" }}>
                    <BatchGenerator
                      template={template}
                      textElements={textElements}
                      imageElements={imageElements}
                    />
                  </div>
                )}
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile Floating Action Button */}
      <motion.button
        data-testid="toggle-properties"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setShowPropertiesPanel(!showPropertiesPanel)}
        style={{
          position: "fixed",
          bottom: "1.5rem",
          right: "1.5rem",
          width: "56px",
          height: "56px",
          borderRadius: "50%",
          backgroundColor: "#3b82f6",
          color: "white",
          border: "none",
          boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 30,
        }}
        className="lg:hidden"
      >
        <Layers className="w-6 h-6" />
      </motion.button>
    </motion.div>
  );
}

export default function GeneratorPage() {
  return (
    <ProtectedRoute>
      <GeneratorContent />
    </ProtectedRoute>
  );
}
