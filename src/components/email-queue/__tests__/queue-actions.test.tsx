import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

import QueueActions from '../queue-actions'

describe('QueueActions', () => {
  it('renders buttons and labels when not sending', () => {
    render(<QueueActions selectedCount={0} onSendSelected={() => {}} onDeleteSelected={() => {}} onRefresh={() => {}} isSending={false} />)

    expect(screen.getByText(/send selected/i)).toBeInTheDocument()
    expect(screen.getByText(/delete selected/i)).toBeInTheDocument()
    expect(screen.getByText(/refresh/i)).toBeInTheDocument()
  })

  it('shows sending state when isSending is true', () => {
    render(<QueueActions selectedCount={2} onSendSelected={() => {}} onDeleteSelected={() => {}} onRefresh={() => {}} isSending={true} />)

    expect(screen.getByText(/sending/i)).toBeInTheDocument()
    expect(screen.getByText(/delete \(2\)/i)).toBeInTheDocument()
  })
})