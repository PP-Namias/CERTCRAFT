// src/lib/__tests__/utils.test.ts
import { cn } from '../utils'

describe('Utility Functions', () => {
  describe('cn (className merger)', () => {
    it('merges class names correctly', () => {
      const result = cn('class1', 'class2', 'class3')
      expect(result).toBe('class1 class2 class3')
    })

    it('handles conditional classes', () => {
      const result = cn('base', true && 'active', false && 'inactive')
      expect(result).toBe('base active')
    })

    it('merges Tailwind classes correctly', () => {
      const result = cn('px-2 py-1', 'px-4')
      // Should keep only the last px value
      expect(result).toContain('px-4')
      expect(result).toContain('py-1')
    })

    it('handles undefined and null values', () => {
      const result = cn('base', undefined, null, 'end')
      expect(result).toBe('base end')
    })

    it('handles empty strings', () => {
      const result = cn('base', '', 'end')
      expect(result).toBe('base end')
    })

    it('handles arrays of classes', () => {
      const result = cn(['class1', 'class2'], 'class3')
      expect(result).toBe('class1 class2 class3')
    })

    it('handles objects with boolean values', () => {
      const result = cn({
        active: true,
        inactive: false,
        visible: true,
      })
      expect(result).toBe('active visible')
    })
  })
})
