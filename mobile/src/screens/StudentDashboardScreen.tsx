import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from '@react-navigation/native'
import React, { useCallback, useState } from 'react'
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import api from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Card, EmptyState, ErrorBanner, LoadingView, StatCard, StatusBadge, useLayout } from '../components/ui'
import { colors, errorText, formatDate, formatDateTime } from '../theme'

export default function StudentDashboardScreen({ navigation }: any) {
  const { user } = useAuth()
  const layout = useLayout()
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
            <Text style={styles.heroPillText}>Student Workspace</Text>
          </View>
          <Text style={styles.greeting}>Hello, {firstName}</Text>
          <Text style={styles.sub}>Track your groups, deadlines, and team revisions in one place.</Text>
        </View>

        <ErrorBanner message={error} />

        <View style={[styles.statsRow, layout.isCompact && styles.statsRowWrap]}>
          <StatCard
            label="Groups"
            value={data?.groups_count ?? 0}
            icon="people"
            onPress={() => navigation.navigate('Groups')}
          />
          <StatCard
            label="Classes"
            value={data?.classes_count ?? 0}
            icon="book"
            accent={colors.info}
            onPress={() => navigation.navigate('Classes')}
          />
          <StatCard
            label="Pending"
            value={data?.pending_tasks ?? 0}
            icon="checkbox"
            accent={colors.warning}
            onPress={() => navigation.navigate('Tasks')}
          />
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

        <Text style={styles.sectionTitle}>Upcoming deadlines</Text>
        <Card>
          {data?.upcoming_deadlines?.length ? (
            data.upcoming_deadlines.map((d: any, idx: number) => (
              <TouchableOpacity
                key={d.task_id}
                style={[styles.itemRow, idx === data.upcoming_deadlines.length - 1 && styles.lastItem]}
                onPress={() => navigation.navigate('TaskDetail', { groupId: d.group_id, taskId: d.task_id })}
              >
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.itemTitle} numberOfLines={1}>{d.title}</Text>
                  <Text style={styles.itemMeta} numberOfLines={1}>{d.group_name} · Due {formatDate(d.deadline)}</Text>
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
          <TouchableOpacity onPress={() => navigation.navigate('Announcements')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text style={styles.link}>See all</Text>
          </TouchableOpacity>
        </View>
        <Card>
          {data?.recent_announcements?.length ? (
            data.recent_announcements.map((a: any, idx: number) => (
              <View key={a.id} style={[styles.itemRowCol, idx === data.recent_announcements.length - 1 && styles.lastItem]}>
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
              <View key={idx} style={[styles.itemRowCol, idx === data.recent_activity.length - 1 && styles.lastItem]}>
                <Text style={styles.itemBody}>
                  <Text style={{ fontWeight: '700', color: colors.ink }}>{act.actor_name}</Text> {act.action}
                  {act.task_title ? ` (${act.task_title})` : ''}
                </Text>
                <Text style={styles.itemMeta}>{act.group_name} · {formatDateTime(act.created_at)}</Text>
              </View>
            ))
          ) : (
            <EmptyState icon="pulse-outline" title="No recent activity" />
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
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  statsRowWrap: { flexWrap: 'wrap' },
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
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: colors.ink, marginTop: 14, marginBottom: 8, letterSpacing: -0.2 },
  link: { fontSize: 13, color: colors.teal, fontWeight: '700', marginTop: 6 },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    gap: 10,
  },
  itemRowCol: {
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  lastItem: { borderBottomWidth: 0, paddingBottom: 2 },
  itemTitle: { fontSize: 14, fontWeight: '700', color: colors.ink },
  itemMeta: { fontSize: 12, color: colors.muted, marginTop: 2 },
  itemBody: { fontSize: 13, color: colors.text, marginTop: 4, lineHeight: 18 },
})
