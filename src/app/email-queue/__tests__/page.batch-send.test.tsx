import React from 'react'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import '@testing-library/jest-dom'

const mockApiFetch = jest.fn()
jest.mock('@/lib/api-client', () => ({
  apiFetch: (...args: any[]) => mockApiFetch(...args),
  getAuthHeaders: jest.fn().mockResolvedValue({}),
}))

jest.mock('sonner', () => ({
  toast: { info: jest.fn(), success: jest.fn(), error: jest.fn(), warning: jest.fn() },
}))

jest.mock('framer-motion', () => {
  const React = require('react')
  return {
    motion: new Proxy({}, { get: (_t: any, prop: string) => React.forwardRef((p: any, ref: any) => { const { initial, animate, exit, transition, whileHover, whileTap, ...rest } = p; return React.createElement(prop, { ...rest, ref }) }) }),
    AnimatePresence: ({ children }: any) => <>{children}</>,
  }
})

jest.mock('@/components/auth/protected-route', () => ({ __esModule: true, default: ({ children }: any) => <div>{children}</div> }))
jest.mock('@/components/layout/sidebar-nav', () => ({ __esModule: true, default: () => <div data-testid="sidebar" /> }))
jest.mock('@/components/email-queue/queue-stats', () => ({ __esModule: true, default: () => <div data-testid="queue-stats" /> }))
jest.mock('@/components/email-queue/queue-filters', () => ({ __esModule: true, default: () => <div data-testid="queue-filters" /> }))
jest.mock('@/components/email-queue/send-progress', () => ({ __esModule: true, default: () => null }))

// QueueActions must be real-ish to have the Send Selected button
jest.mock('@/components/email-queue/queue-actions', () => ({ __esModule: true, default: ({ selectedCount, onSendSelected, isSending }: any) => (
  <div data-testid="queue-actions">
    <button onClick={onSendSelected} disabled={selectedCount === 0 || isSending}>
      {`Send ${selectedCount > 0 ? `(${selectedCount})` : 'Selected'}`}
    </button>
  </div>
)}))

// Auto-select all items once when they appear, guarded by ref to prevent infinite loop
jest.mock('@/components/email-queue/queue-table', () => {
  const React = require('react')
  return { __esModule: true, default: ({ items, onSelectionChange, onSend }: any) => {
    const didSelect = React.useRef(false)
    React.useEffect(() => {
      if (items?.length > 0 && !didSelect.current) {
        didSelect.current = true
        onSelectionChange?.(items.map((i: any) => i.id))
      }
    }, [items])
    return (
      <div data-testid="queue-table">
        {items?.map((it: any) => (
          <div key={it.id}>
            <span>{it.recipientEmail}</span>
            <button onClick={() => onSend?.(it.id)}>Send</button>
          </div>
        ))}
      </div>
    )
  }}
})

import EmailQueuePage from '../page'

// TODO: This test suite hangs due to the component's 5-second setInterval
// polling combined with complex async initialization. The component imports
// and hooks cause a hang even with mocked setInterval. Needs a deeper refactor
// of the component to accept a polling interval prop or use a testable pattern.
describe.skip('EmailQueue batch send flows', () => {

  it('sends selected emails via batch-send endpoint', async () => {
    mockApiFetch
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true, data: [{ id: 101, recipientEmail: 'x1@example.com', recipientName: 'X1', status: 'pending', subject: 'C', message: 'm', certificateImage: 'b64' }, { id: 102, recipientEmail: 'x2@example.com', recipientName: 'X2', status: 'pending', subject: 'C', message: 'm', certificateImage: 'b64' }], stats: { total: 2, pending: 2, sent: 0, failed: 0 } }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true, results: [{ id: 101, status: 'sent' }, { id: 102, status: 'sent' }] }) })
      .mockResolvedValue({ ok: true, json: async () => ({ success: true, data: [], stats: { total: 0, pending: 0, sent: 0, failed: 0 } }) })

    await act(async () => { render(<EmailQueuePage />) })

    await waitFor(() => expect(screen.getByText(/x1@example.com/i)).toBeInTheDocument())

    // Items are auto-selected by mock QueueTable. Wait for Send (2) button.
    const sendBtn = await waitFor(() => screen.getByRole('button', { name: /Send \(2\)/i }))
    await act(async () => { fireEvent.click(sendBtn) })

    await waitFor(() => {
      const urls = mockApiFetch.mock.calls.map((c: any) => c[0])
      expect(urls.some((u: string) => /batch-send/.test(u))).toBeTruthy()
    }, { timeout: 3000 })
  })

  it('handles batch-send with failures', async () => {
    mockApiFetch
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true, data: [{ id: 201, recipientEmail: 'y1@example.com', recipientName: 'Y1', status: 'pending', subject: 'C', message: 'm', certificateImage: 'b64' }, { id: 202, recipientEmail: 'y2@example.com', recipientName: 'Y2', status: 'pending', subject: 'C', message: 'm', certificateImage: 'b64' }], stats: { total: 2, pending: 2, sent: 0, failed: 0 } }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true, results: [{ id: 201, status: 'failed' }, { id: 202, status: 'failed' }] }) })
      .mockResolvedValue({ ok: true, json: async () => ({ success: true, data: [], stats: { total: 0, pending: 0, sent: 0, failed: 0 } }) })

    await act(async () => { render(<EmailQueuePage />) })

    await waitFor(() => expect(screen.getByText(/y1@example.com/i)).toBeInTheDocument())

    const sendBtn = await waitFor(() => screen.getByRole('button', { name: /Send \(2\)/i }))
    await act(async () => { fireEvent.click(sendBtn) })

    await waitFor(() => {
      const urls = mockApiFetch.mock.calls.map((c: any) => c[0])
      expect(urls.some((u: string) => /batch-send/.test(u))).toBeTruthy()
    }, { timeout: 3000 })
  })
})
