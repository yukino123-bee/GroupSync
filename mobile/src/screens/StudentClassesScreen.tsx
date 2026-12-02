import { useFocusEffect } from '@react-navigation/native'
import React, { useCallback, useState } from 'react'
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import api from '../api/client'
import { Card, EmptyState, ErrorBanner, LoadingView, StatusBadge } from '../components/ui'
import { colors, errorText, formatDateTime } from '../theme'

export default function StudentClassesScreen() {
  const [classes, setClasses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      setError('')
      const { data } = await api.get('/student/classes')
      setClasses(data)
    } catch (err) {
      setError(errorText(err, 'Failed to load classes'))
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useFocusEffect(useCallback(() => { load() }, [load]))

  if (loading && !classes.length) return <LoadingView />

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load() }} />}
    >
      <ErrorBanner message={error} />
      {classes.length ? (
        classes.map((c) => (
          <Card key={`${c.class_id}-${c.group_id}`} style={{ marginBottom: 10 }}>
            <Text style={styles.title}>{c.name}</Text>
            <Text style={styles.meta}>
              {c.academic_year} · {c.year_level}{c.section ? ` (${c.section})` : ''}
            </Text>
            <Text style={styles.meta}>Teacher: {c.teacher_name}</Text>
            <Text style={styles.groupTag}>Enrolled via: {c.group_name}</Text>
          </Card>
        ))
      ) : (
        <Card>
          <EmptyState icon="book-outline" title="No enrolled classes" subtitle="Group leaders can enroll your group in a class using its class code." />
        </Card>
      )}
    </ScrollView>
  )
}

export function StudentSubmissionsScreen() {
  const [subs, setSubs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      setError('')
      const { data } = await api.get('/student/submissions')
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
          <Card key={s.id} style={{ marginBottom: 12 }}>
            <View style={styles.row}>
              <Text style={styles.title}>{s.project_title} (v{s.version})</Text>
              <StatusBadge status={s.status} />
            </View>
            <Text style={styles.meta}>{s.group_name} · {s.class_name}</Text>
            <Text style={styles.meta}>Submitted {formatDateTime(s.submitted_at)}</Text>
            {s.evaluation && (
              <View style={styles.evalBox}>
                <Text style={styles.evalGrade}>Grade: {s.evaluation.grade}/{s.evaluation.max_grade}</Text>
                <Text style={styles.evalFeedback}>{s.evaluation.feedback}</Text>
              </View>
            )}
          </Card>
        ))
      ) : (
        <Card>
          <EmptyState icon="document-text-outline" title="No project submissions" subtitle="Final submissions from your groups will appear here." />
        </Card>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 32 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontSize: 16, fontWeight: '800', color: colors.ink, flex: 1 },
  meta: { fontSize: 12, color: colors.muted, marginTop: 4 },
  groupTag: { fontSize: 12, color: colors.tealDark, fontWeight: '700', marginTop: 8 },
  evalBox: { marginTop: 10, padding: 10, borderRadius: 10, backgroundColor: colors.tealSoft },
  evalGrade: { fontSize: 14, fontWeight: '800', color: colors.tealDark },
  evalFeedback: { fontSize: 13, color: colors.text, marginTop: 4 },
})
