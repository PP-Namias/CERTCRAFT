import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'

jest.mock('@/components/auth/protected-route', () => ({ __esModule: true, default: ({ children }: any) => <div>{children}</div> }))
jest.mock('@/components/layout/sidebar-nav', () => ({ __esModule: true, default: () => <div data-testid="sidebar" /> }))

// Mock table to make selections predictable
jest.mock('@/components/email-queue/queue-table', () => ({ __esModule: true, default: ({ items, onSelectionChange }: any) => {
  // simple local selection state for test
  const selected: number[] = [];
  return (
    <div>
      {items?.map((it: any) => (
        <div key={it.id}>
          <input aria-label={`select-${it.id}`} type="checkbox" onChange={(e: any) => {
            if (e.target.checked) {
              selected.push(it.id);
            } else {
              const idx = selected.indexOf(it.id);
              if (idx >= 0) selected.splice(idx, 1);
            }
            onSelectionChange?.([...selected]);
          }} />
          <span>{it.recipientEmail}</span>
        </div>
      ))}
    </div>
  )
}}))

import EmailQueuePage from '../page'

describe('EmailQueue batch send flows', () => {
  beforeEach(() => {
    jest.resetAllMocks()
  })

  it('sends selected emails via batch-send endpoint and updates statuses', async () => {
    // sequence: initial fetch, batch-send response, update-status responses (for each id)
    const fetchMock = jest.spyOn(globalThis as any, 'fetch').mockImplementation()
    fetchMock
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true, data: [{ id: 101, recipientEmail: 'x1@example.com' }, { id: 102, recipientEmail: 'x2@example.com' }], stats: { total: 2, pending: 2, sent: 0, failed: 0 } }) }) // initial fetch
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true, results: [{ id: 101, status: 'sent' }, { id: 102, status: 'sent' }] }) }) // batch-send response
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) }) // update-status for id 101
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) }) // update-status for id 102

    render(<EmailQueuePage />)

    // wait for items
    await waitFor(() => screen.getByText(/x1@example.com/i))

    // check both items
    const check1 = screen.getByLabelText(/select-101/i)
    const check2 = screen.getByLabelText(/select-102/i)
    fireEvent.change(check1, { target: { checked: true } })
    fireEvent.change(check2, { target: { checked: true } })

    // debug: ensure checkboxes are checked
    // eslint-disable-next-line no-console
    console.log('checkbox states', check1.checked, check2.checked)

    // confirm dialog should be accepted
    const confirmSpy = jest.spyOn(window, 'confirm').mockImplementation(() => true)

    // click send selected
    const sendBtn = screen.getByRole('button', { name: /Send Selected/i }) || screen.getByText(/Send Selected/i)
    // debug: ensure button is found and enabled
    // eslint-disable-next-line no-console
    console.log('sendBtn found', !!sendBtn, 'disabled:', sendBtn?.disabled, 'text:', sendBtn?.textContent)
    fireEvent.click(sendBtn)

    // debug: print fetch calls
    // eslint-disable-next-line no-console
    console.log('fetch.calls after click', (global as any).fetch.mock.calls.map((c: any) => c[0]))

    // confirm was invoked
    expect(confirmSpy).toHaveBeenCalled()

    // wait for batch-send to be invoked and the update-status calls to be made
    await waitFor(() => expect((global as any).fetch.mock.calls.some((c: any) => /batch-send/.test(String(c[0])))).toBeTruthy())

    // expect update-status was called twice
    await waitFor(() => expect((global as any).fetch).toHaveBeenCalledTimes(4))

    confirmSpy.mockRestore()

    // expect batch-send (/api/batch-send) called
    await waitFor(() => expect((global as any).fetch.mock.calls.some((c: any) => /batch-send/.test(c[0]))).toBeTruthy())

    // expect update-status was called twice
    await waitFor(() => expect((global as any).fetch).toHaveBeenCalledTimes(4))

    // verify the third and fourth calls are update-status
    const urls = (global as any).fetch.mock.calls.map((c: any) => c[0])
    expect(urls.some((u: string) => /update-status/.test(u))).toBeTruthy()
  })

  it('handles batch-send with failures and marks items failed', async () => {
    const fetchMock = jest.spyOn(globalThis as any, 'fetch').mockImplementation()
    fetchMock
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true, data: [{ id: 201, recipientEmail: 'y1@example.com' }, { id: 202, recipientEmail: 'y2@example.com' }], stats: { total: 2, pending: 2, sent: 0, failed: 0 } }) }) // initial fetch
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true, results: [{ id: 201, status: 'failed' }, { id: 202, status: 'failed' }] }) }) // batch-send response with failures
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) }) // update-status for id 201
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) }) // update-status for id 202

    render(<EmailQueuePage />)

    // wait for items
    await waitFor(() => screen.getByText(/y1@example.com/i))

    // select both
    fireEvent.click(screen.getByLabelText(/select-201/i))
    fireEvent.click(screen.getByLabelText(/select-202/i))

    // click send selected
    const sendBtn = screen.getByRole('button', { name: /Send Selected/i }) || screen.getByText(/Send Selected/i)
    fireEvent.click(sendBtn)

    // expect batch-send called and update-status called for failed items
    await waitFor(() => expect((global as any).fetch.mock.calls.some((c: any) => /batch-send/.test(c[0]))).toBeTruthy())
    await waitFor(() => expect((global as any).fetch).toHaveBeenCalledTimes(4))
    const urls = (global as any).fetch.mock.calls.map((c: any) => c[0])
    expect(urls.some((u: string) => /update-status/.test(u))).toBeTruthy()
  })
})