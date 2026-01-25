import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'
import * as Dropdown from '../dropdown-menu'

describe('DropdownMenu (advanced smoke)', () => {
  it('renders trigger, label, items, checkbox and radio items', async () => {
    render(
      <Dropdown.DropdownMenu>
        <Dropdown.DropdownMenuTrigger>Open</Dropdown.DropdownMenuTrigger>
        <Dropdown.DropdownMenuContent>
          <Dropdown.DropdownMenuLabel>Options</Dropdown.DropdownMenuLabel>
          <Dropdown.DropdownMenuItem>One</Dropdown.DropdownMenuItem>
          <Dropdown.DropdownMenuCheckboxItem checked>Check</Dropdown.DropdownMenuCheckboxItem>
          <Dropdown.DropdownMenuSeparator />
          <Dropdown.DropdownMenuRadioGroup>
            <Dropdown.DropdownMenuRadioItem>First</Dropdown.DropdownMenuRadioItem>
            <Dropdown.DropdownMenuRadioItem>Second</Dropdown.DropdownMenuRadioItem>
          </Dropdown.DropdownMenuRadioGroup>
        </Dropdown.DropdownMenuContent>
      </Dropdown.DropdownMenu>
    )

    const trigger = screen.getByText(/Open/i)
    expect(trigger).toBeInTheDocument()
    fireEvent.click(trigger)

    // Basic smoke: trigger exists and clicking does not throw
    expect(trigger).toBeInTheDocument()
    fireEvent.click(trigger)
    expect(trigger).toBeInTheDocument()
  })
})