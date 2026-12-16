import React, { useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import api from '../api/client'
import { Card, ErrorBanner, Field, Logo, PrimaryButton } from '../components/ui'
import { colors, errorText } from '../theme'

export default function ForgotPasswordScreen({ navigation }: any) {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    setError('')
    setMessage('')
    if (!email.trim()) {
      setError('Please enter your email address.')
      return
    }

    setLoading(true)
    try {
      const { data } = await api.post<{ message: string }>('/auth/forgot-password', {
        email: email.trim(),
      })
      setMessage(data.message || 'If an account exists, a reset link has been sent.')
    } catch (err) {
      setError(errorText(err, 'Could not send the reset email.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Logo size={44} />
            <Text style={styles.tagline}>Get back into your GroupSync workspace</Text>
          </View>

          <Card>
            <Text style={styles.title}>Forgot password?</Text>
            <Text style={styles.subtitle}>Enter your email and we’ll send you a reset link.</Text>

            <ErrorBanner message={error} />
            {message ? <Text style={styles.success}>{message}</Text> : null}

            <Field
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              editable={!loading}
            />
            <PrimaryButton title="Send reset link" onPress={handleSubmit} loading={loading} />

            <Text style={styles.backText} onPress={() => navigation.goBack()}>
              Back to login
            </Text>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.panel },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  header: { alignItems: 'center', marginBottom: 24 },
  tagline: { fontSize: 13, color: colors.muted, marginTop: 8, textAlign: 'center' },
  title: { fontSize: 22, fontWeight: '800', color: colors.ink },
  subtitle: { fontSize: 13, color: colors.muted, marginTop: 4, marginBottom: 18 },
  success: {
    color: colors.success,
    backgroundColor: colors.successSoft,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    fontSize: 13,
  },
  backText: {
    color: colors.teal,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 18,
  },
})
