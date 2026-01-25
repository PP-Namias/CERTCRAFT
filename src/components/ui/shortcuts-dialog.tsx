// src/components/ui/shortcuts-dialog.tsx
"use client";

import { useState } from "react";
import { Keyboard, X } from "lucide-react";
import { Button } from "./button";

export interface Shortcut {
  keys: string[];
  description: string;
  category: string;
}

const shortcuts: Shortcut[] = [
  // Navigation
  { keys: ["Ctrl", "S"], description: "Save template", category: "General" },
  { keys: ["Escape"], description: "Deselect element", category: "General" },
  
  // Editing
  { keys: ["Ctrl", "Z"], description: "Undo last action", category: "Editing" },
  { keys: ["Ctrl", "Y"], description: "Redo last action", category: "Editing" },
  { keys: ["Delete"], description: "Delete selected element", category: "Editing" },
  { keys: ["Ctrl", "C"], description: "Copy selected element", category: "Editing" },
  { keys: ["Ctrl", "V"], description: "Paste element", category: "Editing" },
  { keys: ["Ctrl", "D"], description: "Duplicate selected element", category: "Editing" },
  
  // Text Editing
  { keys: ["Ctrl", "B"], description: "Toggle bold", category: "Text" },
  { keys: ["Ctrl", "I"], description: "Toggle italic", category: "Text" },
];

export function ShortcutsDialog() {
  const [isOpen, setIsOpen] = useState(false);

  const categories = Array.from(new Set(shortcuts.map((s) => s.category)));

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsOpen(true)}
        className="gap-2"
      >
        <Keyboard className="w-4 h-4" />
        Shortcuts
      </Button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-neutral-900 rounded-lg shadow-2xl max-w-2xl w-full mx-4 max-h-[80vh] overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-neutral-200 dark:border-neutral-800">
              <div className="flex items-center gap-3">
                <Keyboard className="w-6 h-6 text-primary-600" />
                <h2 className="text-2xl font-bold">Keyboard Shortcuts</h2>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 overflow-y-auto max-h-[calc(80vh-88px)]">
              {categories.map((category) => (
                <div key={category} className="mb-6 last:mb-0">
                  <h3 className="text-lg font-semibold mb-3 text-primary-600 dark:text-primary-400">
                    {category}
                  </h3>
                  <div className="space-y-2">
                    {shortcuts
                      .filter((s) => s.category === category)
                      .map((shortcut, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors"
                        >
                          <span className="text-neutral-700 dark:text-neutral-300">
                            {shortcut.description}
                          </span>
                          <div className="flex items-center gap-1">
                            {shortcut.keys.map((key, keyIndex) => (
                              <span key={keyIndex} className="flex items-center gap-1">
                                <kbd className="px-2 py-1 text-xs font-semibold text-neutral-800 dark:text-neutral-200 bg-neutral-100 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded shadow-sm min-w-[2rem] text-center">
                                  {key}
                                </kbd>
                                {keyIndex < shortcut.keys.length - 1 && (
                                  <span className="text-neutral-400 text-sm">+</span>
                                )}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              ))}

              {/* Footer Tip */}
              <div className="mt-6 p-4 bg-primary-50 dark:bg-primary-900/20 rounded-lg border border-primary-200 dark:border-primary-800">
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  <span className="font-semibold text-primary-600 dark:text-primary-400">
                    💡 Pro Tip:
                  </span>{" "}
                  Most shortcuts work when editing certificates in the generator.
                  Press <kbd className="px-1.5 py-0.5 text-xs font-semibold bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded">?</kbd> to toggle this dialog.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
