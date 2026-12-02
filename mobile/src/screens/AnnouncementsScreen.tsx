import { useFocusEffect } from '@react-navigation/native'
import React, { useCallback, useState } from 'react'
import { Modal, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import api from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Card, EmptyState, ErrorBanner, Field, LoadingView, OutlineButton, PrimaryButton } from '../components/ui'
import { colors, errorText, formatDateTime } from '../theme'

export default function AnnouncementsScreen() {
  const { user } = useAuth()
  const [items, setItems] = useState<any[]>([])
  const [classes, setClasses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const [open, setOpen] = useState(false)
  const [classId, setClassId] = useState<number | null>(null)
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try {
      setError('')
      const { data } = await api.get('/announcements')
      setItems(data)
      if (user?.role === 'teacher') {
        const cRes = await api.get('/classes')
        setClasses(cRes.data)
        if (!classId && cRes.data.length) setClassId(cRes.data[0].id)
      }
    } catch (err) {
      setError(errorText(err, 'Failed to load announcements'))
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [user?.role])

  useFocusEffect(useCallback(() => { load() }, [load]))

  const handlePost = async () => {
    if (!classId) return
    setSaving(true)
    setError('')
    try {
      await api.post('/announcements', {
        type: 'class',
        class_id: classId,
        title: title.trim(),
        message: message.trim(),
      })
      setOpen(false)
      setTitle(''); setMessage('')
      load()
    } catch (err) {
      setError(errorText(err, 'Could not post announcement'))
    } finally {
      setSaving(false)
    }
  }

  if (loading && !items.length) return <LoadingView />

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load() }} />}
    >
      {user?.role === 'teacher' && (
        <PrimaryButton title="+ Post Announcement" onPress={() => setOpen(true)} style={{ marginBottom: 14 }} />
      )}
      <ErrorBanner message={error} />

      {items.length ? (
        items.map((a) => (
          <Card key={a.id} style={{ marginBottom: 10 }}>
            <Text style={styles.title}>{a.title}</Text>
            <Text style={styles.meta}>
              {a.class_name}{a.group_name ? ` · ${a.group_name}` : ''} · {a.teacher_name} · {formatDateTime(a.created_at)}
            </Text>
            <Text style={styles.body}>{a.message}</Text>
          </Card>
        ))
      ) : (
        <Card><EmptyState icon="megaphone-outline" title="No announcements yet" /></Card>
      )}

      <Modal visible={open} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <Card>
            <Text style={styles.modalTitle}>Post Announcement</Text>
            <Text style={styles.fieldLabel}>Class</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              {classes.map((c) => (
                <TouchableOpacity
                  key={c.id}
                  onPress={() => setClassId(c.id)}
                  style={[styles.chip, classId === c.id && styles.chipActive]}
                >
                  <Text style={[styles.chipText, classId === c.id && styles.chipTextActive]}>{c.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Field label="Title" value={title} onChangeText={setTitle} placeholder="Midterm Deadline" />
            <Field label="Message" value={message} onChangeText={setMessage} multiline placeholder="Write announcement..." />
            <View style={styles.modalBtns}>
              <OutlineButton title="Cancel" onPress={() => setOpen(false)} style={{ flex: 1 }} />
              <PrimaryButton title="Post" onPress={handlePost} loading={saving} style={{ flex: 1 }} />
            </View>
          </Card>
        </View>
      </Modal>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 16, fontWeight: '800', color: colors.ink },
  meta: { fontSize: 12, color: colors.muted, marginTop: 3 },
  body: { fontSize: 14, color: colors.text, marginTop: 8, lineHeight: 20 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'center', padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: colors.ink, marginBottom: 12 },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 8 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: colors.line, marginRight: 8, backgroundColor: colors.surface },
  chipActive: { backgroundColor: colors.teal, borderColor: colors.teal },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.text },
  chipTextActive: { color: '#FFFFFF' },
})
