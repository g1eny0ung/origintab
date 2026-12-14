import { notifyContextMenusRefresh } from '@/utils/notifyContextMenusRefresh'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeBrowser } from 'wxt/testing/fake-browser'

import { DEFAULT_GROUP_ID, db, initDefaultGroup } from '../../src/store/base'
import {
  createUserGroup,
  deleteUserGroup,
  getLastUserGroup,
  getUserGroups,
  updateUserGroup,
} from '../../src/store/userGroups'

vi.mock('@/utils/notifyContextMenusRefresh')

describe('userGroups module', () => {
  beforeEach(async () => {
    fakeBrowser.reset()
    await db.delete()
    await db.open()
    vi.clearAllMocks()
  })

  describe('createUserGroup', () => {
    it('should save a user group with a trimmed name and refresh context menus', async () => {
      const group = await createUserGroup('  My Group  ')
      expect(group).toBeDefined()
      expect(group.id).toBeDefined()
      expect(group.name).toBe('My Group')

      const savedGroup = await db.userGroups.get(group.id)
      expect(savedGroup).toEqual(group)
      expect(notifyContextMenusRefresh).toHaveBeenCalled()
    })
  })

  describe('getUserGroups and getLastUserGroup', () => {
    it('should return user groups newest first and find the newest group', async () => {
      const group1 = await createUserGroup('Group 1')
      await new Promise((resolve) => setTimeout(resolve, 2))
      const group2 = await createUserGroup('Group 2')
      await new Promise((resolve) => setTimeout(resolve, 2))
      const group3 = await createUserGroup('Group 3')

      const groups = await getUserGroups()
      expect(groups.length).toBe(3)
      expect(groups[0]!.id).toBe(group3.id)
      expect(groups[1]!.id).toBe(group2.id)
      expect(groups[2]!.id).toBe(group1.id)
      await expect(getLastUserGroup()).resolves.toEqual(group3)
    })

    it('should return an empty list and no newest group when no groups exist', async () => {
      const groups = await getUserGroups()
      expect(groups).toEqual([])
      await expect(getLastUserGroup()).resolves.toBeUndefined()
    })
  })

  describe('updateUserGroup', () => {
    it('should save a trimmed new name and refresh context menus', async () => {
      const group = await createUserGroup('Old Name')
      vi.clearAllMocks()
      await updateUserGroup(group.id, '  New Name  ')

      const updatedGroup = await db.userGroups.get(group.id)
      expect(updatedGroup?.name).toBe('New Name')
      expect(notifyContextMenusRefresh).toHaveBeenCalled()
    })
  })

  describe('deleteUserGroup', () => {
    it('should not delete default group', async () => {
      await initDefaultGroup()
      await expect(deleteUserGroup(DEFAULT_GROUP_ID)).rejects.toThrow(
        'Cannot delete default group',
      )
    })

    it('should remove the user group, move its tabs to default, and refresh context menus', async () => {
      await initDefaultGroup()
      const userGroup = await createUserGroup('Test User Group')

      await db.tabGroups.add({
        id: 'tab-group-1',
        userGroupId: userGroup.id,
        createdAt: Date.now(),
        tabs: [],
      })

      vi.clearAllMocks()
      await deleteUserGroup(userGroup.id)

      await expect(db.userGroups.get(userGroup.id)).resolves.toBeUndefined()
      expect(notifyContextMenusRefresh).toHaveBeenCalled()

      const tabGroup = await db.tabGroups.get('tab-group-1')
      expect(tabGroup?.userGroupId).toBe(DEFAULT_GROUP_ID)
    })
  })
})
