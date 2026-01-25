import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

// Mock ProtectedRoute and SidebarNav to keep test deterministic
jest.mock('@/components/auth/protected-route', () => ({
  __esModule: true,
  default: ({ children }: any) => <div>{children}</div>,
}))
jest.mock('@/components/layout/sidebar-nav', () => ({
  __esModule: true,
  default: () => <div data-testid="sidebar" />,
}))
jest.mock('@/hooks/use-auth', () => ({
  useAuth: () => ({ user: null, loading: false, login: jest.fn(), register: jest.fn(), signInWithGoogle: jest.fn() }),
}))

import GeneratorPage from '../page'

describe('Generator Page (smoke)', () => {
  it('renders without throwing and shows loader or key UI', () => {
    render(<GeneratorPage />)

    const loading = screen.queryAllByText(/loading/i)
    const header = screen.queryAllByText(/certificate/i)
    const editor = screen.queryAllByText(/download/i)

    expect(loading.length + header.length + editor.length).toBeGreaterThan(0)
  })
})