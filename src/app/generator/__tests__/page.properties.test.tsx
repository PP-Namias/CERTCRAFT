import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'

// Mock heavy subcomponents and runtime hooks
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }), useSearchParams: () => new URLSearchParams() }))
jest.mock('@/components/auth/protected-route', () => ({ __esModule: true, default: ({ children }: any) => <div>{children}</div> }))
jest.mock('@/components/layout/sidebar-nav', () => ({ __esModule: true, default: () => <div data-testid="sidebar" /> }))
jest.mock('@/components/certificate/template-selector', () => ({ __esModule: true, default: () => <div data-testid="template-selector" /> }))
jest.mock('@/components/certificate/batch-generator', () => ({ __esModule: true, default: () => <div data-testid="batch-generator" /> }))
jest.mock('@/components/certificate/canvas', () => ({ __esModule: true, default: () => <div data-testid="certificate-canvas" /> }))
jest.mock('@/components/certificate/text-controls', () => ({ __esModule: true, default: () => <div data-testid="text-controls">Properties</div> }))
jest.mock('@/hooks/use-auth', () => ({ useAuth: () => ({ user: { uid: 'u1' }, loading: false }) }))

import GeneratorPage from '../page'

describe('Generator Page - tabs and properties panel', () => {
  it('shows properties panel on Single tab and batch generator on Batch tab', () => {
    render(<GeneratorPage />)

    // Properties should be visible by default (text-controls mock exposes 'Properties')
    expect(screen.getAllByText(/Properties/i).length).toBeGreaterThanOrEqual(1)

    // Switch to Batch Generation tab
    const batchTab = screen.getByText(/Batch Generation/i)
    fireEvent.click(batchTab)

    // Batch generator component should be visible
    expect(screen.getByTestId('batch-generator')).toBeInTheDocument()

    // Switch back to Single view
    const singleTab = screen.getByText(/Single Certificate/i) || screen.getByText(/Single/i)
    fireEvent.click(singleTab)

    expect(screen.getAllByText(/Properties/i).length).toBeGreaterThanOrEqual(1)
  })
})