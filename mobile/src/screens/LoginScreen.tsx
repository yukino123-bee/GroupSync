import { Ionicons } from '@expo/vector-icons'
import React, { useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAuth } from '../auth/AuthContext'
import GoogleAuthButton from '../components/GoogleAuthButton'
import { Card, ErrorBanner, Logo, PrimaryButton } from '../components/ui'
import { colors, errorText } from '../theme'

export default function LoginScreen({ navigation }: any) {
  const { login, googleLogin } = useAuth()
  const [role, setRole] = useState<'student' | 'teacher'>('student')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    setError('')
    if (!email.trim() || !password) {
      setError('Please enter your email and password.')
      return
    }
    setLoading(true)
    try {
      await login({ email: email.trim(), password }, { expectRole: role })
    } catch (err) {
      setError(errorText(err, 'Unable to sign in'))
    } finally {
      setLoading(false)
    }
  }

  const handleGoogle = async (credential: string) => {
    setError('')
    setLoading(true)
    try {
      await googleLogin({ credential, role }, { expectRole: role })
    } catch (err) {
      setError(errorText(err, 'Google sign-in failed'))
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
            <Text style={styles.tagline}>Collaborate on class projects without the chaos</Text>
          </View>

          <Card>
            <Text style={styles.title}>Welcome back</Text>
            <Text style={styles.subtitle}>Sign in to continue to your workspace</Text>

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
              label="Continue with Google"
              disabled={loading}
              onCredential={handleGoogle}
              onError={setError}
            />

            <Text style={styles.label}>Email</Text>
            <View style={styles.inputRow}>
              <Ionicons name="mail-outline" size={18} color={colors.input} />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                placeholderTextColor={colors.input}
                autoCapitalize="none"
                keyboardType="email-address"
                style={styles.inputInner}
              />
            </View>

            <Text style={styles.label}>Password</Text>
            <View style={styles.inputRow}>
              <Ionicons name="lock-closed-outline" size={18} color={colors.input} />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your password"
                placeholderTextColor={colors.input}
                secureTextEntry={!showPw}
                style={styles.inputInner}
              />
              <TouchableOpacity onPress={() => setShowPw((v) => !v)}>
                <Ionicons
                  name={showPw ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={colors.input}
                />
              </TouchableOpacity>
            </View>

            <PrimaryButton title="Sign in" onPress={handleSubmit} loading={loading} style={{ marginTop: 8 }} />

            <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')} disabled={loading}>
              <Text style={styles.forgotLink}>Forgot password?</Text>
            </TouchableOpacity>

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>New to GroupSync? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                <Text style={styles.footerLink}>Create account</Text>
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
  header: { alignItems: 'center', marginBottom: 24 },
  tagline: { fontSize: 13, color: colors.muted, marginTop: 8, textAlign: 'center' },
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
  label: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  inputInner: { flex: 1, paddingVertical: 11, fontSize: 15, color: colors.ink },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 16 },
  forgotLink: { fontSize: 13, color: colors.teal, fontWeight: '700', textAlign: 'right', marginTop: 14 },
  footerText: { fontSize: 13, color: colors.muted },
  footerLink: { fontSize: 13, color: colors.teal, fontWeight: '700' },
})
