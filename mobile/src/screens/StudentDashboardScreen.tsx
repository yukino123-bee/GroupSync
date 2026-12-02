import { useFocusEffect } from '@react-navigation/native'
import React, { useCallback, useState } from 'react'
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import api from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Card, EmptyState, ErrorBanner, LoadingView, StatCard, StatusBadge } from '../components/ui'
import { colors, errorText, formatDate, formatDateTime } from '../theme'

export default function StudentDashboardScreen({ navigation }: any) {
  const { user } = useAuth()
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      setError('')
      const res = await api.get('/student/dashboard')
      setData(res.data)
    } catch (err) {
      setError(errorText(err, 'Failed to load dashboard'))
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  if (loading && !data) return <LoadingView />

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load() }} />}
    >
      <Text style={styles.greeting}>Hello, {user?.full_name?.split(' ')[0]} 👋</Text>
      <Text style={styles.sub}>Here is your group work overview.</Text>

      <ErrorBanner message={error} />

      <View style={styles.statsRow}>
        <StatCard label="Groups" value={data?.groups_count ?? 0} icon="people-outline" />
        <StatCard label="Classes" value={data?.classes_count ?? 0} icon="book-outline" />
        <StatCard label="Pending" value={data?.pending_tasks ?? 0} icon="checkbox-outline" />
      </View>

      <Text style={styles.sectionTitle}>Upcoming deadlines</Text>
      <Card>
        {data?.upcoming_deadlines?.length ? (
          data.upcoming_deadlines.map((d: any) => (
            <TouchableOpacity
              key={d.task_id}
              style={styles.itemRow}
              onPress={() => navigation.navigate('TaskDetail', { groupId: d.group_id, taskId: d.task_id })}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>{d.title}</Text>
                <Text style={styles.itemMeta}>{d.group_name} · Due {formatDate(d.deadline)}</Text>
              </View>
              <StatusBadge status={d.status} />
            </TouchableOpacity>
          ))
        ) : (
          <EmptyState icon="calendar-outline" title="No upcoming deadlines" subtitle="You're all caught up." />
        )}
      </Card>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent announcements</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Announcements')}>
          <Text style={styles.link}>See all</Text>
        </TouchableOpacity>
      </View>
      <Card>
        {data?.recent_announcements?.length ? (
          data.recent_announcements.map((a: any) => (
            <View key={a.id} style={styles.itemRowCol}>
              <Text style={styles.itemTitle}>{a.title}</Text>
              <Text style={styles.itemMeta}>{a.class_name} · {a.teacher_name}</Text>
              <Text style={styles.itemBody} numberOfLines={2}>{a.message}</Text>
            </View>
          ))
        ) : (
          <EmptyState icon="megaphone-outline" title="No announcements yet" />
        )}
      </Card>

      <Text style={styles.sectionTitle}>Recent activity</Text>
      <Card>
        {data?.recent_activity?.length ? (
          data.recent_activity.map((act: any, idx: number) => (
            <View key={idx} style={styles.itemRowCol}>
              <Text style={styles.itemBody}>
                <Text style={{ fontWeight: '700' }}>{act.actor_name}</Text> {act.action}
                {act.task_title ? ` (${act.task_title})` : ''}
              </Text>
              <Text style={styles.itemMeta}>{act.group_name} · {formatDateTime(act.created_at)}</Text>
            </View>
          ))
        ) : (
          <EmptyState icon="pulse-outline" title="No recent activity" />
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
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.ink, marginTop: 16, marginBottom: 8 },
  link: { fontSize: 13, color: colors.teal, fontWeight: '700', marginTop: 10 },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    gap: 10,
  },
  itemRowCol: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  itemTitle: { fontSize: 14, fontWeight: '700', color: colors.ink },
  itemMeta: { fontSize: 12, color: colors.muted, marginTop: 2 },
  itemBody: { fontSize: 13, color: colors.text, marginTop: 4 },
})
