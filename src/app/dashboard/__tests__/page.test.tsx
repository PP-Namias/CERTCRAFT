import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

// Mock next/navigation useRouter since pages use it
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }))
// Mock ProtectedRoute so page renders without auth guard
jest.mock('@/components/auth/protected-route', () => ({
  __esModule: true,
  default: ({ children }: any) => <div>{children}</div>,
}))
// Mock SidebarNav (uses usePathname) to avoid runtime hook issues
jest.mock('@/components/layout/sidebar-nav', () => ({
  __esModule: true,
  default: () => <div data-testid="sidebar" />,
}))
// Mock useAuth to avoid onAuthStateChanged unsubscribe issues during mount/unmount
jest.mock('@/hooks/use-auth', () => ({
  useAuth: () => ({ user: null, loading: false, login: jest.fn(), register: jest.fn(), signInWithGoogle: jest.fn() }),
}))

import DashboardPage from '../page'

describe('Dashboard Page (smoke)', () => {
  it('renders key sections and handles loading state', () => {
    render(<DashboardPage />)

    // Page may show a loader; accept loader or key headings
    const loading = screen.queryByText(/Loading.../i)
    const gettingStarted = screen.queryByText(/Getting Started/i)
    const video = screen.queryByText(/Video Tutorials/i)

    expect(loading || gettingStarted || video).toBeTruthy()
  })
})