import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

// Mock next/navigation useRouter
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }))
// Mock ProtectedRoute so page can render without auth
jest.mock('@/components/auth/protected-route', () => ({
  __esModule: true,
  default: ({ children }: any) => <div>{children}</div>,
}))
// Mock SidebarNav to avoid next/navigation hooks during render
jest.mock('@/components/layout/sidebar-nav', () => ({
  __esModule: true,
  default: () => <div data-testid="sidebar" />,
}))

import TemplatesPage from '../page'

describe('Templates Page (smoke)', () => {
  it('renders templates header and handles loading state gracefully', async () => {
    render(<TemplatesPage />)

    // Page may show a loader; accept either loader or the templates heading
    const loading = screen.queryByText(/Loading.../i)
    const heading = screen.queryByText(/Certificate Templates/i)

    expect(loading || heading).toBeTruthy()
  })
})