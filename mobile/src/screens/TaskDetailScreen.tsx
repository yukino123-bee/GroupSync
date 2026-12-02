import { useFocusEffect } from '@react-navigation/native'
import * as DocumentPicker from 'expo-document-picker'
import React, { useCallback, useState } from 'react'
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import api from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Card, EmptyState, ErrorBanner, Field, LoadingView, OutlineButton, PrimaryButton, StatusBadge } from '../components/ui'
import { colors, errorText, formatDate, formatDateTime } from '../theme'

export default function TaskDetailScreen({ route }: any) {
  const { groupId, taskId } = route.params
  const { user } = useAuth()
  const [task, setTask] = useState<any>(null)
  const [group, setGroup] = useState<any>(null)
  const [submissions, setSubmissions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const [notes, setNotes] = useState('')
  const [file, setFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null)
  const [feedback, setFeedback] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try {
      setError('')
      const [tRes, gRes, sRes] = await Promise.all([
        api.get(`/groups/${groupId}/tasks/${taskId}`),
        api.get(`/groups/${groupId}`),
        api.get(`/groups/${groupId}/tasks/${taskId}/submissions`),
      ])
      setTask(tRes.data)
      setGroup(gRes.data)
      setSubmissions(sRes.data)
    } catch (err) {
      setError(errorText(err, 'Failed to load task'))
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [groupId, taskId])

  useFocusEffect(useCallback(() => { load() }, [load]))

  const isLeader = group?.my_role === 'leader'
  const isAssignee = task?.assignee_id === user?.id

  const pickFile = async () => {
    const res = await DocumentPicker.getDocumentAsync({ multiple: false })
    if (!res.canceled && res.assets?.[0]) {
      setFile(res.assets[0])
    }
  }

  const handleUpload = async () => {
    if (!file) {
      setError('Please pick a file to submit.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const form = new FormData()
      form.append('notes', notes.trim())
      form.append('file', {
        uri: file.uri,
        name: file.name,
        type: file.mimeType || 'application/octet-stream',
      } as any)
      await api.post(`/groups/${groupId}/tasks/${taskId}/submissions`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setNotes(''); setFile(null)
      Alert.alert('Uploaded', 'Your work was submitted.')
      load()
    } catch (err) {
      setError(errorText(err, 'Submission failed'))
    } finally {
      setSaving(false)
    }
  }

  const handleReview = async (action: 'start' | 'request_revision' | 'approve') => {
    setSaving(true)
    setError('')
    try {
      await api.post(`/groups/${groupId}/tasks/${taskId}/review`, {
        action,
        feedback: feedback.trim() || null,
      })
      setFeedback('')
      load()
    } catch (err) {
      setError(errorText(err, 'Review action failed'))
    } finally {
      setSaving(false)
    }
  }

  const handleFinalize = async () => {
    setSaving(true)
    try {
      await api.post(`/groups/${groupId}/tasks/${taskId}/finalize`)
      load()
    } catch (err) {
      setError(errorText(err, 'Could not finalize task'))
    } finally {
      setSaving(false)
    }
  }

  if (loading && !task) return <LoadingView />

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load() }} />}
    >
      <ErrorBanner message={error} />

      {task && (
        <Card style={{ marginBottom: 14 }}>
          <View style={styles.row}>
            <Text style={styles.title}>{task.title}</Text>
            <StatusBadge status={task.status} />
          </View>
          {task.description ? <Text style={styles.desc}>{task.description}</Text> : null}
          <Text style={styles.meta}>Assignee: {task.assignee_name}</Text>
          <Text style={styles.meta}>Priority: {task.priority} · Due {formatDate(task.deadline)}</Text>
        </Card>
      )}

      {(isAssignee || isLeader) && task?.status !== 'finalized' && (
        <Card style={{ marginBottom: 14 }}>
          <Text style={styles.sectionTitle}>Submit Work</Text>
          <Field label="Notes (optional)" value={notes} onChangeText={setNotes} multiline placeholder="What did you update?" />
          <OutlineButton title={file ? `Selected: ${file.name}` : 'Pick file'} onPress={pickFile} style={{ marginBottom: 10 }} />
          <PrimaryButton title="Upload Submission" onPress={handleUpload} loading={saving} />
        </Card>
      )}

      {isLeader && ['submitted', 'under_review', 'approved'].includes(task?.status) && (
        <Card style={{ marginBottom: 14 }}>
          <Text style={styles.sectionTitle}>Leader Review</Text>
          <Field label="Feedback" value={feedback} onChangeText={setFeedback} multiline placeholder="Optional feedback..." />
          <View style={styles.btnRow}>
            {task.status === 'submitted' && (
              <OutlineButton title="Start Review" onPress={() => handleReview('start')} style={{ flex: 1 }} />
            )}
            <OutlineButton title="Request Revision" danger onPress={() => handleReview('request_revision')} style={{ flex: 1 }} />
          </View>
          <View style={[styles.btnRow, { marginTop: 8 }]}>
            {task.status !== 'approved' && (
              <PrimaryButton title="Approve" onPress={() => handleReview('approve')} loading={saving} style={{ flex: 1 }} />
            )}
            {task.status === 'approved' && (
              <PrimaryButton title="Finalize Task" onPress={handleFinalize} loading={saving} style={{ flex: 1 }} />
            )}
          </View>
        </Card>
      )}

      <Text style={styles.sectionTitle}>Submissions ({submissions.length})</Text>
      {submissions.length ? (
        submissions.map((s) => (
          <Card key={s.id} style={{ marginBottom: 10 }}>
            <View style={styles.row}>
              <Text style={styles.subTitle}>Revision #{s.revision_number} · {s.file_name}</Text>
              {s.decision ? <StatusBadge status={s.decision} /> : null}
            </View>
            <Text style={styles.meta}>By {s.submitted_by_name} · {formatDateTime(s.submitted_at)}</Text>
            {s.notes ? <Text style={styles.desc}>{s.notes}</Text> : null}
            {s.feedback ? <Text style={styles.feedback}>Feedback: {s.feedback}</Text> : null}
          </Card>
        ))
      ) : (
        <Card><EmptyState icon="cloud-upload-outline" title="No submissions yet" /></Card>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 32 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontSize: 18, fontWeight: '800', color: colors.ink, flex: 1 },
  subTitle: { fontSize: 14, fontWeight: '700', color: colors.ink, flex: 1 },
  desc: { fontSize: 14, color: colors.text, marginTop: 8 },
  meta: { fontSize: 12, color: colors.muted, marginTop: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.ink, marginBottom: 10 },
  btnRow: { flexDirection: 'row', gap: 8 },
  feedback: { fontSize: 13, color: colors.tealDark, marginTop: 6, fontWeight: '600' },
})
