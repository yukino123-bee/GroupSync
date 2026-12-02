import { Ionicons } from '@expo/vector-icons'
import React, { useState } from 'react'
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native'
import api, { setToken } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Card, ErrorBanner, Field, OutlineButton, PrimaryButton, StatusBadge, useLayout } from '../components/ui'
import { colors, errorText } from '../theme'

function initialsOf(name?: string | null): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'GS'
  return parts.slice(0, 2).map((p) => p[0].toUpperCase()).join('')
}

export default function ProfileScreen() {
  const { user, setUser, logout } = useAuth()
  const layout = useLayout()
  const [fullName, setFullName] = useState(user?.full_name || '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [savingName, setSavingName] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)

  const handleSaveName = async () => {
    setError('')
    setSavingName(true)
    try {
      const { data } = await api.patch('/auth/me', { full_name: fullName.trim() })
      setUser(data)
      Alert.alert('Saved', 'Profile name updated.')
    } catch (err) {
      setError(errorText(err, 'Could not update profile'))
    } finally {
      setSavingName(false)
    }
  }

  const handleChangePassword = async () => {
    setError('')
    setSavingPassword(true)
    try {
      const { data } = await api.post('/auth/change-password', {
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      })
      if (data?.access_token) await setToken(data.access_token)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      Alert.alert('Updated', 'Password changed successfully.')
    } catch (err) {
      setError(errorText(err, 'Could not change password'))
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.page}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.page}
        contentContainerStyle={[styles.content, { padding: layout.padding }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={layout.contentContainer}>
          <ErrorBanner message={error} />

          <View style={styles.profileHero}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initialsOf(user?.full_name)}</Text>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.name} numberOfLines={1}>{user?.full_name}</Text>
              <Text style={styles.email} numberOfLines={1}>{user?.email}</Text>
              <View style={{ marginTop: 8 }}>
                <StatusBadge status={user?.role} />
              </View>
            </View>
          </View>

          <Card style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Ionicons name="person-outline" size={18} color={colors.teal} />
              <Text style={styles.sectionTitle}>Edit Profile</Text>
            </View>
            <Field label="Full name" value={fullName} onChangeText={setFullName} />
            <PrimaryButton title="Save Name" onPress={handleSaveName} loading={savingName} />
          </Card>

          <Card style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Ionicons name="lock-closed-outline" size={18} color={colors.teal} />
              <Text style={styles.sectionTitle}>Change Password</Text>
            </View>
            <Field label="Current password" value={currentPassword} onChangeText={setCurrentPassword} secureTextEntry />
            <Field label="New password" value={newPassword} onChangeText={setNewPassword} secureTextEntry />
            <Field label="Confirm new password" value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry />
            <PrimaryButton title="Update Password" onPress={handleChangePassword} loading={savingPassword} />
          </Card>

          <OutlineButton title="Sign Out" danger onPress={logout} style={{ marginTop: 4 }} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  content: { paddingBottom: 36 },
  profileHero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E6EDF2',
    padding: 18,
    marginBottom: 14,
    shadowColor: '#0F172A',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 20, fontWeight: '800', color: '#FFFFFF', letterSpacing: 0.5 },
  name: { fontSize: 18, fontWeight: '800', color: colors.ink },
  email: { fontSize: 13, color: colors.muted, marginTop: 2 },
  sectionCard: { marginBottom: 14 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: colors.ink },
})
