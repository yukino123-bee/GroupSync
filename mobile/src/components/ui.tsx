import { Ionicons } from '@expo/vector-icons'
import React, { useState } from 'react'
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native'
import { colors, statusColors } from '../theme'

export function useLayout() {
  const { width } = useWindowDimensions()
  const isCompact = width < 370
  const isWide = width >= 640
  return {
    width,
    isCompact,
    isWide,
    padding: isCompact ? 12 : isWide ? 24 : 16,
    contentContainer: {
      width: '100%' as const,
      maxWidth: 720,
      alignSelf: 'center' as const,
    },
  }
}

export function Logo({ size = 36, showWordmark = true }: { size?: number; showWordmark?: boolean }) {
  return (
    <View style={styles.logoRow}>
      <View style={[styles.logoTile, { width: size, height: size, borderRadius: size * 0.26 }]}>
        <View style={[styles.logoSheet, { width: size * 0.62, height: size * 0.72, borderRadius: size * 0.12 }]}>
          <View style={styles.logoLine1} />
          <View style={styles.logoLine2} />
        </View>
        <Ionicons
          name="attach"
          size={size * 0.54}
          color={colors.teal}
          style={styles.logoClip}
        />
      </View>
      {showWordmark && <Text style={styles.logoWordmark}>GroupSync</Text>}
    </View>
  )
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>
}

export function StatCard({
  label,
  value,
  icon,
  onPress,
  accent,
}: {
  label: string
  value: string | number
  icon?: keyof typeof Ionicons.glyphMap
  onPress?: () => void
  accent?: string
}) {
  const content = (
    <>
      <View style={styles.statTop}>
        {icon && (
          <View style={[styles.statIconWrap, accent ? { backgroundColor: `${accent}18` } : null]}>
            <Ionicons name={icon} size={17} color={accent || colors.teal} />
          </View>
        )}
        <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </Text>
      </View>
      <Text style={styles.statLabel} numberOfLines={1}>
        {label}
      </Text>
    </>
  )

  if (onPress) {
    return (
      <TouchableOpacity style={styles.statCard} onPress={onPress} activeOpacity={0.78}>
        {content}
      </TouchableOpacity>
    )
  }

  return <View style={styles.statCard}>{content}</View>
}

export function StatusBadge({ status }: { status?: string | null }) {
  if (!status) return null
  const key = status.toLowerCase()
  const palette = statusColors[key] || { bg: colors.line, text: colors.muted }
  const label = status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <Text style={[styles.badgeText, { color: palette.text }]}>{label}</Text>
    </View>
  )
}

export function PrimaryButton({
  title,
  onPress,
  loading,
  disabled,
  style,
}: {
  title: string
  onPress: () => void
  loading?: boolean
  disabled?: boolean
  style?: ViewStyle
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={loading || disabled}
      activeOpacity={0.85}
      style={[styles.primaryBtn, (loading || disabled) && styles.btnDisabled, style]}
    >
      {loading ? (
        <ActivityIndicator color="#FFFFFF" size="small" />
      ) : (
        <Text style={styles.primaryBtnText}>{title}</Text>
      )}
    </TouchableOpacity>
  )
}

export function OutlineButton({
  title,
  onPress,
  danger,
  style,
}: {
  title: string
  onPress: () => void
  danger?: boolean
  style?: ViewStyle
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={[
        styles.outlineBtn,
        danger && { borderColor: '#FECACA', backgroundColor: colors.dangerSoft },
        style,
      ]}
    >
      <Text style={[styles.outlineBtnText, danger && { color: colors.danger }]}>{title}</Text>
    </TouchableOpacity>
  )
}

export function Field({
  label,
  style,
  onFocus,
  onBlur,
  ...props
}: TextInputProps & { label: string }) {
  const [focused, setFocused] = useState(false)
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.input}
        style={[
          styles.input,
          focused && styles.inputFocused,
          props.multiline && styles.inputMultiline,
          style,
        ]}
        onFocus={(e) => {
          setFocused(true)
          onFocus?.(e)
        }}
        onBlur={(e) => {
          setFocused(false)
          onBlur?.(e)
        }}
        {...props}
      />
    </View>
  )
}

export function ErrorBanner({ message }: { message?: string | null }) {
  if (!message) return null
  return (
    <View style={styles.errorBanner}>
      <Ionicons name="alert-circle" size={18} color={colors.danger} />
      <Text style={styles.errorText}>{message}</Text>
    </View>
  )
}

export function EmptyState({
  icon = 'folder-open-outline',
  title,
  subtitle,
}: {
  icon?: keyof typeof Ionicons.glyphMap
  title: string
  subtitle?: string
}) {
  return (
    <View style={styles.emptyWrap}>
      <View style={styles.emptyIconBadge}>
        <Ionicons name={icon} size={22} color={colors.teal} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle && <Text style={styles.emptySub}>{subtitle}</Text>}
    </View>
  )
}

export function LoadingView({ label = 'Loading...' }: { label?: string }) {
  return (
    <View style={styles.loadingWrap}>
      <ActivityIndicator size="large" color={colors.teal} />
      <Text style={styles.loadingText}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoTile: {
    backgroundColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  logoSheet: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 4,
    justifyContent: 'center',
    gap: 3,
  },
  logoLine1: { height: 2.5, width: '80%', backgroundColor: colors.teal, borderRadius: 2 },
  logoLine2: { height: 2.5, width: '55%', backgroundColor: colors.tealMint, borderRadius: 2 },
  logoClip: { position: 'absolute', top: -2, right: -2, transform: [{ rotate: '25deg' }] },
  logoWordmark: { fontSize: 20, fontWeight: '800', color: colors.ink, letterSpacing: -0.5 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E6EDF2',
    padding: 16,
    shadowColor: '#0F172A',
    shadowOpacity: 0.03,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  statCard: {
    flex: 1,
    minWidth: 96,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E6EDF2',
    padding: 13,
    shadowColor: '#0F172A',
    shadowOpacity: 0.03,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  statTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  statIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statLabel: { fontSize: 12, color: colors.muted, fontWeight: '600', marginTop: 10 },
  statValue: { fontSize: 22, fontWeight: '800', color: colors.ink, letterSpacing: -0.5 },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.1 },
  primaryBtn: {
    backgroundColor: colors.teal,
    borderRadius: 14,
    minHeight: 48,
    paddingVertical: 13,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.tealDeep,
    shadowOpacity: 0.18,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  btnDisabled: { opacity: 0.6 },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700', letterSpacing: 0.1 },
  outlineBtn: {
    borderWidth: 1.25,
    borderColor: colors.teal,
    borderRadius: 14,
    minHeight: 46,
    paddingVertical: 11,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tealSoft,
  },
  outlineBtnText: { color: colors.tealDark, fontSize: 14, fontWeight: '700' },
  fieldWrap: { marginBottom: 14 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.ink,
  },
  inputFocused: {
    borderColor: colors.teal,
    backgroundColor: colors.surface,
  },
  inputMultiline: { minHeight: 88, textAlignVertical: 'top' },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  errorText: { color: colors.danger, fontSize: 13, flex: 1, fontWeight: '500' },
  emptyWrap: { alignItems: 'center', paddingVertical: 20, paddingHorizontal: 14 },
  emptyIconBadge: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: colors.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { fontSize: 14, fontWeight: '700', color: colors.ink, marginTop: 10 },
  emptySub: { fontSize: 12.5, color: colors.muted, textAlign: 'center', marginTop: 3 },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  loadingText: { marginTop: 10, fontSize: 14, color: colors.muted },
})
