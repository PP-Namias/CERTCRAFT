import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

import Home from '../page'

describe('Home Page (smoke)', () => {
  it('renders hero content or loader without crashing', () => {
    render(<Home />)

    const loading = screen.queryAllByText(/loading/i)
    const hero = screen.queryAllByText(/get started|getting started|certificate/i)

    expect(loading.length + hero.length).toBeGreaterThan(0)
  })
})