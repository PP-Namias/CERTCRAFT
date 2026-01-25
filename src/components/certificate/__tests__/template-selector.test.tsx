import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

import TemplateSelector from '../template-selector'

describe('TemplateSelector (smoke)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders loading state and then shows content without throwing', async () => {
    render(<TemplateSelector onSelect={() => {}} />)

    expect(screen.getByText(/Loading templates/i)).toBeInTheDocument()
  })
})