import { Ionicons } from '@expo/vector-icons'
import * as WebBrowser from 'expo-web-browser'
import React, { useState } from 'react'
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { colors } from '../theme'

const AUTH_BRIDGE_URL = 'https://gsync-silk.vercel.app/mobile-google-auth'
const REDIRECT_URI = 'groupsync://auth'

function extractCredential(url: string): string | null {
  const match = url.match(/[?&#]credential=([^&#]+)/)
  if (!match) return null
  try {
    return decodeURIComponent(match[1])
  } catch {
    return match[1]
  }
}

interface Props {
  label?: string
  disabled?: boolean
  onCredential: (credential: string) => Promise<void> | void
  onError?: (message: string) => void
}

export default function GoogleAuthButton({
  label = 'Continue with Google',
  disabled = false,
  onCredential,
  onError,
}: Props) {
  const [opening, setOpening] = useState(false)

  const handlePress = async () => {
    if (disabled || opening) return
    setOpening(true)
    try {
      const result = await WebBrowser.openAuthSessionAsync(AUTH_BRIDGE_URL, REDIRECT_URI)
      if (result.type === 'success' && result.url) {
        const credential = extractCredential(result.url)
        if (!credential) {
          onError?.('Google sign-in did not return a credential. Please try again.')
          return
        }
        await onCredential(credential)
      }
    } catch {
      onError?.('Could not open Google sign-in. Please check your connection and try again.')
    } finally {
      setOpening(false)
    }
  }

  const busy = disabled || opening

  return (
    <View style={styles.wrap}>
      <TouchableOpacity
        activeOpacity={0.85}
        disabled={busy}
        onPress={handlePress}
        style={[styles.btn, busy && styles.btnDisabled]}
      >
        {opening ? (
          <ActivityIndicator size="small" color={colors.teal} />
        ) : (
          <Ionicons name="logo-google" size={18} color="#DB4437" />
        )}
        <Text style={styles.btnText}>{opening ? 'Opening Google...' : label}</Text>
      </TouchableOpacity>
      <View style={styles.dividerRow}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>OR USE EMAIL</Text>
        <View style={styles.dividerLine} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 14 },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  btnDisabled: { opacity: 0.6 },
  btnText: { fontSize: 14, fontWeight: '700', color: colors.ink },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.line },
  dividerText: { fontSize: 11, fontWeight: '700', color: colors.muted, letterSpacing: 0.6 },
})
