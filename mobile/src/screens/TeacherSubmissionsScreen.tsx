import { useFocusEffect } from '@react-navigation/native'
import React, { useCallback, useState } from 'react'
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import api from '../api/client'
import { Card, EmptyState, ErrorBanner, Field, LoadingView, OutlineButton, PrimaryButton, StatusBadge } from '../components/ui'
import { colors, errorText, formatDateTime } from '../theme'

export default function TeacherSubmissionsScreen({ navigation }: any) {
  const [subs, setSubs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      setError('')
      const { data } = await api.get('/teacher/submissions')
      setSubs(data)
    } catch (err) {
      setError(errorText(err, 'Failed to load submissions'))
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useFocusEffect(useCallback(() => { load() }, [load]))

  if (loading && !subs.length) return <LoadingView />

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load() }} />}
    >
      <ErrorBanner message={error} />
      {subs.length ? (
        subs.map((s) => (
          <TouchableOpacity
            key={s.id}
            onPress={() => navigation.navigate('SubmissionReview', { submissionId: s.id })}
            style={{ marginBottom: 10 }}
          >
            <Card>
              <View style={styles.row}>
                <Text style={styles.title}>{s.project_title} (v{s.version})</Text>
                <StatusBadge status={s.status} />
              </View>
              <Text style={styles.meta}>{s.group_name} · {s.class_name}</Text>
              <Text style={styles.meta}>Submitted {formatDateTime(s.submitted_at)}</Text>
            </Card>
          </TouchableOpacity>
        ))
      ) : (
        <Card><EmptyState icon="document-text-outline" title="No submissions yet" /></Card>
      )}
    </ScrollView>
  )
}

export function SubmissionReviewScreen({ route, navigation }: any) {
  const { submissionId } = route.params
  const [sub, setSub] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [grade, setGrade] = useState('90')
  const [feedback, setFeedback] = useState('')
  const [decision, setDecision] = useState<'approved' | 'needs_revision'>('approved')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try {
      setError('')
      const { data } = await api.get(`/teacher/submissions/${submissionId}`)
      setSub(data)
      if (data.evaluation) {
        setGrade(String(data.evaluation.grade))
        setFeedback(data.evaluation.feedback)
        setDecision(data.evaluation.status)
      }
    } catch (err) {
      setError(errorText(err, 'Failed to load submission'))
    } finally {
      setLoading(false)
    }
  }, [submissionId])

  useFocusEffect(useCallback(() => { load() }, [load]))

  const handleEvaluate = async () => {
    const num = Number(grade)
    if (Number.isNaN(num) || num < 0 || num > 100) {
      setError('Grade must be between 0 and 100.')
      return
    }
    if (!feedback.trim()) {
      setError('Feedback is required.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await api.post(`/teacher/submissions/${submissionId}/evaluation`, {
        grade: num,
        feedback: feedback.trim(),
        decision,
      })
      Alert.alert('Saved', 'Evaluation recorded.')
      navigation.goBack()
    } catch (err) {
      setError(errorText(err, 'Could not save evaluation'))
    } finally {
      setSaving(false)
    }
  }

  if (loading && !sub) return <LoadingView />

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <ErrorBanner message={error} />
      {sub && (
        <Card style={{ marginBottom: 14 }}>
          <View style={styles.row}>
            <Text style={styles.title}>{sub.project_title} (v{sub.version})</Text>
            <StatusBadge status={sub.status} />
          </View>
          <Text style={styles.meta}>{sub.group_name} · {sub.class_name}</Text>
          <Text style={styles.meta}>By {sub.submitted_by_name} · {formatDateTime(sub.submitted_at)}</Text>
          {sub.notes ? <Text style={styles.desc}>{sub.notes}</Text> : null}
          {sub.files?.length > 0 && (
            <View style={{ marginTop: 10 }}>
              <Text style={styles.sectionTitle}>Attached Files ({sub.files.length})</Text>
              {sub.files.map((f: any) => (
                <Text key={f.id} style={styles.meta}>• {f.file_name}</Text>
              ))}
            </View>
          )}
        </Card>
      )}

      <Card>
        <Text style={styles.sectionTitle}>Evaluation</Text>
        <Field label="Grade (0 - 100)" value={grade} onChangeText={setGrade} keyboardType="numeric" />
        <Field label="Feedback" value={feedback} onChangeText={setFeedback} multiline placeholder="Write evaluation feedback..." />
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
          <OutlineButton
            title="Approved"
            onPress={() => setDecision('approved')}
            style={{ flex: 1, backgroundColor: decision === 'approved' ? colors.tealLight : colors.surface }}
          />
          <OutlineButton
            title="Needs Revision"
            danger={decision === 'needs_revision'}
            onPress={() => setDecision('needs_revision')}
            style={{ flex: 1 }}
          />
        </View>
        <PrimaryButton title="Submit Evaluation" onPress={handleEvaluate} loading={saving} />
      </Card>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 32 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontSize: 16, fontWeight: '800', color: colors.ink, flex: 1 },
  meta: { fontSize: 12, color: colors.muted, marginTop: 4 },
  desc: { fontSize: 14, color: colors.text, marginTop: 8 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: colors.ink, marginBottom: 8 },
})
