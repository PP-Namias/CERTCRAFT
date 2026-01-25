import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

// Mock useAuth to control isLoading/isAuthenticated
jest.mock('@/hooks/use-auth', () => ({
  useAuth: () => ({ isAuthenticated: false, isLoading: false, login: jest.fn(), register: jest.fn(), signInWithGoogle: jest.fn(), resetPassword: jest.fn() }),
}))

import LoginPage from '../page'

describe('Login Page (smoke)', () => {
  it('renders login form or loader without throwing', () => {
    render(<LoginPage />)

    const loading = screen.queryAllByText(/loading/i)
    const form = screen.queryByLabelText(/username|email/i)
    const buttons = screen.queryAllByRole('button')

    // ensure at least one of the expected UI pieces is present
    expect(loading.length + (form ? 1 : 0) + buttons.length).toBeGreaterThan(0)
  })
})