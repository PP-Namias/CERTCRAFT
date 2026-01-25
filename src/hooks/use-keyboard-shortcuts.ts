// src/hooks/use-keyboard-shortcuts.ts
"use client";

import { useEffect } from "react";

export interface KeyboardShortcut {
  key: string;
  ctrl?: boolean;
  alt?: boolean;
  shift?: boolean;
  action: () => void;
  description: string;
}

export const useKeyboardShortcuts = (shortcuts: KeyboardShortcut[]) => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      shortcuts.forEach((shortcut) => {
        const ctrlMatch = shortcut.ctrl ? event.ctrlKey || event.metaKey : !event.ctrlKey && !event.metaKey;
        const altMatch = shortcut.alt ? event.altKey : !event.altKey;
        const shiftMatch = shortcut.shift ? event.shiftKey : !event.shiftKey;
        
        if (
          event.key.toLowerCase() === shortcut.key.toLowerCase() &&
          ctrlMatch &&
          altMatch &&
          shiftMatch
        ) {
          event.preventDefault();
          shortcut.action();
        }
      });
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [shortcuts]);
};

// Predefined shortcuts
export const KEYBOARD_SHORTCUTS = {
  SAVE: { key: "s", ctrl: true, description: "Save template" },
  UNDO: { key: "z", ctrl: true, description: "Undo last action" },
  REDO: { key: "y", ctrl: true, description: "Redo last action" },
  DELETE: { key: "Delete", description: "Delete selected element" },
  ESCAPE: { key: "Escape", description: "Deselect element" },
  COPY: { key: "c", ctrl: true, description: "Copy selected element" },
  PASTE: { key: "v", ctrl: true, description: "Paste element" },
  DUPLICATE: { key: "d", ctrl: true, description: "Duplicate selected element" },
};
