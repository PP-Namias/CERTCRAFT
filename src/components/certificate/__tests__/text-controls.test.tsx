import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'

import TextControls from '../text-controls'

const sampleElement = {
  id: 'text-1',
  text: 'Hello World',
  position: { x: 100, y: 100 },
  fontSize: 24,
  fontFamily: 'Arial',
  color: '#000000',
  fontWeight: 'normal',
  fontStyle: 'normal',
  textAlign: 'left',
}

describe('TextControls (smoke)', () => {
  it('renders text input and shows selected font', () => {
    const onUpdate = jest.fn()
    render(<TextControls element={sampleElement} onUpdate={onUpdate} />)

    expect(screen.getByText(/text content/i)).toBeInTheDocument()
    expect(screen.getByText(/selected:/i)).toBeInTheDocument()

    // change text area value
    fireEvent.change(screen.getByPlaceholderText(/enter your text here/i), { target: { value: 'New Text' } })
    expect(onUpdate).toHaveBeenCalled()
  })
})