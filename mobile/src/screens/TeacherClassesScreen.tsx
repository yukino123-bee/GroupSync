import { useFocusEffect } from '@react-navigation/native'
import React, { useCallback, useState } from 'react'
import { Modal, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import api from '../api/client'
import { Card, EmptyState, ErrorBanner, Field, LoadingView, OutlineButton, PrimaryButton, StatusBadge } from '../components/ui'
import { colors, errorText } from '../theme'

export default function TeacherClassesScreen({ navigation }: any) {
  const [classes, setClasses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [academicYear, setAcademicYear] = useState('2026-2027')
  const [yearLevel, setYearLevel] = useState('3rd Year')
  const [section, setSection] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try {
      setError('')
      const { data } = await api.get('/classes')
      setClasses(data)
    } catch (err) {
      setError(errorText(err, 'Failed to load classes'))
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useFocusEffect(useCallback(() => { load() }, [load]))

  const handleCreate = async () => {
    setSaving(true)
    setError('')
    try {
      await api.post('/classes', {
        name: name.trim(),
        academic_year: academicYear.trim(),
        year_level: yearLevel.trim(),
        section: section.trim() || null,
      })
      setOpen(false)
      setName(''); setSection('')
      load()
    } catch (err) {
      setError(errorText(err, 'Could not create class'))
    } finally {
      setSaving(false)
    }
  }

  if (loading && !classes.length) return <LoadingView />

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load() }} />}
    >
      <PrimaryButton title="+ Create Class" onPress={() => setOpen(true)} style={{ marginBottom: 14 }} />
      <ErrorBanner message={error} />

      {classes.length ? (
        classes.map((c) => (
          <TouchableOpacity
            key={c.id}
            onPress={() => navigation.navigate('ClassDetail', { classId: c.id })}
            style={{ marginBottom: 10 }}
          >
            <Card>
              <View style={styles.row}>
                <Text style={styles.title}>{c.name}</Text>
                {c.archived_at ? <StatusBadge status="archived" /> : null}
              </View>
              <Text style={styles.meta}>{c.academic_year} · {c.year_level}{c.section ? ` (${c.section})` : ''}</Text>
              <Text style={styles.code}>Class Code: {c.class_code}</Text>
            </Card>
          </TouchableOpacity>
        ))
      ) : (
        <Card><EmptyState icon="book-outline" title="No classes yet" subtitle="Create your first class to get a class code." /></Card>
      )}

      <Modal visible={open} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <Card>
            <Text style={styles.modalTitle}>Create Class</Text>
            <Field label="Class name" value={name} onChangeText={setName} placeholder="CS 301 - Software Engineering" />
            <Field label="Academic year" value={academicYear} onChangeText={setAcademicYear} placeholder="2026-2027" />
            <Field label="Year level" value={yearLevel} onChangeText={setYearLevel} placeholder="3rd Year" />
            <Field label="Section (optional)" value={section} onChangeText={setSection} placeholder="A" />
            <View style={styles.modalBtns}>
              <OutlineButton title="Cancel" onPress={() => setOpen(false)} style={{ flex: 1 }} />
              <PrimaryButton title="Create" onPress={handleCreate} loading={saving} style={{ flex: 1 }} />
            </View>
          </Card>
        </View>
      </Modal>
    </ScrollView>
  )
}

export function ClassDetailScreen({ route }: any) {
  const { classId } = route.params
  const [cls, setCls] = useState<any>(null)
  const [requests, setRequests] = useState<any[]>([])
  const [groups, setGroups] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      setError('')
      const [cRes, rRes, gRes] = await Promise.all([
        api.get(`/classes/${classId}`),
        api.get(`/classes/${classId}/enrollment-requests`),
        api.get(`/classes/${classId}/groups`),
      ])
      setCls(cRes.data)
      setRequests(rRes.data)
      setGroups(gRes.data)
    } catch (err) {
      setError(errorText(err, 'Failed to load class'))
    } finally {
      setLoading(false)
    }
  }, [classId])

  useFocusEffect(useCallback(() => { load() }, [load]))

  const handleDecision = async (reqId: number, action: 'approve' | 'reject') => {
    try {
      await api.post(`/enrollments/${reqId}/${action}`)
      load()
    } catch (err) {
      setError(errorText(err, 'Action failed'))
    }
  }

  if (loading && !cls) return <LoadingView />

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <ErrorBanner message={error} />
      {cls && (
        <Card style={{ marginBottom: 14 }}>
          <Text style={styles.title}>{cls.name}</Text>
          <Text style={styles.meta}>{cls.academic_year} · {cls.year_level}{cls.section ? ` (${cls.section})` : ''}</Text>
          <Text style={styles.code}>Class Code: {cls.class_code}</Text>
        </Card>
      )}

      {requests.length > 0 && (
        <Card style={{ marginBottom: 14 }}>
          <Text style={styles.sectionTitle}>Enrollment Requests ({requests.length})</Text>
          {requests.map((r) => (
            <View key={r.id} style={styles.reqRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.reqName}>{r.group_name}</Text>
                <Text style={styles.meta}>Leader: {r.leader_name}</Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <OutlineButton title="Approve" onPress={() => handleDecision(r.id, 'approve')} />
                <OutlineButton title="Reject" danger onPress={() => handleDecision(r.id, 'reject')} />
              </View>
            </View>
          ))}
        </Card>
      )}

      <Text style={styles.sectionTitle}>Enrolled Groups ({groups.length})</Text>
      <Card>
        {groups.length ? (
          groups.map((g) => (
            <View key={g.group_id} style={styles.reqRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.reqName}>{g.group_name}</Text>
                <Text style={styles.meta}>{g.project_title} · {g.member_count} members</Text>
              </View>
            </View>
          ))
        ) : (
          <EmptyState icon="people-outline" title="No groups enrolled yet" />
        )}
      </Card>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 32 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 17, fontWeight: '800', color: colors.ink },
  meta: { fontSize: 12, color: colors.muted, marginTop: 4 },
  code: { fontSize: 13, fontWeight: '700', color: colors.tealDark, marginTop: 8 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: colors.ink, marginBottom: 10 },
  reqRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line, gap: 8 },
  reqName: { fontSize: 14, fontWeight: '700', color: colors.ink },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'center', padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: colors.ink, marginBottom: 12 },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 8 },
})
