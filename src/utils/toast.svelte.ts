export let toasts = $state<{
  value: {
    id: number
    message: string
    type: ToastType
  }[]
}>({
  value: [],
})

let nextToastId = 0

export function showToast(message: string, type: ToastType = 'success') {
  const id = nextToastId++
  toasts.value = [...toasts.value, { id, message, type }]
  setTimeout(() => {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }, 3000)
}
