// src/components/certificate/__tests__/download-button.test.tsx
import { render, screen } from '@testing-library/react'
import { DownloadButton } from '../download-button'

// Mock html2canvas
jest.mock('html2canvas', () => {
  return jest.fn().mockResolvedValue({
    toDataURL: jest.fn().mockReturnValue('data:image/png;base64,mockbase64'),
  })
})

describe('DownloadButton Component', () => {
  const mockRef = {
    current: document.createElement('div'),
  }

  it('renders download button', () => {
    render(<DownloadButton canvasRef={mockRef} />)

    const button = screen.getByRole('button')
    expect(button).toBeInTheDocument()
    expect(button).toHaveTextContent(/download/i)
  })

  it('renders with custom filename', () => {
    render(<DownloadButton canvasRef={mockRef} fileName="my-certificate" />)

    const button = screen.getByRole('button')
    expect(button).toBeInTheDocument()
  })

  it('accepts a canvas ref prop', () => {
    const customRef = { current: null }
    render(<DownloadButton canvasRef={customRef} />)

    const button = screen.getByRole('button')
    expect(button).toBeInTheDocument()
  })
})
