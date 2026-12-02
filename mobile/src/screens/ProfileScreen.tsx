import React, { useState } from 'react'
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native'
import api, { getApiBaseUrl, setApiBaseUrl, setToken } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Card, ErrorBanner, Field, OutlineButton, PrimaryButton, StatusBadge } from '../components/ui'
import { colors, errorText } from '../theme'

export default function ProfileScreen() {
  const { user, setUser, logout } = useAuth()
  const [fullName, setFullName] = useState(user?.full_name || '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [apiUrl, setApiUrl] = useState(getApiBaseUrl())
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSaveName = async () => {
    setError('')
    setSaving(true)
    try {
      const { data } = await api.patch('/auth/me', { full_name: fullName.trim() })
      setUser(data)
      Alert.alert('Saved', 'Profile name updated.')
    } catch (err) {
      setError(errorText(err, 'Could not update profile'))
    } finally {
      setSaving(false)
    }
  }

  const handleChangePassword = async () => {
    setError('')
    setSaving(true)
    try {
      const { data } = await api.post('/auth/change-password', {
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      })
      if (data?.access_token) await setToken(data.access_token)
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('')
      Alert.alert('Updated', 'Password changed successfully.')
    } catch (err) {
      setError(errorText(err, 'Could not change password'))
    } finally {
      setSaving(false)
    }
  }

  const handleSaveApiUrl = async () => {
    await setApiBaseUrl(apiUrl)
    Alert.alert('Saved', `Backend API URL set to ${apiUrl}`)
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <ErrorBanner message={error} />

      <Card style={{ marginBottom: 14 }}>
        <View style={styles.row}>
          <View>
            <Text style={styles.name}>{user?.full_name}</Text>
            <Text style={styles.email}>{user?.email}</Text>
          </View>
          <StatusBadge status={user?.role} />
        </View>
      </Card>

      <Card style={{ marginBottom: 14 }}>
        <Text style={styles.sectionTitle}>Edit Profile</Text>
        <Field label="Full name" value={fullName} onChangeText={setFullName} />
        <PrimaryButton title="Save Name" onPress={handleSaveName} loading={saving} />
      </Card>

      <Card style={{ marginBottom: 14 }}>
        <Text style={styles.sectionTitle}>Change Password</Text>
        <Field label="Current password" value={currentPassword} onChangeText={setCurrentPassword} secureTextEntry />
        <Field label="New password" value={newPassword} onChangeText={setNewPassword} secureTextEntry />
        <Field label="Confirm new password" value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry />
        <PrimaryButton title="Update Password" onPress={handleChangePassword} loading={saving} />
      </Card>

      <Card style={{ marginBottom: 14 }}>
        <Text style={styles.sectionTitle}>Backend Server URL</Text>
        <Field label="API Base URL" value={apiUrl} onChangeText={setApiUrl} autoCapitalize="none" />
        <OutlineButton title="Save API URL" onPress={handleSaveApiUrl} />
      </Card>

      <OutlineButton title="Sign Out" danger onPress={logout} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 32 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 18, fontWeight: '800', color: colors.ink },
  email: { fontSize: 13, color: colors.muted, marginTop: 2 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.ink, marginBottom: 10 },
})
