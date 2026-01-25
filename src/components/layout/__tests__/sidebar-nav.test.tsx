import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'

const pushMock = jest.fn()
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
  usePathname: () => '/generator',
}))

jest.mock('@/hooks/use-auth', () => ({
  useAuth: () => ({ user: { email: 'user@example.com', displayName: 'User' }, logout: jest.fn() }),
}))

import SidebarNav from '../sidebar-nav'

describe('SidebarNav', () => {
  beforeEach(() => jest.clearAllMocks())

  it('renders navigation items and triggers navigation', () => {
    render(<SidebarNav />)

    expect(screen.getAllByText(/generator|dashboard|templates|email queue|tutorials/i).length).toBeGreaterThan(0)

    const generatorBtn = screen.getAllByText(/generator/i)[0]
    fireEvent.click(generatorBtn)
    expect(pushMock).toHaveBeenCalledWith('/generator')
  })
})