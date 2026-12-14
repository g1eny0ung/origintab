import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeBrowser } from 'wxt/testing/fake-browser'

import { createTabGroup } from '../../src/store'
import {
  collectAllTabs,
  collectCurrentAndAdjacentTabs,
  collectCurrentTab,
} from '../../src/utils/background/tabCollection'

vi.mock('../../src/store', () => ({
  createTabGroup: vi.fn(),
  generateId: vi.fn(() => 'saved-browser-group'),
  getLastUserGroup: vi.fn(async () => ({ id: 'default' })),
  getUserGroup: vi.fn(),
}))

vi.mock('../../src/store/localSettings', () => ({
  getLocalSettings: vi.fn(async () => ({})),
}))

function createBrowserTab(
  overrides: Pick<Browser.tabs.Tab, 'id' | 'index' | 'title' | 'url'> &
    Partial<Browser.tabs.Tab>,
) {
  return {
    active: false,
    autoDiscardable: true,
    discarded: false,
    frozen: false,
    groupId: -1,
    highlighted: false,
    incognito: false,
    pinned: false,
    selected: false,
    windowId: 1,
    ...overrides,
  }
}

const windowTabs = [
  createBrowserTab({
    id: 1,
    index: 0,
    pinned: true,
    title: 'Pinned',
    url: 'https://pinned.example',
  }),
  createBrowserTab({
    id: 2,
    index: 1,
    title: 'Left',
    url: 'https://left.example',
  }),
  createBrowserTab({
    active: true,
    id: 3,
    index: 2,
    title: 'Current',
    url: 'https://current.example',
  }),
  createBrowserTab({
    id: 4,
    index: 3,
    title: 'Right',
    url: 'https://right.example',
  }),
  createBrowserTab({
    id: 5,
    index: 4,
    title: 'Blank',
    url: 'about:blank',
  }),
]

describe('tab collection ranges', () => {
  beforeEach(() => {
    fakeBrowser.reset()
    vi.clearAllMocks()
    vi.spyOn(fakeBrowser.tabs, 'query').mockResolvedValue(windowTabs as never)
    vi.spyOn(fakeBrowser.tabs, 'remove').mockResolvedValue()
  })

  it('collects the active tab and valid tabs to its left', async () => {
    await collectCurrentAndAdjacentTabs('left')

    expect(createTabGroup).toHaveBeenCalledWith(
      [
        expect.objectContaining({ title: 'Left' }),
        expect.objectContaining({ title: 'Current' }),
      ],
      'default',
      [],
    )
    expect(fakeBrowser.tabs.remove).toHaveBeenCalledWith([2, 3])
  })

  it('collects the active tab and valid tabs to its right', async () => {
    await collectCurrentAndAdjacentTabs('right', 'work')

    expect(createTabGroup).toHaveBeenCalledWith(
      [
        expect.objectContaining({ title: 'Current' }),
        expect.objectContaining({ title: 'Right' }),
      ],
      'work',
      [],
    )
    expect(fakeBrowser.tabs.remove).toHaveBeenCalledWith([3, 4])
    expect(createTabGroup).toHaveBeenCalledBefore(
      vi.mocked(fakeBrowser.tabs.remove),
    )
  })

  it('does not collect the OriginTab page', async () => {
    vi.mocked(fakeBrowser.tabs.query).mockResolvedValue([
      createBrowserTab({
        active: true,
        id: 3,
        index: 0,
        title: 'OriginTab',
        url: fakeBrowser.runtime.getURL('/origintab.html'),
      }),
    ] as never)

    await collectCurrentTab()

    expect(createTabGroup).not.toHaveBeenCalled()
    expect(fakeBrowser.tabs.remove).not.toHaveBeenCalled()
  })

  it('skips all OriginTab copies using only the current window query', async () => {
    const url = fakeBrowser.runtime.getURL('/origintab.html')
    const manager = createBrowserTab({
      id: 1,
      index: 0,
      title: 'OriginTab',
      url,
    })
    const webUrl = 'https://example.com/origintab.html'
    vi.mocked(fakeBrowser.tabs.query).mockResolvedValue([
      manager,
      { ...manager, id: 2, index: 1, url: `${url}?view=all#tabs` },
      { ...manager, id: 3, index: 2, url: webUrl },
    ] as never)

    await collectAllTabs()

    expect(fakeBrowser.tabs.query).toHaveBeenCalledExactlyOnceWith({
      currentWindow: true,
    })
    expect(createTabGroup).toHaveBeenCalledWith(
      [expect.objectContaining({ url: webUrl })],
      'default',
      [],
    )
    expect(fakeBrowser.tabs.remove).toHaveBeenCalledWith([3])
  })

  it('saves browser tab group metadata before closing grouped tabs', async () => {
    const groupedTabs = [
      createBrowserTab({
        id: 6,
        index: 0,
        groupId: 42,
        title: 'Grouped one',
        url: 'https://grouped-one.example',
      }),
      createBrowserTab({
        active: true,
        id: 7,
        index: 1,
        groupId: 42,
        title: 'Grouped two',
        url: 'https://grouped-two.example',
      }),
    ]

    vi.mocked(fakeBrowser.tabs.query).mockResolvedValue(groupedTabs as never)
    vi.spyOn(fakeBrowser.tabGroups, 'get').mockResolvedValue({
      id: 42,
      title: 'Research',
      color: 'blue',
      collapsed: true,
      shared: false,
      windowId: 1,
    } as never)

    await collectCurrentAndAdjacentTabs('left')

    expect(fakeBrowser.tabGroups.get).toHaveBeenCalledWith(42)
    expect(createTabGroup).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          title: 'Grouped one',
          browserTabGroupId: 'saved-browser-group',
        }),
        expect.objectContaining({
          title: 'Grouped two',
          browserTabGroupId: 'saved-browser-group',
        }),
      ],
      'default',
      [
        {
          id: 'saved-browser-group',
          title: 'Research',
          color: 'blue',
          collapsed: true,
        },
      ],
    )
    expect(fakeBrowser.tabs.remove).toHaveBeenCalledWith([6, 7])
  })

  it('saves grouped tabs as plain tabs when the browser group API is unavailable', async () => {
    const groupedTab = createBrowserTab({
      active: true,
      id: 6,
      index: 0,
      groupId: 42,
      title: 'Grouped',
      url: 'https://grouped.example',
    })
    const originalGet = fakeBrowser.tabGroups.get

    vi.mocked(fakeBrowser.tabs.query).mockResolvedValue([groupedTab] as never)
    Object.defineProperty(fakeBrowser.tabGroups, 'get', {
      configurable: true,
      value: undefined,
    })

    try {
      await collectCurrentAndAdjacentTabs('left')

      expect(createTabGroup).toHaveBeenCalledWith(
        [
          expect.objectContaining({
            title: 'Grouped',
            browserTabGroupId: undefined,
          }),
        ],
        'default',
        [],
      )
      expect(fakeBrowser.tabs.remove).toHaveBeenCalledWith([6])
    } finally {
      Object.defineProperty(fakeBrowser.tabGroups, 'get', {
        configurable: true,
        value: originalGet,
      })
    }
  })

  it('keeps tabs open when browser group metadata cannot be read', async () => {
    const groupedTab = createBrowserTab({
      active: true,
      id: 6,
      index: 0,
      groupId: 42,
      title: 'Grouped',
      url: 'https://grouped.example',
    })
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    vi.mocked(fakeBrowser.tabs.query).mockResolvedValue([groupedTab] as never)
    vi.spyOn(fakeBrowser.tabGroups, 'get').mockRejectedValue(
      new Error('group disappeared'),
    )

    await collectCurrentAndAdjacentTabs('left')

    expect(createTabGroup).not.toHaveBeenCalled()
    expect(fakeBrowser.tabs.remove).not.toHaveBeenCalled()
    consoleError.mockRestore()
  })
})
