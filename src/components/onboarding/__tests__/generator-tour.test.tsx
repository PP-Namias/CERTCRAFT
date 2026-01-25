import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import GeneratorTour from "@/components/onboarding/generator-tour";

describe("GeneratorTour", () => {
  beforeEach(() => {
    // add necessary target elements to DOM for selectors used in steps
    document.body.innerHTML = `
      <div data-tour="canvas-area" style="width:200px;height:100px"></div>
      <div data-tour="template-selector" style="width:100px;height:50px"></div>
      <div data-tour="add-text-btn"></div>
      <div data-tour="add-image-btn"></div>
      <div data-tour="properties-panel"></div>
      <div data-tour="download-btn"></div>
      <div data-tour="batch-tab"></div>
    `;
    // mock scrollIntoView which JSDOM doesn't implement
    (Element.prototype as any).scrollIntoView = jest.fn();
  });

  it("renders and navigates steps", () => {
    jest.useFakeTimers();
    const onComplete = jest.fn();
    render(<GeneratorTour onComplete={onComplete} />);

    // Should show first step title
    expect(screen.getByText(/Welcome to the Generator/i)).toBeInTheDocument();

    // Next moves forward
    fireEvent.click(screen.getByText(/Next/i));
    expect(screen.getByText(/Step 1: Select a Template/i)).toBeInTheDocument();

    // Previous moves back
    fireEvent.click(screen.getByText(/Previous/i));
    expect(screen.getByText(/Welcome to the Generator/i)).toBeInTheDocument();

    // Click the close (X) button in the header to skip/complete
    const headerButtons = screen.getAllByRole("button");
    fireEvent.click(headerButtons[0]);

    // advance timers
    jest.advanceTimersByTime(400);
    expect(onComplete).toHaveBeenCalled();
    jest.useRealTimers();
  });
});