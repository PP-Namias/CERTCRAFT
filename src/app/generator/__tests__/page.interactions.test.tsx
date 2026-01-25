import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'

// Mock heavy subcomponents and runtime hooks
jest.mock('@/components/auth/protected-route', () => ({ __esModule: true, default: ({ children }: any) => <div>{children}</div> }))
jest.mock('@/components/layout/sidebar-nav', () => ({ __esModule: true, default: () => <div data-testid="sidebar" /> }))
jest.mock('@/components/certificate/template-selector', () => ({ __esModule: true, default: () => <div data-testid="template-selector" /> }))
jest.mock('@/components/certificate/canvas', () => ({ __esModule: true, default: () => <div data-testid="certificate-canvas" /> }))
jest.mock('@/components/certificate/text-controls', () => ({ __esModule: true, default: () => <div data-testid="text-controls" /> }))
jest.mock('@/components/certificate/batch-generator', () => ({ __esModule: true, default: () => <div data-testid="batch-generator" /> }))
jest.mock('@/hooks/use-auth', () => ({ useAuth: () => ({ user: { uid: 'u1' }, loading: false }) }))

import GeneratorPage from '../page'

describe('Generator Page interactions (smoke + tabs)', () => {
  it('toggles between Single and Batch tabs', () => {
    render(<GeneratorPage />)

    // Initially should show Properties heading (one or more nodes may contain the word)
    expect(screen.getAllByText(/Properties/i).length).toBeGreaterThanOrEqual(1)

    // Click Batch Generation tab
    const batchTab = screen.getByText(/Batch Generation/i)
    fireEvent.click(batchTab)

    // After clicking, the batch generator component should be visible
    expect(screen.getByTestId('batch-generator')).toBeInTheDocument()
  })
})