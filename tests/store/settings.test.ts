import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeBrowser } from 'wxt/testing/fake-browser'

import {
  defaultSettings,
  getSettings,
  resetSettings,
  updateSettings,
  watchSettings,
} from '../../src/store/settings'
import {
  ClickAction,
  RestoreAction,
  UrlDisplayMode,
} from '../../src/utils/types'

describe('settings module', () => {
  beforeEach(async () => {
    fakeBrowser.reset()
    await resetSettings()
  })

  describe('updateSettings', () => {
    it('should update specified settings and preserve other values', async () => {
      const updates = {
        autoOpenOnStartup: false,
        clickAction: ClickAction.SaveAll,
      }

      await updateSettings({ confirmBeforeDelete: false })
      const partialSettings = await getSettings()
      expect(partialSettings.confirmBeforeDelete).toBe(false)
      expect(partialSettings.autoOpenOnStartup).toBe(true)

      await updateSettings(updates)
      const settings = await getSettings()

      expect(settings.confirmBeforeDelete).toBe(false)

      expect(settings.autoOpenOnStartup).toBe(false)
      expect(settings.clickAction).toBe(ClickAction.SaveAll)
      await expect(fakeBrowser.storage.sync.get('settings')).resolves.toEqual({
        settings,
      })
    })
  })

  it('updates subscribers when a partial synced record arrives', async () => {
    const onChange = vi.fn()
    const unwatch = watchSettings(onChange)
    try {
      await fakeBrowser.storage.sync.set({
        settings: { confirmBeforeDelete: false },
      })
      expect(onChange).toHaveBeenCalledWith({
        ...defaultSettings,
        confirmBeforeDelete: false,
      })
    } finally {
      unwatch()
    }
  })

  describe('resetSettings', () => {
    it('should reset settings to default', async () => {
      await updateSettings({ autoOpenOnStartup: false })
      await resetSettings()
      const settings = await getSettings()

      expect(settings).toEqual(defaultSettings)
    })
  })

  describe('defaultSettings', () => {
    it('should have correct default values', () => {
      expect(defaultSettings.autoOpenOnStartup).toBe(true)
      expect(defaultSettings.confirmBeforeDelete).toBe(true)
      expect(defaultSettings.clickAction).toBe(ClickAction.ShowPopup)
      expect(defaultSettings.urlDisplayMode).toBe(UrlDisplayMode.None)
      expect(defaultSettings.restoreAction).toBe(RestoreAction.OpenWithoutJump)
      expect(defaultSettings.openGroupInNewWindow).toBe(true)
    })
  })
})
