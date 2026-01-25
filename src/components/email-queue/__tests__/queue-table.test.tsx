import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'

import QueueTable from '../queue-table'

const sampleItem = {
  id: 1,
  recipientEmail: 'john@example.com',
  recipientName: 'John Doe',
  subject: 'Test Subject',
  message: 'Hello',
  certificateImage: 'data:image/png;base64,abc',
  status: 'pending',
  errorMessage: null,
  createdAt: new Date().toISOString(),
  sentAt: null,
}

describe('QueueTable', () => {
  it('shows empty message when no items', () => {
    render(<QueueTable items={[]} selectedIds={[]} onSelectionChange={() => {}} onDelete={() => {}} onSend={() => {}} onView={() => {}} />)

    expect(screen.getByText(/no emails in queue/i)).toBeInTheDocument()
  })

  it('renders items and shows recipient and subject', () => {
    render(<QueueTable items={[sampleItem]} selectedIds={[]} onSelectionChange={() => {}} onDelete={() => {}} onSend={() => {}} onView={() => {}} />)

    expect(screen.getByText(/john doe/i)).toBeInTheDocument()
    expect(screen.getByText(/john@example.com/i)).toBeInTheDocument()
    expect(screen.getByText(/test subject/i)).toBeInTheDocument()
    expect(screen.getByText(/PENDING/i)).toBeInTheDocument()
  })
})