import { useFocusEffect } from '@react-navigation/native'
import React, { useCallback, useState } from 'react'
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import api from '../api/client'
import { Card, EmptyState, ErrorBanner, LoadingView, StatusBadge } from '../components/ui'
import { colors, errorText } from '../theme'

export default function TeacherGroupsScreen() {
  const [groups, setGroups] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      setError('')
      const { data } = await api.get('/teacher/groups')
      setGroups(data)
    } catch (err) {
      setError(errorText(err, 'Failed to load groups'))
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useFocusEffect(useCallback(() => { load() }, [load]))

  if (loading && !groups.length) return <LoadingView />

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load() }} />}
    >
      <ErrorBanner message={error} />
      {groups.length ? (
        groups.map((g) => (
          <Card key={`${g.class_id}-${g.group_id}`} style={{ marginBottom: 10 }}>
            <View style={styles.row}>
              <Text style={styles.title}>{g.group_name}</Text>
              {g.latest_grade != null ? (
                <Text style={styles.grade}>{g.latest_grade}/100</Text>
              ) : (
                <StatusBadge status={g.latest_status || 'pending'} />
              )}
            </View>
            <Text style={styles.project}>{g.project_title}</Text>
            <Text style={styles.meta}>
              {g.class_name} · {g.member_count} members · {g.tasks_done}/{g.tasks_total} tasks done
            </Text>
          </Card>
        ))
      ) : (
        <Card><EmptyState icon="people-outline" title="No groups yet" subtitle="Groups enrolled in your classes will appear here." /></Card>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 32 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontSize: 16, fontWeight: '800', color: colors.ink, flex: 1 },
  project: { fontSize: 14, color: colors.tealDark, fontWeight: '600', marginTop: 4 },
  meta: { fontSize: 12, color: colors.muted, marginTop: 4 },
  grade: { fontSize: 15, fontWeight: '800', color: colors.teal },
})
