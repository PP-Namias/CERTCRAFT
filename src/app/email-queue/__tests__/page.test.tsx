import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

// Mock ProtectedRoute and SidebarNav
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

import EmailQueuePage from '../page'

describe('Email Queue Page (smoke)', () => {
  it('renders queue page loader or headings', () => {
    render(<EmailQueuePage />)

    const loading = screen.queryAllByText(/loading/i)
    const heading = screen.queryAllByText(/email queue|no emails in queue/i)

    expect(loading.length + heading.length).toBeGreaterThan(0)
  })
})