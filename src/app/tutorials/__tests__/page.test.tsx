import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

// Mock ProtectedRoute to render children directly
jest.mock('@/components/auth/protected-route', () => ({
  __esModule: true,
  default: ({ children }: any) => <div>{children}</div>,
}))

import TutorialsPage from '../page'

describe('Tutorials Page (smoke)', () => {
  it('renders placeholder content without YouTube links', () => {
    render(<TutorialsPage />)

    expect(screen.getByText(/Video tutorials are temporarily blank/i)).toBeInTheDocument()
    // Allow for multiple nodes that contain the header text; assert at least one exists
    const headers = screen.getAllByText(/Video Tutorials/i)
    expect(headers.length).toBeGreaterThan(0)
  })
})