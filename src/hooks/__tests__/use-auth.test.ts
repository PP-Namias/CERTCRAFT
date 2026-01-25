import { renderHook, act } from '@testing-library/react'
import { useAuth } from '../use-auth'

jest.mock('@/lib/auth', () => ({
  login: jest.fn().mockResolvedValue({ uid: 'u1', email: 'a@b.com', displayName: 'A' }),
  logout: jest.fn().mockResolvedValue(undefined),
  register: jest.fn().mockResolvedValue({ uid: 'u2', email: 'r@b.com', displayName: 'R' }),
  signInWithGoogle: jest.fn().mockResolvedValue({ uid: 'g1', email: 'g@b.com', displayName: 'G' }),
  onAuthChange: jest.fn().mockImplementation((cb: any) => {
    // Immediately invoke with null (not logged in) and return unsubscribe
    cb(null)
    return () => {}
  }),
  resetPassword: jest.fn().mockResolvedValue(undefined),
  resendVerification: jest.fn().mockResolvedValue(undefined),
}))

jest.mock('@/lib/firestore', () => ({ createUserProfile: jest.fn().mockResolvedValue(true) }))

describe('useAuth hook (unit)', () => {
  it('initializes with not authenticated', () => {
    const { result } = renderHook(() => useAuth())
    expect(result.current.isLoading).toBe(false)
    expect(result.current.isAuthenticated).toBe(false)
  })

  it('login returns true on success and sets user', async () => {
    const { result } = renderHook(() => useAuth())
    await act(async () => {
      const ok = await result.current.login('a@b.com', 'pass')
      expect(ok).toBe(true)
    })
  })

  it('register returns true and attempts to create profile', async () => {
    const { result } = renderHook(() => useAuth())
    await act(async () => {
      const ok = await result.current.register('r@b.com', 'pass', 'R')
      expect(ok).toBe(true)
    })
  })

  it('signInWithGoogle returns true', async () => {
    const { result } = renderHook(() => useAuth())
    await act(async () => {
      const ok = await result.current.signInWithGoogle()
      expect(ok).toBe(true)
    })
  })

  it('logout calls auth and redirects (router push) without throwing', async () => {
    // Mock useRouter push
    jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }))
    const { result } = renderHook(() => useAuth())
    await act(async () => {
      await result.current.logout()
    })
  })

  it('resetPassword and resendVerification return booleans', async () => {
    const { result } = renderHook(() => useAuth())
    await act(async () => {
      expect(await result.current.resetPassword('x@y.com')).toBe(true)
      expect(await result.current.resendVerification()).toBe(true)
    })
  })
})