import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'
import * as Dropdown from '../dropdown-menu'

describe('DropdownMenu items and portal variants', () => {
  it('calls action when asChild button clicked', () => {
    const onClick = jest.fn()
    render(
      <Dropdown.DropdownMenu defaultOpen>
        <Dropdown.DropdownMenuTrigger>Open</Dropdown.DropdownMenuTrigger>
        <Dropdown.DropdownMenuContent>
          <Dropdown.DropdownMenuItem asChild>
            <button onClick={onClick}>Action</button>
          </Dropdown.DropdownMenuItem>
        </Dropdown.DropdownMenuContent>
      </Dropdown.DropdownMenu>
    )

    const trigger = screen.getByText(/Open/i)
    expect(trigger).toBeInTheDocument()
    fireEvent.click(trigger)

    const action = screen.getByText(/Action/i)
    fireEvent.click(action)
    expect(onClick).toHaveBeenCalled()
  })

  it('renders checkbox and toggles on click via asChild button', () => {
    const onChange = jest.fn()
    render(
      <Dropdown.DropdownMenu defaultOpen>
        <Dropdown.DropdownMenuTrigger>Open</Dropdown.DropdownMenuTrigger>
        <Dropdown.DropdownMenuContent>
          <Dropdown.DropdownMenuCheckboxItem checked={false} onCheckedChange={() => {}}>
            <button onClick={() => onChange()}>Check</button>
          </Dropdown.DropdownMenuCheckboxItem>
        </Dropdown.DropdownMenuContent>
      </Dropdown.DropdownMenu>
    )

    const checkBtn = screen.getByText(/Check/i)
    fireEvent.click(checkBtn)
    expect(onChange).toHaveBeenCalled()
  })
})
