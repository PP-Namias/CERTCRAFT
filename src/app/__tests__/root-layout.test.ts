import React from "react";
import RootLayout from "@/app/layout";
import { render, screen } from "@testing-library/react";

describe("RootLayout", () => {
  it("renders children and layout components", () => {
    // Call the server component directly to avoid JSX transform issues in tests
    const element = RootLayout({ children: React.createElement("div", { "data-testid": "child" }, "Hello") } as any);
    render(element as React.ReactElement);

    expect(screen.getByTestId("child")).toHaveTextContent("Hello");
    // Footer is part of the layout
    const matches = screen.getAllByText(/CERTCRAFT/i);
    expect(matches.length).toBeGreaterThanOrEqual(1);
  });
});