import { useFocusEffect } from '@react-navigation/native'
import React, { useCallback, useState } from 'react'
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import api from '../api/client'
import { Card, EmptyState, ErrorBanner, LoadingView, StatusBadge } from '../components/ui'
import { colors, errorText, formatDate } from '../theme'

export default function MyTasksScreen({ navigation }: any) {
  const [tasks, setTasks] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      setError('')
      const { data } = await api.get('/tasks/mine')
      setTasks(data)
    } catch (err) {
      setError(errorText(err, 'Failed to load tasks'))
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useFocusEffect(useCallback(() => { load() }, [load]))

  if (loading && !tasks.length) return <LoadingView />

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load() }} />}
    >
      <ErrorBanner message={error} />
      {tasks.length ? (
        tasks.map((t) => (
          <TouchableOpacity
            key={t.id}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('TaskDetail', { groupId: t.group_id, taskId: t.id })}
            style={{ marginBottom: 10 }}
          >
            <Card>
              <View style={styles.row}>
                <Text style={styles.title}>{t.title}</Text>
                <StatusBadge status={t.status} />
              </View>
              <Text style={styles.meta}>
                {t.group_name} · Priority: {t.priority} · Due {formatDate(t.deadline)}
              </Text>
            </Card>
          </TouchableOpacity>
        ))
      ) : (
        <Card>
          <EmptyState icon="checkbox-outline" title="No assigned tasks" subtitle="Tasks assigned to you will appear here." />
        </Card>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 32 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontSize: 15, fontWeight: '700', color: colors.ink, flex: 1 },
  meta: { fontSize: 12, color: colors.muted, marginTop: 6 },
})
