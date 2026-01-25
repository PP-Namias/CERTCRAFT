import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'

// Mock next/navigation useRouter with a shared push mock
const pushMock = jest.fn()
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
}))

import Footer from '../footer'

describe('Footer', () => {
  it('renders and navigates when Get Started clicked', () => {
    render(<Footer />)

    const btn = screen.getByText(/get started/i)
    expect(btn).toBeInTheDocument()

    fireEvent.click(btn)
    expect(pushMock).toHaveBeenCalledWith('/login')
  })
})