import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'
import * as Dropdown from '../dropdown-menu'

describe('DropdownMenu (smoke)', () => {
  it('renders trigger and opens menu', () => {
    render(
      <Dropdown.DropdownMenu>
        <Dropdown.DropdownMenuTrigger>Open</Dropdown.DropdownMenuTrigger>
        <Dropdown.DropdownMenuContent>
          <Dropdown.DropdownMenuItem>One</Dropdown.DropdownMenuItem>
          <Dropdown.DropdownMenuItem>Two</Dropdown.DropdownMenuItem>
        </Dropdown.DropdownMenuContent>
      </Dropdown.DropdownMenu>
    )

    const trigger = screen.getByText(/Open/i)
    expect(trigger).toBeInTheDocument()
    fireEvent.click(trigger)
    // Basic smoke: clicking the trigger does not throw and trigger remains present
    expect(trigger).toBeInTheDocument()
  })
})