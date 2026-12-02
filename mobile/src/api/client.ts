import AsyncStorage from '@react-native-async-storage/async-storage'
import axios from 'axios'
import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

const TOKEN_KEY = 'gs_token'
const API_URL_KEY = 'gs_api_url'
const useSecureStore = Platform.OS !== 'web'

const rawBaseUrl = (
  process.env.EXPO_PUBLIC_API_URL || 'https://groupsync-7nif.onrender.com/api'
)
  .trim()
  .replace(/\/+$/, '')
const defaultBaseUrl = rawBaseUrl.endsWith('/api') ? rawBaseUrl : `${rawBaseUrl}/api`

let cachedToken: string | null = null
let onExpiredCallback: (() => void) | null = null

export const api = axios.create({
  baseURL: defaultBaseUrl,
  timeout: 30000,
})

export function setOnSessionExpired(cb: () => void) {
  onExpiredCallback = cb
}

export async function initApiConfig(): Promise<string> {
  const custom = await AsyncStorage.getItem(API_URL_KEY)
  if (custom) {
    api.defaults.baseURL = custom
  }
  return api.defaults.baseURL || defaultBaseUrl
}

export async function setApiBaseUrl(url: string): Promise<void> {
  const cleaned = url.trim().replace(/\/+$/, '')
  api.defaults.baseURL = cleaned
  await AsyncStorage.setItem(API_URL_KEY, cleaned)
}

export function getApiBaseUrl(): string {
  return api.defaults.baseURL || defaultBaseUrl
}

export async function getToken(): Promise<string | null> {
  if (cachedToken) return cachedToken
  if (useSecureStore) {
    let token = await SecureStore.getItemAsync(TOKEN_KEY)
    if (!token) {
      // One-time migration from legacy AsyncStorage
      const legacy = await AsyncStorage.getItem(TOKEN_KEY)
      if (legacy) {
        await SecureStore.setItemAsync(TOKEN_KEY, legacy)
        await AsyncStorage.removeItem(TOKEN_KEY)
        token = legacy
      }
    }
    cachedToken = token
    return cachedToken
  }
  cachedToken = await AsyncStorage.getItem(TOKEN_KEY)
  return cachedToken
}

export async function setToken(token: string): Promise<void> {
  cachedToken = token
  if (useSecureStore) {
    await SecureStore.setItemAsync(TOKEN_KEY, token)
    await AsyncStorage.removeItem(TOKEN_KEY)
  } else {
    await AsyncStorage.setItem(TOKEN_KEY, token)
  }
}

export async function clearToken(): Promise<void> {
  cachedToken = null
  if (useSecureStore) {
    await SecureStore.deleteItemAsync(TOKEN_KEY)
  }
  await AsyncStorage.removeItem(TOKEN_KEY)
}

api.interceptors.request.use(async (config) => {
  const token = await getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const url = err.config?.url || ''
    if (
      err.response?.status === 401 &&
      (await getToken()) &&
      !url.startsWith('/auth/login') &&
      !url.startsWith('/auth/register')
    ) {
      await clearToken()
      onExpiredCallback?.()
    }
    return Promise.reject(err)
  },
)

export default api
