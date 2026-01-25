import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '../accordion'

describe('Accordion (smoke)', () => {
  it('renders and toggles content', () => {
    render(
      <Accordion>
        <AccordionItem value="item-1">
          <AccordionTrigger>Title</AccordionTrigger>
          <AccordionContent>Hidden Content</AccordionContent>
        </AccordionItem>
      </Accordion>
    )

    expect(screen.getByText(/Title/i)).toBeInTheDocument()
    // content may be hidden initially; ensure trigger exists and toggles
    const trigger = screen.getByText(/Title/i)
    fireEvent.click(trigger)
    expect(screen.getByText(/Hidden Content/i)).toBeInTheDocument()
  })
})