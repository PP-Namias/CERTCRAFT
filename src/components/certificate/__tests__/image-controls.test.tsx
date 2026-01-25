import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

import ImageControls from '../image-controls'

describe('ImageControls (smoke)', () => {
  it('renders add image button and counter', () => {
    const mockAdd = jest.fn()
    render(<ImageControls onAddImage={mockAdd} currentImageCount={0} />)

    expect(screen.getByText(/add signature\/image/i)).toBeInTheDocument()
    expect(screen.getByText(/images: 0 \/ 5/i)).toBeInTheDocument()
  })

  it('shows maximum reached message when count is max', () => {
    const mockAdd = jest.fn()
    render(<ImageControls onAddImage={mockAdd} currentImageCount={5} />)

    expect(screen.getByText(/maximum limit reached/i)).toBeInTheDocument()
  })
})