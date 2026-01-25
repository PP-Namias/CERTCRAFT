import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

// Mock SidebarNav so we don't hit next/navigation in its implementation
jest.mock('@/components/layout/sidebar-nav', () => ({
  __esModule: true,
  default: () => <div data-testid="mock-sidebar" />,
}))

// Mock next/navigation usePathname
jest.mock('next/navigation', () => ({
  usePathname: jest.fn(),
}))

import AppLayout from '../app-layout'
import { usePathname } from 'next/navigation'

describe('AppLayout', () => {
  it('shows sidebar for non-root paths', () => {
    ;(usePathname as jest.Mock).mockReturnValue('/dashboard')
    render(<AppLayout><div>Child</div></AppLayout>)

    expect(screen.getByTestId('mock-sidebar')).toBeInTheDocument()
    expect(screen.getByText('Child')).toBeInTheDocument()
  })

  it('hides sidebar for root path', () => {
    ;(usePathname as jest.Mock).mockReturnValue('/')
    render(<AppLayout><div>Home</div></AppLayout>)

    expect(screen.queryByTestId('mock-sidebar')).not.toBeInTheDocument()
    expect(screen.getByText('Home')).toBeInTheDocument()
  })
})