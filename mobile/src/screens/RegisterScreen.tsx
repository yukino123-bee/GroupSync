import { Ionicons } from '@expo/vector-icons'
import React, { useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAuth } from '../auth/AuthContext'
import GoogleAuthButton from '../components/GoogleAuthButton'
import { Card, ErrorBanner, Field, Logo, PrimaryButton } from '../components/ui'
import { colors, errorText } from '../theme'

export default function RegisterScreen({ navigation }: any) {
  const { register, googleLogin } = useAuth()
  const [role, setRole] = useState<'student' | 'teacher'>('student')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    setError('')
    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.')
      return
    }
    if (!email.trim()) {
      setError('Email is required.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setLoading(true)
    try {
      await register({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        confirm_password: confirmPassword,
        role,
      })
    } catch (err) {
      setError(errorText(err, 'Registration failed'))
    } finally {
      setLoading(false)
    }
  }

  const handleGoogle = async (credential: string) => {
    setError('')
    setLoading(true)
    try {
      await googleLogin({ credential, role })
    } catch (err) {
      setError(errorText(err, 'Google sign-up failed'))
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
            <Logo size={40} />
          </View>

          <Card>
            <Text style={styles.title}>Create account</Text>
            <Text style={styles.subtitle}>Join your class or manage student groups</Text>

            <View style={styles.roleRow}>
              {(['student', 'teacher'] as const).map((r) => (
                <TouchableOpacity
                  key={r}
                  onPress={() => setRole(r)}
                  style={[styles.roleTab, role === r && styles.roleTabActive]}
                >
                  <Ionicons
                    name={r === 'student' ? 'school-outline' : 'person-outline'}
                    size={16}
                    color={role === r ? '#FFFFFF' : colors.muted}
                  />
                  <Text style={[styles.roleText, role === r && styles.roleTextActive]}>
                    {r === 'student' ? 'Student' : 'Teacher'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <ErrorBanner message={error} />

            <GoogleAuthButton
              label="Sign up with Google"
              disabled={loading}
              onCredential={handleGoogle}
              onError={setError}
            />

            <Field
              label="Full name"
              value={fullName}
              onChangeText={setFullName}
              placeholder="Alex Rivera"
            />
            <Field
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="alex@example.com"
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <Field
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="Minimum 8 characters"
              secureTextEntry
            />
            <Field
              label="Confirm password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Re-enter password"
              secureTextEntry
            />

            <PrimaryButton title="Create account" onPress={handleSubmit} loading={loading} />

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.footerLink}>Sign in</Text>
              </TouchableOpacity>
            </View>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.panel },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  header: { alignItems: 'center', marginBottom: 18 },
  title: { fontSize: 22, fontWeight: '800', color: colors.ink },
  subtitle: { fontSize: 13, color: colors.muted, marginTop: 4, marginBottom: 16 },
  roleRow: {
    flexDirection: 'row',
    backgroundColor: colors.bg,
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.line,
  },
  roleTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
  },
  roleTabActive: { backgroundColor: colors.teal },
  roleText: { fontSize: 14, fontWeight: '700', color: colors.muted },
  roleTextActive: { color: '#FFFFFF' },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 16 },
  footerText: { fontSize: 13, color: colors.muted },
  footerLink: { fontSize: 13, color: colors.teal, fontWeight: '700' },
})
