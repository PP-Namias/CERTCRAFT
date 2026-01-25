import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { ShortcutsDialog } from "@/components/ui/shortcuts-dialog";

describe("ShortcutsDialog", () => {
  it("opens and closes dialog", () => {
    render(<ShortcutsDialog />);
    const btn = screen.getByText(/Shortcuts/i);
    fireEvent.click(btn);

    expect(screen.getByText(/Keyboard Shortcuts/i)).toBeInTheDocument();

    // Find the close button inside the dialog header and click it
    const headerEl = screen.getByText(/Keyboard Shortcuts/i);
    const closeBtn = headerEl.parentElement?.parentElement?.querySelector("button");
    if (closeBtn) fireEvent.click(closeBtn);

    // dialog should no longer be in document
    expect(screen.queryByText(/Keyboard Shortcuts/i)).toBeNull();
  });
});