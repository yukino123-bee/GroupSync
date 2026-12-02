import { useFocusEffect } from '@react-navigation/native'
import React, { useCallback, useEffect, useState } from 'react'
import { Modal, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import api from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Card, EmptyState, ErrorBanner, Field, LoadingView, OutlineButton, PrimaryButton } from '../components/ui'
import { colors, errorText, formatDateTime } from '../theme'

export default function AssignmentsScreen() {
  const { user } = useAuth()
  const isTeacher = user?.role === 'teacher'
  const [items, setItems] = useState<any[]>([])
  const [classes, setClasses] = useState<any[]>([])
  const [groups, setGroups] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const [open, setOpen] = useState(false)
  const [classId, setClassId] = useState<number | null>(null)
  const [groupId, setGroupId] = useState<number | null>(null) // null = All groups in class
  const [title, setTitle] = useState('')
  const [instructions, setInstructions] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try {
      setError('')
      const { data } = await api.get('/assignments')
      setItems(data)
      if (isTeacher) {
        const cRes = await api.get('/classes')
        setClasses(cRes.data)
        if (!classId && cRes.data.length) setClassId(cRes.data[0].id)
      }
    } catch (err) {
      setError(errorText(err, 'Failed to load assignments'))
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [isTeacher, classId])

  useFocusEffect(useCallback(() => { load() }, [load]))

  useEffect(() => {
    if (!isTeacher || !classId) {
      setGroups([])
      return
    }
    setGroupId(null)
    api.get(`/classes/${classId}/groups`).then(
      (r) => setGroups(r.data),
      () => setGroups([]),
    )
  }, [isTeacher, classId])

  const handlePost = async () => {
    if (!classId) return
    setSaving(true)
    setError('')
    try {
      await api.post('/assignments', {
        type: groupId ? 'group' : 'class',
        class_id: groupId ? undefined : classId,
        group_id: groupId || undefined,
        title: title.trim(),
        instructions: instructions.trim(),
        due_date: dueDate.trim() ? dueDate.trim() : null,
      })
      setOpen(false)
      setTitle('')
      setInstructions('')
      setDueDate('')
      setGroupId(null)
      load()
    } catch (err) {
      setError(errorText(err, 'Could not post assignment'))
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
      {isTeacher && (
        <PrimaryButton title="+ Post Assignment" onPress={() => setOpen(true)} style={{ marginBottom: 14 }} />
      )}
      <ErrorBanner message={error} />

      {items.length ? (
        items.map((a) => (
          <Card key={a.id} style={{ marginBottom: 10 }}>
            <Text style={styles.title}>{a.title}</Text>
            <Text style={styles.meta}>
              {a.group_name ? a.group_name : `All groups in ${a.class_name}`} · {a.teacher_name} · {formatDateTime(a.created_at)}
            </Text>
            {a.due_date && (
              <Text style={styles.due}>Due {formatDateTime(a.due_date)}</Text>
            )}
            <Text style={styles.body}>{a.instructions}</Text>
          </Card>
        ))
      ) : (
        <Card><EmptyState icon="book-outline" title="No assignments yet" /></Card>
      )}

      <Modal visible={open} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <Card>
            <Text style={styles.modalTitle}>Post Assignment</Text>
            <Text style={styles.fieldLabel}>Class</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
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

            <Text style={styles.fieldLabel}>Assign to</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              <TouchableOpacity
                onPress={() => setGroupId(null)}
                style={[styles.chip, groupId === null && styles.chipActive]}
              >
                <Text style={[styles.chipText, groupId === null && styles.chipTextActive]}>All groups</Text>
              </TouchableOpacity>
              {groups.map((g) => (
                <TouchableOpacity
                  key={g.id}
                  onPress={() => setGroupId(g.id)}
                  style={[styles.chip, groupId === g.id && styles.chipActive]}
                >
                  <Text style={[styles.chipText, groupId === g.id && styles.chipTextActive]}>{g.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Field label="Title" value={title} onChangeText={setTitle} placeholder="Midterm Prototype" />
            <Field label="Instructions" value={instructions} onChangeText={setInstructions} multiline placeholder="Write instructions..." />
            <Field label="Due date (optional, YYYY-MM-DDTHH:MM)" value={dueDate} onChangeText={setDueDate} placeholder="2026-12-20T17:00" />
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
  due: { fontSize: 12, fontWeight: '700', color: colors.teal, marginTop: 4 },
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
