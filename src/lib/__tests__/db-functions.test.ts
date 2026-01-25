import { EmailQueueItem } from '@/types/email-queue'

describe('db functions', () => {
  it('insertEmailQueue inserts and returns item', async () => {
    const item: EmailQueueItem = {
      id: 1,
      recipientEmail: 'test@example.com',
      recipientName: 'Test',
      subject: 'Hi',
      message: 'Hello',
      certificateImage: 'data',
      status: 'pending',
      errorMessage: null,
      createdAt: new Date().toISOString(),
      sentAt: null,
    }

    const mockReturning = jest.fn().mockResolvedValue([item])
    const mockValues = jest.fn().mockReturnValue({ returning: mockReturning })
    const mockInsert = jest.fn().mockReturnValue({ values: mockValues })

    jest.isolateModules(() => {
      jest.doMock('@/lib/db/client', () => ({ db: { insert: mockInsert } }))
      const { insertEmailQueue } = require('@/lib/db')

      return insertEmailQueue({ recipientEmail: item.recipientEmail, recipientName: item.recipientName, subject: item.subject, message: item.message, certificateImage: item.certificateImage }).then((res: any) => {
        expect(mockInsert).toHaveBeenCalled()
        expect(mockValues).toHaveBeenCalled()
        expect(mockReturning).toHaveBeenCalled()
        expect(res).toEqual(item)
      })
    })
  })

  it('getEmailQueue returns items', async () => {
    const items = [{ id: 1, recipientEmail: 'a@b.com' }]
    const mockLimit = jest.fn().mockResolvedValue(items)
    const mockOrderBy = jest.fn().mockReturnValue({ limit: mockLimit })
    const mockFrom = jest.fn().mockReturnValue({ orderBy: mockOrderBy })
    const mockSelect = jest.fn().mockReturnValue({ from: mockFrom })

    jest.isolateModules(() => {
      jest.doMock('@/lib/db/client', () => ({ db: { select: mockSelect } }))
      const { getEmailQueue } = require('@/lib/db')

      return getEmailQueue().then((res: any) => {
        expect(mockSelect).toHaveBeenCalled()
        expect(res).toEqual(items)
      })
    })
  })

  it('updateEmailQueueStatus updates and returns item', async () => {
    const updated = { id: 1, status: 'sent' }
    const mockReturning = jest.fn().mockResolvedValue([updated])
    const mockWhere = jest.fn().mockReturnValue({ returning: mockReturning })
    const mockSet = jest.fn().mockReturnValue({ where: mockWhere })
    const mockUpdate = jest.fn().mockReturnValue({ set: mockSet })

    jest.isolateModules(() => {
      jest.doMock('@/lib/db/client', () => ({ db: { update: mockUpdate } }))
      const { updateEmailQueueStatus } = require('@/lib/db')

      return updateEmailQueueStatus({ id: 1, status: 'sent' }).then((res: any) => {
        expect(mockUpdate).toHaveBeenCalled()
        expect(mockSet).toHaveBeenCalled()
        expect(mockWhere).toHaveBeenCalled()
        expect(res).toEqual(updated)
      })
    })
  })

  it('deleteEmailQueue calls delete', async () => {
    const mockWhere = jest.fn().mockResolvedValue(undefined)
    const mockDelete = jest.fn().mockReturnValue({ where: mockWhere })

    jest.isolateModules(() => {
      jest.doMock('@/lib/db/client', () => ({ db: { delete: mockDelete } }))
      const { deleteEmailQueue } = require('@/lib/db')

      return deleteEmailQueue(1).then(() => {
        expect(mockDelete).toHaveBeenCalled()
        expect(mockWhere).toHaveBeenCalled()
      })
    })
  })

  it('getEmailQueueStats returns stats', async () => {
    const stats = { total: 10, pending: 2, sent: 7, failed: 1 }
    const mockFrom = jest.fn().mockResolvedValue([stats])
    const mockSelect = jest.fn().mockReturnValue({ from: mockFrom })

    jest.isolateModules(() => {
      jest.doMock('@/lib/db/client', () => ({ db: { select: mockSelect } }))
      const { getEmailQueueStats } = require('@/lib/db')

      return getEmailQueueStats().then((res: any) => {
        expect(mockSelect).toHaveBeenCalled()
        expect(res).toEqual(stats)
      })
    })
  })

  it('testConnection returns true when select succeeds', async () => {
    const mockLimit = jest.fn().mockResolvedValue([{}])
    const mockFrom = jest.fn().mockReturnValue({ limit: mockLimit })
    const mockSelect = jest.fn().mockReturnValue({ from: mockFrom })

    jest.isolateModules(() => {
      jest.doMock('@/lib/db/client', () => ({ db: { select: mockSelect } }))
      const { testConnection } = require('@/lib/db')

      return testConnection().then((res: any) => {
        expect(res).toBe(true)
      })
    })
  })

  it('testConnection returns false on error', async () => {
    const mockSelect = jest.fn().mockImplementation(() => { throw new Error('fail') })

    jest.isolateModules(() => {
      jest.doMock('@/lib/db/client', () => ({ db: { select: mockSelect } }))
      const { testConnection } = require('@/lib/db')

      return testConnection().then((res: any) => {
        expect(res).toBe(false)
      })
    })
  })
})
