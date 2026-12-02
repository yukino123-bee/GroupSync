import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from '@react-navigation/native'
import React, { useCallback, useState } from 'react'
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import api from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Card, EmptyState, ErrorBanner, LoadingView, StatCard, StatusBadge, useLayout } from '../components/ui'
import { colors, errorText, formatDateTime } from '../theme'

export default function TeacherDashboardScreen({ navigation }: any) {
  const { user } = useAuth()
  const layout = useLayout()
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

  const firstName = user?.full_name?.split(' ')[0] || 'there'

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={[styles.content, { padding: layout.padding }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load() }} tintColor={colors.teal} />}
    >
      <View style={layout.contentContainer}>
        <View style={styles.heroBanner}>
          <View style={styles.heroPill}>
            <View style={styles.heroDot} />
            <Text style={styles.heroPillText}>Teacher Workspace</Text>
          </View>
          <Text style={styles.greeting}>Hello, {firstName}</Text>
          <Text style={styles.sub}>Monitor classes, group progress, and project evaluations.</Text>
        </View>

        <ErrorBanner message={error} />

        <View style={styles.statsRow}>
          <StatCard label="Classes" value={data?.classes_count ?? 0} icon="book" onPress={() => navigation.navigate('Classes')} />
          <StatCard label="Groups" value={data?.groups_count ?? 0} icon="people" accent={colors.info} onPress={() => navigation.navigate('Groups')} />
        </View>
        <View style={[styles.statsRow, { marginTop: 10, marginBottom: 12 }]}>
          <StatCard label="Enroll Req." value={data?.pending_enrollments ?? 0} icon="person-add" accent={colors.warning} onPress={() => navigation.navigate('Groups')} />
          <StatCard label="To Grade" value={data?.pending_evaluations ?? 0} icon="document-text" accent={colors.success} onPress={() => navigation.navigate('Submissions')} />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickRow}>
          <TouchableOpacity style={styles.quickChip} onPress={() => navigation.navigate('Assignments')}>
            <Ionicons name="clipboard-outline" size={16} color={colors.teal} />
            <Text style={styles.quickChipText}>Assignments</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickChip} onPress={() => navigation.navigate('Announcements')}>
            <Ionicons name="megaphone-outline" size={16} color={colors.teal} />
            <Text style={styles.quickChipText}>Announcements</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickChip} onPress={() => navigation.navigate('Notifications')}>
            <Ionicons name="notifications-outline" size={16} color={colors.teal} />
            <Text style={styles.quickChipText}>Notifications</Text>
          </TouchableOpacity>
        </ScrollView>

        <Text style={styles.sectionTitle}>Recent Submissions</Text>
        <Card>
          {data?.recent_submissions?.length ? (
            data.recent_submissions.map((s: any, idx: number) => (
              <TouchableOpacity
                key={s.id}
                style={[styles.itemRow, idx === data.recent_submissions.length - 1 && styles.lastItem]}
                onPress={() => navigation.navigate('SubmissionReview', { submissionId: s.id })}
              >
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.itemTitle} numberOfLines={1}>{s.project_title} (v{s.version})</Text>
                  <Text style={styles.itemMeta} numberOfLines={1}>{s.group_name} · {s.class_name} · {formatDateTime(s.submitted_at)}</Text>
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
            data.group_progress.map((gp: any, idx: number) => (
              <View key={gp.group_id} style={[styles.itemRow, idx === data.group_progress.length - 1 && styles.lastItem]}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.itemTitle} numberOfLines={1}>{gp.group_name}</Text>
                  <Text style={styles.itemMeta} numberOfLines={1}>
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
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  content: { paddingBottom: 32 },
  heroBanner: {
    backgroundColor: colors.tealDeep,
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    shadowColor: colors.tealDeep,
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: 'rgba(94, 234, 212, 0.16)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 10,
  },
  heroDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.tealMint },
  heroPillText: { fontSize: 11, fontWeight: '700', color: colors.tealLight, letterSpacing: 0.3 },
  greeting: { fontSize: 23, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.4 },
  sub: { fontSize: 13, color: '#CCFBF1', marginTop: 4, lineHeight: 19 },
  statsRow: { flexDirection: 'row', gap: 10 },
  quickRow: { gap: 8, paddingVertical: 4, marginBottom: 6 },
  quickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#E6EDF2',
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  quickChipText: { fontSize: 12.5, fontWeight: '700', color: colors.ink },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: colors.ink, marginTop: 14, marginBottom: 8, letterSpacing: -0.2 },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    gap: 10,
  },
  lastItem: { borderBottomWidth: 0, paddingBottom: 2 },
  itemTitle: { fontSize: 14, fontWeight: '700', color: colors.ink },
  itemMeta: { fontSize: 12, color: colors.muted, marginTop: 2 },
  grade: { fontSize: 14, fontWeight: '800', color: colors.teal },
})
