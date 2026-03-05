import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'

// Reuse the same mocks as other tests
jest.mock('@/components/auth/protected-route', () => ({ __esModule: true, default: ({ children }: any) => <div>{children}</div> }))
jest.mock('@/components/layout/sidebar-nav', () => ({ __esModule: true, default: () => <div data-testid="sidebar" /> }))

// Mock the child components as in unit tests so the DOM is simple
jest.mock('@/components/email-queue/queue-table', () => ({ __esModule: true, default: ({ items, onSend }: any) => (
  <div>
    {items?.map((it: any) => (
      <div key={it.id}>
        <span>{it.recipientEmail}</span>
        <button onClick={() => onSend?.(it.id)}>Send</button>
      </div>
    ))}
  </div>
)}))

import EmailQueuePage from '../page'

describe('EmailQueue send failure cases', () => {
  beforeEach(() => {
    jest.resetAllMocks()
  })

  // Debug: print window type/value to help diagnose environment issues
  console.log('TEST DEBUG window typeof', typeof window, 'value', window)

  it('marks failed when send-certificate responds with 429', async () => {
    // confirm must be accepted to proceed with send
    const confirmSpy = jest.spyOn(window, 'confirm').mockImplementation(() => true)

    const fetchMock = jest.spyOn(globalThis as any, 'fetch').mockImplementation()
    fetchMock
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true, data: [{ id: 10, recipientEmail: 'ratelimit@example.com', recipientName: 'R', status: 'pending' }], stats: { total: 1, pending: 1, sent: 0, failed: 0 } }) }) // initial fetch
      .mockResolvedValueOnce({ ok: false, status: 429, json: async () => ({ success: false, error: 'Rate limited' }) }) // send-certificate returns rate limit
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) }) // update-status

    render(<EmailQueuePage />)

    // wait for item to appear
    await waitFor(() => screen.getByText(/ratelimit@example.com/i))

    const send = screen.getAllByText(/Send/i)[0]
    fireEvent.click(send)

    // Wait for the three fetch calls (initial, send, update-status)
    await waitFor(() => expect((global as any).fetch).toHaveBeenCalledTimes(3))

    // Inspect the update-status call (third call)
    const thirdCall = (global as any).fetch.mock.calls[2]
    expect(thirdCall[0]).toMatch(/update-status/)
    const options = thirdCall[1]
    const body = JSON.parse(options.body)
    expect(body.status).toBe('failed')
    expect(body.errorMessage).toContain('Rate limited')

    confirmSpy.mockRestore();
  })

  it('marks failed when send-certificate network errors', async () => {
    const confirmSpy = jest.spyOn(window, 'confirm').mockImplementation(() => true)

    const fetchMock = jest.spyOn(globalThis as any, 'fetch').mockImplementation()
    fetchMock
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true, data: [{ id: 11, recipientEmail: 'neterr@example.com', recipientName: 'N', status: 'pending' }], stats: { total: 1, pending: 1, sent: 0, failed: 0 } }) }) // initial fetch
      .mockRejectedValueOnce(new Error('network failure')) // send-certificate throws
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) }) // update-status

    render(<EmailQueuePage />)

    await waitFor(() => screen.getByText(/neterr@example.com/i))

    const send = screen.getAllByText(/Send/i)[0]
    fireEvent.click(send)

    await waitFor(() => expect((global as any).fetch).toHaveBeenCalledTimes(3))

    const thirdCall = (global as any).fetch.mock.calls[2]
    expect(thirdCall[0]).toMatch(/update-status/)
    const body = JSON.parse(thirdCall[1].body)
    expect(body.status).toBe('failed')
    expect(body.errorMessage).toMatch(/network failure|Network error/i)

    confirmSpy.mockRestore();
  })
})
