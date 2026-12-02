import { useFocusEffect } from '@react-navigation/native'
import React, { useCallback, useState } from 'react'
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import api from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Card, EmptyState, ErrorBanner, LoadingView, StatCard, StatusBadge } from '../components/ui'
import { colors, errorText, formatDateTime } from '../theme'

export default function TeacherDashboardScreen({ navigation }: any) {
  const { user } = useAuth()
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      setError('')
      const res = await api.get('/teacher/dashboard')
      setData(res.data)
    } catch (err) {
      setError(errorText(err, 'Failed to load dashboard'))
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useFocusEffect(useCallback(() => { load() }, [load]))

  if (loading && !data) return <LoadingView />

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load() }} />}
    >
      <Text style={styles.greeting}>Hello, {user?.full_name?.split(' ')[0]} 👋</Text>
      <Text style={styles.sub}>Monitor classes, group progress, and project evaluations.</Text>

      <ErrorBanner message={error} />

      <View style={styles.statsRow}>
        <StatCard label="Classes" value={data?.classes_count ?? 0} icon="book-outline" />
        <StatCard label="Groups" value={data?.groups_count ?? 0} icon="people-outline" />
      </View>
      <View style={[styles.statsRow, { marginTop: 10 }]}>
        <StatCard label="Enroll Req." value={data?.pending_enrollments ?? 0} icon="person-add-outline" />
        <StatCard label="To Grade" value={data?.pending_evaluations ?? 0} icon="document-text-outline" />
      </View>

      <Text style={styles.sectionTitle}>Recent Submissions</Text>
      <Card>
        {data?.recent_submissions?.length ? (
          data.recent_submissions.map((s: any) => (
            <TouchableOpacity
              key={s.id}
              style={styles.itemRow}
              onPress={() => navigation.navigate('SubmissionReview', { submissionId: s.id })}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>{s.project_title} (v{s.version})</Text>
                <Text style={styles.itemMeta}>{s.group_name} · {s.class_name} · {formatDateTime(s.submitted_at)}</Text>
              </View>
              <StatusBadge status={s.status} />
            </TouchableOpacity>
          ))
        ) : (
          <EmptyState icon="document-text-outline" title="No submissions yet" />
        )}
      </Card>

      <Text style={styles.sectionTitle}>Group Progress</Text>
      <Card>
        {data?.group_progress?.length ? (
          data.group_progress.map((gp: any) => (
            <View key={gp.group_id} style={styles.itemRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>{gp.group_name}</Text>
                <Text style={styles.itemMeta}>
                  {gp.class_name} · {gp.tasks_done}/{gp.tasks_total} tasks done
                </Text>
              </View>
              {gp.latest_grade != null ? (
                <Text style={styles.grade}>{gp.latest_grade}/100</Text>
              ) : (
                <StatusBadge status={gp.latest_status || 'pending'} />
              )}
            </View>
          ))
        ) : (
          <EmptyState icon="analytics-outline" title="No enrolled groups yet" />
        )}
      </Card>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 32 },
  greeting: { fontSize: 22, fontWeight: '800', color: colors.ink },
  sub: { fontSize: 13, color: colors.muted, marginTop: 2, marginBottom: 16 },
  statsRow: { flexDirection: 'row', gap: 10 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.ink, marginTop: 20, marginBottom: 8 },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    gap: 10,
  },
  itemTitle: { fontSize: 14, fontWeight: '700', color: colors.ink },
  itemMeta: { fontSize: 12, color: colors.muted, marginTop: 2 },
  grade: { fontSize: 14, fontWeight: '800', color: colors.teal },
})
