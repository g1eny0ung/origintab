import { expect, it, vi } from 'vitest'
import { fakeBrowser } from 'wxt/testing/fake-browser'

import {
  toggleOriginTabSidePanel,
  trackSidePanelState,
} from '../../src/utils/helpers'

it('toggles each window independently and reopens a manually closed panel', async () => {
  const panel = fakeBrowser.sidePanel
  const opened = vi
    .spyOn(panel.onOpened, 'addListener')
    .mockImplementation(() => {})
  const closed = vi
    .spyOn(panel.onClosed, 'addListener')
    .mockImplementation(() => {})
  const open = vi.spyOn(panel, 'open').mockResolvedValue()
  const close = vi.spyOn(panel, 'close').mockResolvedValue()
  trackSidePanelState()

  const [onOpened] = opened.mock.calls[0]!
  const [onClosed] = closed.mock.calls[0]!
  const first = { windowId: 1, path: 'origintab.html' }
  const second = { windowId: 2, path: 'origintab.html' }
  await onOpened(first)
  toggleOriginTabSidePanel(2)
  expect(open).toHaveBeenCalledWith({ windowId: 2 })
  await onOpened(second)

  await onClosed(first)
  toggleOriginTabSidePanel(1)
  expect(open).toHaveBeenCalledWith({ windowId: 1 })
  toggleOriginTabSidePanel(2)
  expect(close).toHaveBeenCalledWith({ windowId: 2 })
})
