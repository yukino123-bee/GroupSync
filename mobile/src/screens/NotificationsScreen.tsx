import { useFocusEffect } from '@react-navigation/native'
import React, { useCallback, useState } from 'react'
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import api from '../api/client'
import { Card, EmptyState, ErrorBanner, LoadingView, OutlineButton } from '../components/ui'
import { colors, errorText, formatDateTime } from '../theme'

export default function NotificationsScreen() {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      setError('')
      const { data } = await api.get('/notifications')
      setItems(data)
    } catch (err) {
      setError(errorText(err, 'Failed to load notifications'))
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useFocusEffect(useCallback(() => { load() }, [load]))

  const markRead = async (id: number) => {
    try {
      await api.post(`/notifications/${id}/read`)
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
    } catch {}
  }

  const markAllRead = async () => {
    try {
      await api.post('/notifications/read-all')
      setItems((prev) => prev.map((n) => ({ ...n, read: true })))
    } catch (err) {
      setError(errorText(err, 'Failed to mark all read'))
    }
  }

  if (loading && !items.length) return <LoadingView />

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load() }} />}
    >
      {items.some((n) => !n.read) && (
        <OutlineButton title="Mark all as read" onPress={markAllRead} style={{ marginBottom: 12 }} />
      )}
      <ErrorBanner message={error} />

      {items.length ? (
        items.map((n) => (
          <TouchableOpacity key={n.id} activeOpacity={0.85} onPress={() => markRead(n.id)} style={{ marginBottom: 10 }}>
            <Card style={!n.read ? styles.unread : undefined}>
              <View style={styles.row}>
                <Text style={styles.msg}>{n.message}</Text>
                {!n.read && <View style={styles.dot} />}
              </View>
              <Text style={styles.meta}>{formatDateTime(n.created_at)}</Text>
            </Card>
          </TouchableOpacity>
        ))
      ) : (
        <Card><EmptyState icon="notifications-outline" title="No notifications" /></Card>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 32 },
  unread: { borderColor: colors.teal, backgroundColor: colors.tealSoft },
  row: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  msg: { fontSize: 14, color: colors.ink, fontWeight: '600', flex: 1 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.teal, marginTop: 6 },
  meta: { fontSize: 12, color: colors.muted, marginTop: 6 },
})
