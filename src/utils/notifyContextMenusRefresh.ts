export async function notifyContextMenusRefresh() {
  try {
    await browser.runtime.sendMessage({ action: 'refreshContextMenus' })
  } catch {
    // Ignore errors (e.g., background not ready)
  }
}
