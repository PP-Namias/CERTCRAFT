import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'

// Mocks
jest.mock('@/components/auth/protected-route', () => ({ __esModule: true, default: ({ children }: any) => <div>{children}</div> }))
jest.mock('@/components/layout/sidebar-nav', () => ({ __esModule: true, default: () => <div data-testid="sidebar" /> }))
jest.mock('@/hooks/use-auth', () => ({ useAuth: () => ({ user: { uid: 'u1' }, loading: false }) }))

// Mock firestore functions
jest.mock('@/lib/firestore', () => ({
  getUserTemplates: jest.fn(),
  saveTemplate: jest.fn(),
}))

import GeneratorPage from '../page'
import { getUserTemplates, saveTemplate } from '@/lib/firestore'

describe('Generator Page - templates (save/load)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('loads user templates and allows loading a saved template', async () => {
    const firestore = require('@/lib/firestore')
    firestore.getUserTemplates.mockResolvedValueOnce([
      {
        id: 't1',
        name: 'Template One',
        backgroundImage: 'data:image/png;base64,xxx',
        textElements: [],
        imageElements: [],
        width: 1200,
        height: 850,
      },
    ])

    const promptSpy = jest.spyOn(window, 'prompt').mockImplementation(() => '1')
    const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {})

    render(<GeneratorPage />)

    // Wait for My Templates button to appear
    const myBtn = await screen.findByTestId('my-templates-btn')
    expect(myBtn).toBeInTheDocument()

    fireEvent.click(myBtn)

    await waitFor(() => expect(promptSpy).toHaveBeenCalled())
    expect(alertSpy).toHaveBeenCalledWith(expect.stringContaining('Template One'))
  })

  it('saves a template when user adds content and clicks Save', async () => {
    // load templates initially empty
    const firestore = require('@/lib/firestore')
    firestore.getUserTemplates.mockResolvedValueOnce([])
    firestore.saveTemplate.mockResolvedValueOnce(true)

    const promptSpy = jest.spyOn(window, 'prompt').mockImplementation(() => 'Saved Template')
    const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {})

    render(<GeneratorPage />)

    // simulate selecting a built-in template by triggering a file upload via handleTemplateUpload
    // We can simulate by calling the hidden input and setting a file - simpler: mock fetch HEAD responses to ensure availableTemplates has at least one template
    // Instead, we'll simulate clicking the Add Text button after setting a template via DOM mutation

    // Find the Add Text button and ensure it's present (it may be disabled until a template is present)
    const addTextBtn = await screen.findByText(/Add Text/i)
    // For this test, we will add a template by invoking the global fetch HEAD that the component does on mount.
    // A simpler approach: directly set up a template via window.prompt flow: click 'My Templates' won't exist; so we simulate that the component has template by triggering a load via internal button: upload

    const fileInput = await screen.findByTestId('template-upload-input')
    // create a fake file and fire change event
    const file = new File(['dummy'], 'template.png', { type: 'image/png' })
    Object.defineProperty(fileInput, 'files', { value: [file] })
    fireEvent.change(fileInput)

    // Now Add Text should be enabled
    fireEvent.click(addTextBtn)

    // Click Save
    const saveBtn = await screen.findByTestId('save-template-btn')
    expect(saveBtn).toBeInTheDocument()

    fireEvent.click(saveBtn)

    await waitFor(() => expect(promptSpy).toHaveBeenCalled())
    await waitFor(() => expect(saveTemplate).toHaveBeenCalled())
    expect(alertSpy).toHaveBeenCalledWith(expect.stringContaining('saved successfully'))
  })
})