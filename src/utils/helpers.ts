import { getSettings } from '@/store/settings'

export function clampIndex(index: number, length: number) {
  return Math.max(0, Math.min(index, length))
}

export function urlHostname(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

// Get OriginTab page URL
export function getOriginTabUrl(): string {
  return browser.runtime.getURL('/origintab.html')
}

// Check if OriginTab page is already open
export async function findOriginTab() {
  const tabs = await browser.tabs.query({})
  const originTabUrl = getOriginTabUrl()
  const originTab = tabs.find((tab) => tab.url?.startsWith(originTabUrl))
  return originTab?.id
}

export async function createOriginTab(options?: { active?: boolean }) {
  const { active = false } = options || {}

  return browser.tabs.create({
    url: getOriginTabUrl(),
    active,
    pinned: true,
    index: 0, // Place at leftmost
  })
}

export async function initOriginTab() {
  try {
    const settings = await getSettings()
    if (settings.autoOpenOnStartup === false) {
      return
    }

    const originTab = await findOriginTab()

    if (originTab) {
      // If exists, pin it
      await browser.tabs.update(originTab, { pinned: true })
    } else {
      await createOriginTab()
    }
  } catch (error) {
    console.error('Failed to open OriginTab on startup:', error)
  }
}

export async function returnOriginTab() {
  try {
    const originTab = await findOriginTab()

    if (originTab) {
      await browser.tabs.update(originTab, { active: true })
    } else {
      await createOriginTab({ active: true })
    }
  } catch (error) {
    console.error('Failed to return OriginTab:', error)
  }
}

function sidePanelKey(windowId: number) {
  return `sidePanelOpen:${windowId}`
}

export function trackSidePanelState() {
  // Chrome can restart the worker while the panel is still open.
  browser.sidePanel?.onOpened?.addListener(({ windowId }) =>
    browser.storage.session.set({ [sidePanelKey(windowId)]: true }),
  )
  browser.sidePanel?.onClosed?.addListener(({ windowId }) =>
    browser.storage.session.remove(sidePanelKey(windowId)),
  )
}

export function toggleOriginTabSidePanel(windowId?: number) {
  if (import.meta.env.BROWSER === 'firefox') {
    browser.sidebarAction.toggle()
    return
  }

  if (windowId === undefined) {
    return
  }

  const key = sidePanelKey(windowId)
  // Keep open() in the first Chrome API callback to retain the shortcut gesture.
  browser.storage.session.get(key, async (state) => {
    try {
      if (state[key]) {
        await browser.sidePanel.close({ windowId })
        // Chrome 141 supports close() but does not emit onClosed.
        if (!browser.sidePanel.onClosed) {
          await browser.storage.session.remove(key)
        }
      } else {
        await browser.sidePanel.open({ windowId })
      }
    } catch (error) {
      console.error('Failed to toggle OriginTab side panel:', error)
    }
  })
}
