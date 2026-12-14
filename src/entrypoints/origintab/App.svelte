<script lang="ts">
  import Toasts from '@/components/ui/Toasts.svelte'
  import {
    Archive,
    Check,
    Download,
    ExternalLink,
    FolderOutput,
    Menu,
    Plus,
    RotateCcw,
    SettingsIcon,
    Trash2,
    Upload,
    X,
  } from '@lucide/svelte'
  import { liveQuery } from 'dexie'
  import { onMount, untrack } from 'svelte'
  import ExportModal from '~/components/ExportModal.svelte'
  import ImportModal from '~/components/ImportModal.svelte'
  import TabSearch from '~/components/TabSearch.svelte'
  import UserGroupList from '~/components/UserGroupList.svelte'
  import Changelog from '~/components/ui/Changelog.svelte'
  import ConfirmDialog from '~/components/ui/ConfirmDialog.svelte'
  import Dialog from '~/components/ui/Dialog.svelte'
  import {
    DEFAULT_GROUP_ID,
    clearAllData,
    createUserGroup,
    defaultSettings,
    getSettings,
    moveSelectedTabsToUserGroup,
    removeSelectedTabs,
    restoreSelectedTabs,
    watchSettings,
  } from '~/store'
  import { db } from '~/store/base'
  import { openConfirm } from '~/utils/confirm.svelte'
  import { showToast } from '~/utils/toast.svelte'
  import { RestoreAction, type TabGroup } from '~/utils/types'

  import {
    createTabSelectionController,
    setTabSelectionContext,
  } from './selection.svelte'

  // Use liveQuery for reactive data fetching
  let userGroups = liveQuery(() =>
    db.userGroups.orderBy('createdAt').reverse().toArray(),
  )
  let tabGroups = liveQuery(() =>
    db.tabGroups.orderBy('createdAt').reverse().toArray(),
  )

  let settings = $state(defaultSettings)

  const navActions = $derived([
    { key: 'import' as const, icon: Upload, run: handleOpenImportModal },
    ...($tabGroups?.length
      ? [
          {
            key: 'export' as const,
            icon: Download,
            run: handleOpenExportModal,
          },
          { key: 'clear' as const, icon: Trash2, run: handleClearAll },
        ]
      : []),
    {
      key: 'settings' as const,
      icon: SettingsIcon,
      run: () => browser.runtime.openOptionsPage(),
    },
  ])

  // Import modal
  let importModalId = 'import-modal'
  let importText = $state('')
  let importTargetGroupId = $state(DEFAULT_GROUP_ID)

  // Export modal
  let exportModalId = 'export-modal'
  let selectedUserGroupId = $state('')

  let selectModalId = 'select-tabs-modal'
  let moveError = $state('')

  // New group input
  let showNewGroupInput = $state(false)
  let newGroupName = $state('')
  let newGroupInputRef: HTMLInputElement | null = $state(null)
  const selection = setTabSelectionContext(createTabSelectionController())
  const hasMoveTarget = $derived(
    $userGroups?.some((group) => group.id === selection.moveTargetUserGroupId),
  )
  const pageGroups = $derived.by(() => {
    const groups = ($userGroups ?? []).map((userGroup) => ({
      userGroup,
      tabGroups: [] as TabGroup[],
    }))
    const byUser = new Map(
      groups.map(({ userGroup, tabGroups }) => [userGroup.id, tabGroups]),
    )
    for (const group of $tabGroups ?? []) {
      byUser.get(group.userGroupId)?.push(group)
    }
    return groups
  })
  const orderedTabGroupsByPage = $derived(
    pageGroups.flatMap(({ tabGroups }) => tabGroups),
  )

  async function loadSettings() {
    try {
      settings = await getSettings()
    } catch (error) {
      showToast(browser.i18n.getMessage('failedToLoadSettings'), 'error')
    }
  }

  // Create new user group - liveQuery will auto-refresh
  async function handleCreateUserGroup() {
    const name = newGroupName.trim()
    if (!name) {
      return
    }

    if (name === 'Default') {
      showToast(browser.i18n.getMessage('defaultGroupCannotBeCreated'), 'error')
      return
    }

    try {
      await createUserGroup(name)

      showToast(browser.i18n.getMessage('groupCreated'))

      clearNewGroup()
    } catch (error) {
      showToast(browser.i18n.getMessage('failedToCreateGroup'), 'error')
    }
  }

  function clearNewGroup() {
    showNewGroupInput = false
    newGroupName = ''
  }

  function handleNewGroupKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      handleCreateUserGroup()
    } else if (e.key === 'Escape') {
      clearNewGroup()
    }
  }

  $effect(() => {
    if (showNewGroupInput && newGroupInputRef) {
      newGroupInputRef.focus()
    }
  })

  $effect(() => {
    // Reconcile only when the page data changes, not on each checkbox click.
    const groups = orderedTabGroupsByPage
    untrack(() => selection.reconcile(groups))
  })

  // Clear all data - liveQuery will auto-refresh
  function handleClearAll() {
    openConfirm({
      title: browser.i18n.getMessage('clearAllTitle'),
      message: browser.i18n.getMessage('clearAllConfirm'),
      onConfirm: async () => {
        try {
          await clearAllData()

          showToast(browser.i18n.getMessage('allTabsCleared'))
        } catch (error) {
          showToast(browser.i18n.getMessage('failedToClearAllTabs'), 'error')
        }
      },
    })
  }

  function handleOpenImportModal() {
    const dialog = document.getElementById(importModalId) as HTMLDialogElement
    dialog.showModal()
  }

  // Export tabs - open modal
  function handleOpenExportModal() {
    selectedUserGroupId = 'all'
    const dialog = document.getElementById(exportModalId) as HTMLDialogElement
    dialog.showModal()
  }

  function clearExport() {
    selectedUserGroupId = ''
  }

  function openSelectModal() {
    moveError = ''
    const [firstUserGroup] = $userGroups
    if (!hasMoveTarget && firstUserGroup) {
      selection.setMoveTargetUserGroupId(firstUserGroup.id)
    }

    const dialog = document.getElementById(selectModalId) as HTMLDialogElement
    dialog.showModal()
  }

  async function handleMoveSelectedTabs() {
    moveError = ''
    const orderedSelection = selection.getOrderedSelection(
      orderedTabGroupsByPage,
    )

    if (orderedSelection.length === 0) {
      return null
    }

    try {
      await moveSelectedTabsToUserGroup(
        orderedSelection,
        selection.moveTargetUserGroupId,
      )
      selection.clear()
      showToast(browser.i18n.getMessage('tabsMoved'))
    } catch {
      moveError = browser.i18n.getMessage('moveTabsFailed')
      return null
    }
  }

  async function handleRestoreSelectedTabs(remove: boolean) {
    const orderedSelection = selection.getOrderedSelection(
      orderedTabGroupsByPage,
    )

    try {
      await restoreSelectedTabs(orderedSelection, {
        remove,
        active: settings.restoreAction === RestoreAction.OpenAndJump,
      })
      selection.clear()
      showToast(browser.i18n.getMessage('tabsRestored'))
    } catch {
      showToast(browser.i18n.getMessage('restoreFailed'), 'error')
    }
  }

  async function handleDeleteSelectedTabs() {
    const doDelete = async () => {
      try {
        await removeSelectedTabs(selection.selectedTabs)
        selection.clear()
        showToast(browser.i18n.getMessage('tabDeleted'))
      } catch {
        showToast(browser.i18n.getMessage('deleteFailed'), 'error')
      }
    }

    if (settings.confirmBeforeDelete) {
      openConfirm({
        title: browser.i18n.getMessage('deleteSelectedTabsTitle'),
        message: browser.i18n.getMessage('deleteSelectedTabsConfirm'),
        onConfirm: doDelete,
      })
      return
    }

    await doDelete()
  }

  function clearImport() {
    importText = ''
    importTargetGroupId = DEFAULT_GROUP_ID
  }

  onMount(() => {
    loadSettings()
    return watchSettings((value) => (settings = value))
  })
</script>

{#snippet navigationItems(inMenu: boolean)}
  {#each navActions as action (action.key)}
    <li>
      <button
        class={[
          !inMenu && 'btn btn-ghost btn-sm',
          action.key === 'clear' && 'hover:bg-warning',
        ]}
        aria-label={browser.i18n.getMessage(action.key)}
        title={browser.i18n.getMessage(action.key)}
        onclick={() => {
          if (inMenu && document.activeElement instanceof HTMLElement) {
            document.activeElement.blur()
          }
          action.run()
        }}
      >
        <action.icon size={16} />
        <span class={inMenu ? undefined : 'hidden md:inline'}>
          {browser.i18n.getMessage(action.key)}
        </span>
      </button>
    </li>
  {/each}
{/snippet}

<div class="min-h-screen">
  <!-- Header -->
  <header
    class="sticky top-0 z-40 bg-base-100/80 backdrop-blur border-b border-base-200"
  >
    <div class="max-w-5xl mx-auto p-4">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <img
            src="/origintab.svg"
            alt="OriginTab"
            class="w-7 h-7 sm:w-12 sm:h-12"
          />
          <div>
            <h1 class="text-sm sm:text-xl font-bold">OriginTab</h1>
            <p class="text-sm text-base-content/60 hidden sm:block">
              {browser.i18n.getMessage('extDescription')}
            </p>
          </div>
        </div>
        <div class="flex items-center gap-1 sm:gap-2">
          <Changelog />
          <ul class="hidden items-center gap-2 sm:flex">
            {@render navigationItems(false)}
          </ul>
          <div class="dropdown dropdown-hover dropdown-end sm:hidden">
            <button
              class="btn btn-ghost btn-sm btn-square"
              aria-label={browser.i18n.getMessage('menu')}
              aria-controls="nav-menu"
            >
              <Menu size={16} />
            </button>
            <ul
              id="nav-menu"
              tabindex="-1"
              class="dropdown-content menu menu-sm w-max p-2 rounded-box bg-base-100 shadow-sm border border-base-200 z-10"
            >
              {@render navigationItems(true)}
            </ul>
          </div>
        </div>
      </div>
    </div>
  </header>

  <main
    class={[
      'max-w-5xl mx-auto px-4 py-6',
      selection.selectedCount > 0 && 'pb-32',
    ]}
  >
    {#if !$userGroups || ($userGroups.length === 1 && (!$tabGroups || $tabGroups.length === 0))}
      <!-- Empty state -->
      <div class="flex flex-col items-center justify-center py-20 text-center">
        <div class="p-6 rounded-full mb-4">
          <Archive size={48} class="text-base-content/80" />
        </div>
        <h2 class="text-xl font-semibold mb-2">
          {browser.i18n.getMessage('noSavedTabs')}
        </h2>
        <p class="text-sm text-base-content/60 max-w-md">
          {browser.i18n.getMessage('emptyStateMessage')}
        </p>
      </div>
    {:else}
      <!-- New Group Input -->
      <div
        class={[
          'mb-4 flex items-center justify-between gap-2',
          showNewGroupInput && 'max-sm:flex-wrap',
        ]}
      >
        {#if showNewGroupInput}
          <div class="flex min-w-0 flex-1 items-center gap-2 max-sm:basis-full">
            <input
              type="text"
              class="input input-sm min-w-0 flex-1 max-w-xs"
              placeholder={browser.i18n.getMessage('groupNamePlaceholder')}
              bind:value={newGroupName}
              bind:this={newGroupInputRef}
              onkeydown={handleNewGroupKeydown}
            />
            <button
              class="btn btn-primary btn-sm"
              onclick={handleCreateUserGroup}
            >
              <Check size={16} />
            </button>
            <button class="btn btn-ghost btn-sm" onclick={clearNewGroup}>
              <X size={16} />
            </button>
          </div>
        {:else}
          <button
            class="btn btn-ghost btn-sm shrink-0"
            onclick={() => (showNewGroupInput = true)}
          >
            <Plus size={16} />
            {browser.i18n.getMessage('newGroup')}
          </button>
        {/if}
        <TabSearch tabGroups={orderedTabGroupsByPage} {settings} />
      </div>

      <UserGroupList groups={pageGroups} {settings} />
    {/if}
  </main>
</div>

<ImportModal
  id={importModalId}
  userGroups={$userGroups || []}
  bind:importText
  bind:targetGroupId={importTargetGroupId}
  onCancel={clearImport}
/>

<ExportModal
  id={exportModalId}
  userGroups={$userGroups || []}
  bind:selectedUserGroupId
  onCancel={clearExport}
/>

<Dialog
  id={selectModalId}
  confirmDisabled={!hasMoveTarget || selection.selectedCount === 0}
  onConfirm={handleMoveSelectedTabs}
>
  <h3 class="font-bold text-lg">{browser.i18n.getMessage('moveTabs')}</h3>

  <div class="my-4 space-y-3">
    <p class="text-sm text-base-content/70">
      {browser.i18n.getMessage('moveSelectedTabsTo', [
        selection.selectedCount.toString(),
        browser.i18n.getMessage(
          selection.selectedCount === 1 ? 'tabSingular' : 'tabPlural',
        ),
      ])}
    </p>

    <select
      class="select"
      value={selection.moveTargetUserGroupId}
      onchange={(e) =>
        selection.setMoveTargetUserGroupId(
          (e.currentTarget as HTMLSelectElement).value,
        )}
    >
      {#each $userGroups as group (group.id)}
        <option value={group.id}>{group.name}</option>
      {/each}
    </select>

    {#if moveError}
      <p role="alert" class="text-sm text-error">{moveError}</p>
    {/if}
  </div>
</Dialog>

{#if selection.selectedCount > 0}
  <div
    class="fixed bottom-8 left-1/2 z-40 w-max max-w-full px-4 space-y-2 -translate-x-1/2 transition-transform enter-screen"
  >
    <div
      class="flex gap-2 overflow-x-auto overscroll-x-contain bg-base-100 rounded-box border border-base-200 p-2 shadow-xl [&>*]:shrink-0"
    >
      <button class="btn btn-sm btn-ghost" onclick={openSelectModal}>
        <FolderOutput size={14} />
        {browser.i18n.getMessage('moveTo')}
      </button>

      <button
        class="btn btn-sm btn-ghost"
        onclick={() => handleRestoreSelectedTabs(true)}
      >
        <RotateCcw size={14} />
        {browser.i18n.getMessage('restore')}
      </button>

      <button
        class="btn btn-sm btn-ghost"
        onclick={() => handleRestoreSelectedTabs(false)}
      >
        <ExternalLink size={14} />
        {browser.i18n.getMessage('restoreAndPreserve')}
      </button>

      <button
        class="btn btn-sm btn-ghost hover:btn-error hover:text-white"
        onclick={handleDeleteSelectedTabs}
      >
        <Trash2 size={14} />
        {browser.i18n.getMessage('delete')}
      </button>

      <button
        class="btn btn-sm btn-ghost btn-square"
        aria-label={browser.i18n.getMessage('cancel')}
        title={browser.i18n.getMessage('cancel')}
        onclick={selection.clear}
      >
        <X size={14} />
      </button>
    </div>
  </div>
{/if}

<ConfirmDialog />
<Toasts />

<style>
  @keyframes enter {
    0% {
      transform: translateY(10vh);
      opacity: 0;
    }
    100% {
      transform: translateY(0);
    }
  }

  .enter-screen {
    animation: enter 0.3s ease-in-out;
  }
</style>
