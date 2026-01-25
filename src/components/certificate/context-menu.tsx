"use client";

import { useEffect, useRef } from "react";
import { Copy, Scissors, Clipboard, Trash2, ChevronsUp, ChevronsDown, ChevronUp, ChevronDown } from "lucide-react";

interface ContextMenuProps {
  x: number;
  y: number;
  onClose: () => void;
  onCopy?: () => void;
  onCut?: () => void;
  onPaste?: () => void;
  onDelete?: () => void;
  onBringToFront?: () => void;
  onSendToBack?: () => void;
  onBringForward?: () => void;
  onSendBackward?: () => void;
  hasCopiedElement?: boolean;
}

// Move MenuItem outside the component
function MenuItem({
  icon: Icon,
  label,
  shortcut,
  onClick,
  disabled = false,
  testId,
}: {
  icon: any;
  label: string;
  shortcut?: string;
  onClick?: () => void;
  disabled?: boolean;
  testId?: string;
}) {
  return (
    <button
      role="menuitem"
      data-testid={testId}
      onClick={() => {
        if (!disabled && onClick) {
          onClick();
        }
      }}
      disabled={disabled}
      className={`
        w-full flex items-center justify-between px-3 py-2 text-sm
        ${
          disabled
            ? "text-gray-400 cursor-not-allowed"
            : "text-gray-700 hover:bg-blue-50 hover:text-blue-600"
        }
        transition-colors
      `}
    >
      <div className="flex items-center gap-2">
        <Icon className="w-4 h-4" />
        <span>{label}</span>
      </div>
      {shortcut && (
        <span className="text-xs text-gray-400 ml-4">{shortcut}</span>
      )}
    </button>
  );
}

export default function ContextMenu({
  x,
  y,
  onClose,
  onCopy,
  onCut,
  onPaste,
  onDelete,
  onBringToFront,
  onSendToBack,
  onBringForward,
  onSendBackward,
  hasCopiedElement,
}: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [onClose]);

  return (
    <div
      ref={menuRef}
      role="menu"
      data-testid="canvas-context-menu"
      style={{
        position: "fixed",
        left: `${x}px`,
        top: `${y}px`,
        zIndex: 9999,
      }}
      className="bg-white rounded-lg shadow-xl border border-gray-200 py-1 min-w-[200px]"
    >
      {/* Clipboard Actions */}
      {onCopy && (
        <MenuItem testId="context-menu-item-copy" icon={Copy} label="Copy" shortcut="Ctrl+C" onClick={() => { onCopy(); onClose(); }} />
      )}
      {onCut && (
        <MenuItem icon={Scissors} label="Cut" shortcut="Ctrl+X" onClick={() => { onCut(); onClose(); }} />
      )}
      {onPaste && (
        <MenuItem
          icon={Clipboard}
          label="Paste"
          shortcut="Ctrl+V"
          onClick={() => { onPaste(); onClose(); }}
          disabled={!hasCopiedElement}
        />
      )}

      {(onCopy || onCut || onPaste) && (onDelete || onBringToFront) && (
        <div className="border-t border-gray-200 my-1" />
      )}

      {/* Z-Index Actions */}
      {onBringToFront && (
        <MenuItem
          icon={ChevronsUp}
          label="Bring to Front"
          shortcut="Ctrl+Shift+]"
          onClick={() => { onBringToFront(); onClose(); }}
        />
      )}
      {onBringForward && (
        <MenuItem
          icon={ChevronUp}
          label="Bring Forward"
          shortcut="Ctrl+]"
          onClick={() => { onBringForward(); onClose(); }}
        />
      )}
      {onSendBackward && (
        <MenuItem
          icon={ChevronDown}
          label="Send Backward"
          shortcut="Ctrl+["
          onClick={() => { onSendBackward(); onClose(); }}
        />
      )}
      {onSendToBack && (
        <MenuItem
          icon={ChevronsDown}
          label="Send to Back"
          shortcut="Ctrl+Shift+["
          onClick={() => { onSendToBack(); onClose(); }}
        />
      )}

      {(onBringToFront || onSendToBack) && onDelete && (
        <div className="border-t border-gray-200 my-1" />
      )}

      {/* Delete */}
      {onDelete && (
        <MenuItem
          testId="context-menu-item-delete"
          icon={Trash2}
          label="Delete"
          shortcut="Del"
          onClick={() => { onDelete(); onClose(); }}
        />
      )}
    </div>
  );
}
