import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { renderHook } from "@testing-library/react";

describe("useKeyboardShortcuts", () => {
  it("calls shortcut action when key pressed", () => {
    const action = jest.fn();
    renderHook(() => useKeyboardShortcuts([{ key: "s", ctrl: true, action, description: "save" }]));

    const event = new KeyboardEvent("keydown", { key: "s", ctrlKey: true });
    window.dispatchEvent(event);

    expect(action).toHaveBeenCalled();
  });

  it("does not call action when modifiers mismatch", () => {
    const action = jest.fn();
    renderHook(() => useKeyboardShortcuts([{ key: "s", ctrl: true, action, description: "save" }]));

    const event = new KeyboardEvent("keydown", { key: "s", ctrlKey: false });
    window.dispatchEvent(event);

    expect(action).not.toHaveBeenCalled();
  });
});