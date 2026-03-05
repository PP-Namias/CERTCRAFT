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

describe('EmailQueue send success cases', () => {
  beforeEach(() => {
    jest.resetAllMocks()
  })

  it('marks sent when send-certificate responds OK', async () => {
    // initial fetch returns one pending item
    const fetchMock = jest.spyOn(globalThis as any, 'fetch').mockImplementation()
    fetchMock
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true, data: [{ id: 20, recipientEmail: 'success@example.com', recipientName: 'S', status: 'pending' }], stats: { total: 1, pending: 1, sent: 0, failed: 0 } }) }) // initial fetch
      .mockResolvedValueOnce({ ok: true, text: async () => JSON.stringify({ success: true }) }) // send-certificate response
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) }) // update-status response

    render(<EmailQueuePage />)

    // wait for item to appear
    await waitFor(() => screen.getByText(/success@example.com/i))

    const send = screen.getAllByText(/Send/i)[0]
    fireEvent.click(send)

    // Wait for all three fetch calls (initial, send, update-status)
    await waitFor(() => expect((global as any).fetch).toHaveBeenCalledTimes(3))

    // Inspect the update-status call (third call)
    const thirdCall = (global as any).fetch.mock.calls[2]
    expect(thirdCall[0]).toMatch(/update-status/)
    const options = thirdCall[1]
    const body = JSON.parse(options.body)
    expect(body.status).toBe('sent')
    expect(body.id).toBe(20)
  })
})
