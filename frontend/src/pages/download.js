import api from '../api/client'

// Files need the auth header, so a plain <a href> can't be used
export async function download(url, filename) {
  const { data } = await api.get(url, { responseType: 'blob' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(data)
  a.download = filename
  a.click()
  URL.revokeObjectURL(a.href)
}
