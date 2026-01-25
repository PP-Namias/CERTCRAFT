import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

// Mock runtime hooks and heavy components
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }), useSearchParams: () => new URLSearchParams() }))
jest.mock('@/components/auth/protected-route', () => ({ __esModule: true, default: ({ children }: any) => <div>{children}</div> }))
jest.mock('@/components/layout/sidebar-nav', () => ({ __esModule: true, default: () => <div data-testid="sidebar" /> }))
jest.mock('@/hooks/use-auth', () => ({ useAuth: () => ({ user: null, loading: false }) }))

import GeneratorPage from '../page'

describe('Generator Page (smoke)', () => {
  it('renders loader or main heading without crashing', () => {
    render(<GeneratorPage />)
    const loader = screen.queryByText(/Loading/i)
    const heading = screen.queryByText(/Certificate Generator/i)
    expect(loader || heading).toBeTruthy()
  })
})