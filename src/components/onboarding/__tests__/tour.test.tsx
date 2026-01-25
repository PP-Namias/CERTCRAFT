import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import OnboardingTour from "@/components/onboarding/tour";

describe("OnboardingTour", () => {
  it("navigates and completes the tour", () => {
    jest.useFakeTimers();
    const onComplete = jest.fn();
    render(<OnboardingTour onComplete={onComplete} />);

    expect(screen.getByText(/Welcome to Certificate Generator/i)).toBeInTheDocument();

    // Next through all steps
    const nextButton = screen.getByText(/Next/i);
    for (let i = 0; i < 7; i++) {
      fireEvent.click(nextButton);
    }

    // After final Next (on last step), should call onComplete after timeout
    jest.advanceTimersByTime(400);
    expect(onComplete).toHaveBeenCalled();
    jest.useRealTimers();
  });
});