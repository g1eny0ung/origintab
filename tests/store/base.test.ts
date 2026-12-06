import { beforeEach, describe, expect, it } from 'vitest'

import {
  DEFAULT_GROUP_ID,
  db,
  generateId,
  initDefaultGroup,
} from '../../src/store/base'

describe('base module', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
  })

  describe('generateId', () => {
    it('should generate unique IDs with a timestamp prefix', () => {
      const id1 = generateId()
      const id2 = generateId()
      expect(id1).not.toBe(id2)
      expect(typeof id1).toBe('string')
      const parts = id1.split('-')
      expect(parts.length).toBeGreaterThan(1)
      expect(parts[0]!.length).toBeGreaterThan(10)
    })
  })

  describe('initDefaultGroup', () => {
    it('should create default group when no groups exist', async () => {
      await initDefaultGroup()
      const count = await db.userGroups.count()
      expect(count).toBe(1)

      const defaultGroup = await db.userGroups.get(DEFAULT_GROUP_ID)
      expect(defaultGroup).toBeDefined()
      expect(defaultGroup?.name).toBe('Default')
    })

    it('should not create default group when groups already exist', async () => {
      await db.userGroups.add({
        id: 'test-group',
        name: 'Test Group',
        createdAt: Date.now(),
      })

      await initDefaultGroup()
      const count = await db.userGroups.count()
      expect(count).toBe(1)

      const defaultGroup = await db.userGroups.get(DEFAULT_GROUP_ID)
      expect(defaultGroup).toBeUndefined()
    })
  })
})
