import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'

// Mocks
jest.mock('@/components/auth/protected-route', () => ({ __esModule: true, default: function ProtectedRoute(props){ return React.createElement('div', null, props.children) } }))
jest.mock('@/components/layout/sidebar-nav', () => ({ __esModule: true, default: function SidebarNav(){ return React.createElement('div', { 'data-testid': 'sidebar' }, null) } }))
jest.mock('@/hooks/use-auth', () => ({ useAuth: () => ({ user: { uid: 'u1' }, loading: false }) }))

import GeneratorPage from '../page'

describe('Generator Page - template upload', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    // mock FileReader
    class MockFileReader {
      onload: any = null
      result: any = null
      readAsDataURL(file: any) {
        this.result = 'data:image/png;base64,mock'
        if (this.onload) this.onload({ target: { result: this.result } })
      }
    }
    ;(global as any).FileReader = MockFileReader
  })

  it('accepts template image upload without throwing and resets input', async () => {
    const renderResult = render(<GeneratorPage />)
    const container = renderResult.container
    const input = container.querySelector('input[type="file"][accept="image/*"]') as HTMLInputElement
    expect(input).toBeInTheDocument()

    const file = new File(['dummy'], 'template.png', { type: 'image/png' })
    fireEvent.change(input, { target: { files: [file] } })

    // handler resets the input value
    expect(input.value).toBe('')
  })
})