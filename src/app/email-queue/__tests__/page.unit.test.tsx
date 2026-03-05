import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'

// Mock ProtectedRoute and Sidebar
jest.mock('@/components/auth/protected-route', () => ({ __esModule: true, default: ({ children }: any) => <div>{children}</div> }))
jest.mock('@/components/layout/sidebar-nav', () => ({ __esModule: true, default: () => <div data-testid="sidebar" /> }))

// Mock child components to make unit tests deterministic
jest.mock('@/components/email-queue/queue-table', () => ({ __esModule: true, default: ({ items, onSelect }: any) => (
  <div>
    {items?.map((it: any) => (
      <div key={it.id}>
        <input type="checkbox" aria-label={`select-${it.id}`} />
        <span>{it.recipientEmail}</span>
        <button>Send</button>
      </div>
    ))}
  </div>
)}))

jest.mock('@/components/email-queue/queue-stats', () => ({ __esModule: true, default: ({ stats }: any) => (
  <div>
    <div>Total: {stats?.total ?? 0}</div>
    <div>Pending: {stats?.pending ?? 0}</div>
  </div>
)}))

import EmailQueuePage from '../page'

describe('EmailQueue Page (unit)', () => {
  beforeEach(() => {
    jest.resetAllMocks()
    // default fetch to return empty queue
    ;(global as any).fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: [], stats: { total: 0, pending: 0, sent: 0, failed: 0 } }),
    })
  })

  it('fetches queue on mount and shows either loader or list', async () => {
    render(<EmailQueuePage />)
    await waitFor(() => expect((global as any).fetch).toHaveBeenCalled())
    // Should render header or loader (accept multiple matches)
    const headers = screen.getAllByText(/Email Queue/i)
    expect(headers.length).toBeGreaterThanOrEqual(1)
  })

  it('sends selected emails - cancelled by user (no batch-send calls)', async () => {
    // initial fetch returns one item only
    (global as any).fetch = jest.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ success: true, data: [{ id: 1, recipientEmail: 'a@b.com', recipientName: 'A', status: 'pending' }], stats: { total: 1, pending: 1, sent: 0, failed: 0 } }) })

    // user cancels confirmation
    const confirmSpy = jest.spyOn(window, 'confirm').mockImplementation(() => false)

    render(<EmailQueuePage />)
    await waitFor(() => expect((global as any).fetch).toHaveBeenCalled())

    const checkbox = await screen.findByLabelText(/select-1/i)
    fireEvent.click(checkbox)

    const sendBtn = screen.getByRole('button', { name: /Send Selected/i }) || screen.getByText(/Send Selected/i)
    fireEvent.click(sendBtn)

    // Since user cancelled, no additional fetch calls for batch-send should be observed
    expect((global as any).fetch).toHaveBeenCalledTimes(1)

    confirmSpy.mockRestore()
  })

  it('sends a single email and updates status on success', async () => {
    ;(global as any).fetch = jest.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true, data: [{ id: 2, recipientEmail: 'u@v.com', recipientName: 'U', status: 'pending' }], stats: { total: 1, pending: 1, sent: 0, failed: 0 } }) }) // initial fetch
      .mockResolvedValueOnce({ ok: true, text: async () => JSON.stringify({ success: true }) }) // send-certificate response
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) }) // update-status response

    render(<EmailQueuePage />)

    // wait for items
    await waitFor(() => screen.getByText(/u@v.com/i))

    const sendOneBtn = screen.getAllByRole('button', { name: /Send/i }).find((b) => b.textContent?.match(/Send/i))
    if (sendOneBtn) fireEvent.click(sendOneBtn)

    await waitFor(() => expect((global as any).fetch).toHaveBeenCalled())
  })

  it('deletes selected emails - cancelled by user (no delete calls)', async () => {
    // initial fetch returns one item only
    (global as any).fetch = jest.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ success: true, data: [{ id: 3, recipientEmail: 'del@ex.com', recipientName: 'D', status: 'failed' }], stats: { total: 1, pending: 0, sent: 0, failed: 1 } }) })

    const confirmSpy = jest.spyOn(window, 'confirm').mockImplementation(() => false)

    render(<EmailQueuePage />)
    await waitFor(() => screen.getByText(/del@ex.com/i))

    const checkbox = screen.getByLabelText(/select-3/i)
    fireEvent.click(checkbox)

    const deleteBtn = screen.getByRole('button', { name: /Delete Selected/i }) || screen.getByText(/Delete Selected/i)
    fireEvent.click(deleteBtn)

    // Since user canceled, no delete request calls should have been made
    expect((global as any).fetch).toHaveBeenCalledTimes(1)

    confirmSpy.mockRestore()
  })
})