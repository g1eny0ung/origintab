<script lang="ts">
  import { onDestroy, onMount } from 'svelte'
  import { getLocalSettings, localSettings } from '~/store'
  import type { Settings } from '~/store/settings'
  import type { TabGroup, UserGroup } from '~/utils/types'

  import UserGroupItem from './UserGroupItem.svelte'

  interface Props {
    groups: { userGroup: UserGroup; tabGroups: TabGroup[] }[]
    settings: Settings
  }

  let { groups, settings }: Props = $props()

  let defaultUserGroupId = $state<string | undefined>(undefined)
  let unwatchLocalSettings: (() => void) | null = null

  onMount(async () => {
    const initialSettings = await getLocalSettings()
    defaultUserGroupId = initialSettings.defaultUserGroupId

    unwatchLocalSettings = localSettings.watch((newSettings) => {
      defaultUserGroupId = newSettings?.defaultUserGroupId
    })
  })

  onDestroy(() => {
    if (unwatchLocalSettings) {
      unwatchLocalSettings()
    }
  })
</script>

<div class="space-y-4">
  {#each groups as { userGroup, tabGroups } (userGroup.id)}
    <UserGroupItem
      {userGroup}
      {tabGroups}
      isDefaultUserGroup={defaultUserGroupId === userGroup.id}
      {settings}
    />
  {/each}
</div>
