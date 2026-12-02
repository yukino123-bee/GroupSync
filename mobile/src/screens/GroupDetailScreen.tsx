import { useFocusEffect } from '@react-navigation/native'
import * as DocumentPicker from 'expo-document-picker'
import React, { useCallback, useState } from 'react'
import { Alert, Modal, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import api from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Card, EmptyState, ErrorBanner, Field, LoadingView, OutlineButton, PrimaryButton, StatusBadge } from '../components/ui'
import { colors, errorText, formatDate } from '../theme'

export default function GroupDetailScreen({ route, navigation }: any) {
  const { groupId } = route.params
  const { user } = useAuth()
  const [group, setGroup] = useState<any>(null)
  const [tasks, setTasks] = useState<any[]>([])
  const [requests, setRequests] = useState<any[]>([])
  const [contributions, setContributions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<'tasks' | 'members' | 'contributions'>('tasks')

  const [enrollOpen, setEnrollOpen] = useState(false)
  const [classCode, setClassCode] = useState('')
  const [taskOpen, setTaskOpen] = useState(false)
  const [taskTitle, setTaskTitle] = useState('')
  const [taskDesc, setTaskDesc] = useState('')
  const [assigneeId, setAssigneeId] = useState<number | null>(null)
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium')
  const [saving, setSaving] = useState(false)

  const [submitOpen, setSubmitOpen] = useState(false)
  const [submitNotes, setSubmitNotes] = useState('')
  const [pickedFiles, setPickedFiles] = useState<DocumentPicker.DocumentPickerAsset[]>([])

  const load = useCallback(async () => {
    try {
      setError('')
      const [gRes, tRes, cRes] = await Promise.all([
        api.get(`/groups/${groupId}`),
        api.get(`/groups/${groupId}/tasks`),
        api.get(`/groups/${groupId}/contributions`).catch(() => ({ data: [] })),
      ])
      setGroup(gRes.data)
      setTasks(tRes.data)
      setContributions(cRes.data)
      if (!assigneeId && gRes.data.members?.length) {
        setAssigneeId(gRes.data.members[0].user_id)
      }
      if (gRes.data.my_role === 'leader') {
        const rRes = await api.get(`/groups/${groupId}/requests`).catch(() => ({ data: [] }))
        setRequests(rRes.data)
      }
    } catch (err) {
      setError(errorText(err, 'Failed to load group'))
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [groupId])

  useFocusEffect(useCallback(() => { load() }, [load]))

  const isLeader = group?.my_role === 'leader'

  const handleRequestDecision = async (reqId: number, action: 'approve' | 'reject') => {
    try {
      await api.post(`/groups/${groupId}/requests/${reqId}/${action}`)
      load()
    } catch (err) {
      setError(errorText(err, 'Action failed'))
    }
  }

  const handleEnroll = async () => {
    setSaving(true)
    try {
      await api.post(`/groups/${groupId}/enrollment`, { class_code: classCode.trim() })
      setEnrollOpen(false)
      setClassCode('')
      load()
    } catch (err) {
      setError(errorText(err, 'Enrollment failed'))
    } finally {
      setSaving(false)
    }
  }

  const handleCreateTask = async () => {
    if (!assigneeId) return
    setSaving(true)
    try {
      await api.post(`/groups/${groupId}/tasks`, {
        title: taskTitle.trim(),
        description: taskDesc.trim() || null,
        assignee_id: assigneeId,
        priority,
      })
      setTaskOpen(false)
      setTaskTitle(''); setTaskDesc('')
      load()
    } catch (err) {
      setError(errorText(err, 'Could not create task'))
    } finally {
      setSaving(false)
    }
  }

  const pickProjectFiles = async () => {
    const res = await DocumentPicker.getDocumentAsync({ multiple: true })
    if (!res.canceled && res.assets) {
      setPickedFiles(res.assets)
    }
  }

  const handleSubmitProject = async () => {
    setSaving(true)
    try {
      const form = new FormData()
      form.append('notes', submitNotes.trim())
      pickedFiles.forEach((f) => {
        form.append('files', {
          uri: f.uri,
          name: f.name,
          type: f.mimeType || 'application/octet-stream',
        } as any)
      })
      await api.post(`/groups/${groupId}/project-submissions`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setSubmitOpen(false)
      setSubmitNotes(''); setPickedFiles([])
      Alert.alert('Submitted', 'Project submission sent to your teacher.')
      load()
    } catch (err) {
      setError(errorText(err, 'Could not submit project'))
    } finally {
      setSaving(false)
    }
  }

  const handleLeave = () => {
    Alert.alert('Leave Group', 'Are you sure you want to leave this group?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Leave',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.post(`/groups/${groupId}/leave`)
            navigation.goBack()
          } catch (err) {
            setError(errorText(err, 'Could not leave group'))
          }
        },
      },
    ])
  }

  if (loading && !group) return <LoadingView />

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load() }} />}
    >
      <ErrorBanner message={error} />

      {group && (
        <Card style={{ marginBottom: 14 }}>
          <View style={styles.row}>
            <Text style={styles.title}>{group.name}</Text>
            <StatusBadge status={group.my_role} />
          </View>
          <Text style={styles.project}>{group.project_title}</Text>
          {group.project_description ? <Text style={styles.desc}>{group.project_description}</Text> : null}
          <Text style={styles.meta}>
            Group code: {group.group_code} · {group.class_name ? `Class: ${group.class_name}` : group.pending_enrollment ? `Pending: ${group.pending_enrollment}` : 'Not enrolled in a class'}
          </Text>

          {isLeader && (
            <View style={styles.actionGrid}>
              {!group.class_id && (
                <OutlineButton title="Enroll Class" onPress={() => setEnrollOpen(true)} style={{ flex: 1 }} />
              )}
              <OutlineButton title="+ New Task" onPress={() => setTaskOpen(true)} style={{ flex: 1 }} />
              {group.class_id && (
                <PrimaryButton title="Submit Project" onPress={() => setSubmitOpen(true)} style={{ flex: 1 }} />
              )}
            </View>
          )}
          {!isLeader && (
            <OutlineButton title="Leave Group" danger onPress={handleLeave} style={{ marginTop: 12 }} />
          )}
        </Card>
      )}

      {isLeader && requests.length > 0 && (
        <Card style={{ marginBottom: 14 }}>
          <Text style={styles.sectionTitle}>Join Requests ({requests.length})</Text>
          {requests.map((r) => (
            <View key={r.id} style={styles.reqRow}>
              <Text style={styles.reqName}>{r.full_name}</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <OutlineButton title="Approve" onPress={() => handleRequestDecision(r.id, 'approve')} />
                <OutlineButton title="Reject" danger onPress={() => handleRequestDecision(r.id, 'reject')} />
              </View>
            </View>
          ))}
        </Card>
      )}

      <View style={styles.tabRow}>
        {(['tasks', 'members', 'contributions'] as const).map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => setTab(t)}
            style={[styles.tabBtn, tab === t && styles.tabBtnActive]}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'tasks' && (
        tasks.length ? (
          tasks.map((t) => (
            <TouchableOpacity
              key={t.id}
              onPress={() => navigation.navigate('TaskDetail', { groupId, taskId: t.id })}
              style={{ marginBottom: 10 }}
            >
              <Card>
                <View style={styles.row}>
                  <Text style={styles.taskTitle}>{t.title}</Text>
                  <StatusBadge status={t.status} />
                </View>
                <Text style={styles.meta}>
                  Assignee: {t.assignee_name} · Priority: {t.priority} · Due {formatDate(t.deadline)}
                </Text>
              </Card>
            </TouchableOpacity>
          ))
        ) : (
          <Card><EmptyState icon="checkbox-outline" title="No tasks yet" /></Card>
        )
      )}

      {tab === 'members' && (
        <Card>
          {group?.members?.map((m: any) => (
            <View key={m.user_id} style={styles.memberRow}>
              <View>
                <Text style={styles.reqName}>{m.full_name}{m.user_id === user?.id ? ' (You)' : ''}</Text>
                <Text style={styles.meta}>Joined {formatDate(m.joined_at)}</Text>
              </View>
              <StatusBadge status={m.role} />
            </View>
          ))}
        </Card>
      )}

      {tab === 'contributions' && (
        <Card>
          {contributions.length ? (
            contributions.map((c: any) => (
              <View key={c.user_id} style={styles.memberRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.reqName}>{c.full_name}</Text>
                  <Text style={styles.meta}>
                    {c.completed_tasks}/{c.assigned_tasks} tasks done · {c.submissions_count} submissions
                  </Text>
                </View>
                <Text style={styles.pct}>{Math.round(c.contribution_percent ?? 0)}%</Text>
              </View>
            ))
          ) : (
            <EmptyState icon="bar-chart-outline" title="No contributions data yet" />
          )}
        </Card>
      )}

      <Modal visible={enrollOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <Card>
            <Text style={styles.modalTitle}>Enroll in a Class</Text>
            <Field label="Class code" value={classCode} onChangeText={setClassCode} placeholder="e.g. CLS-1234" autoCapitalize="characters" />
            <View style={styles.modalBtns}>
              <OutlineButton title="Cancel" onPress={() => setEnrollOpen(false)} style={{ flex: 1 }} />
              <PrimaryButton title="Request Enroll" onPress={handleEnroll} loading={saving} style={{ flex: 1 }} />
            </View>
          </Card>
        </View>
      </Modal>

      <Modal visible={taskOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <Card>
            <Text style={styles.modalTitle}>Create Task</Text>
            <Field label="Title" value={taskTitle} onChangeText={setTaskTitle} placeholder="Build login screen" />
            <Field label="Description" value={taskDesc} onChangeText={setTaskDesc} multiline placeholder="Details..." />
            <Text style={styles.fieldLabel}>Assign to</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              {group?.members?.map((m: any) => (
                <TouchableOpacity
                  key={m.user_id}
                  onPress={() => setAssigneeId(m.user_id)}
                  style={[styles.chip, assigneeId === m.user_id && styles.chipActive]}
                >
                  <Text style={[styles.chipText, assigneeId === m.user_id && styles.chipTextActive]}>{m.full_name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Text style={styles.fieldLabel}>Priority</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
              {(['low', 'medium', 'high'] as const).map((p) => (
                <TouchableOpacity
                  key={p}
                  onPress={() => setPriority(p)}
                  style={[styles.chip, priority === p && styles.chipActive]}
                >
                  <Text style={[styles.chipText, priority === p && styles.chipTextActive]}>{p}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.modalBtns}>
              <OutlineButton title="Cancel" onPress={() => setTaskOpen(false)} style={{ flex: 1 }} />
              <PrimaryButton title="Create" onPress={handleCreateTask} loading={saving} style={{ flex: 1 }} />
            </View>
          </Card>
        </View>
      </Modal>

      <Modal visible={submitOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <Card>
            <Text style={styles.modalTitle}>Submit Final Project</Text>
            <Field label="Submission notes" value={submitNotes} onChangeText={setSubmitNotes} multiline placeholder="Summary of what's included..." />
            <OutlineButton title={pickedFiles.length ? `${pickedFiles.length} file(s) selected` : 'Pick files'} onPress={pickProjectFiles} style={{ marginBottom: 12 }} />
            <View style={styles.modalBtns}>
              <OutlineButton title="Cancel" onPress={() => setSubmitOpen(false)} style={{ flex: 1 }} />
              <PrimaryButton title="Submit" onPress={handleSubmitProject} loading={saving} style={{ flex: 1 }} />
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
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontSize: 19, fontWeight: '800', color: colors.ink, flex: 1 },
  project: { fontSize: 15, fontWeight: '600', color: colors.tealDark, marginTop: 4 },
  desc: { fontSize: 13, color: colors.text, marginTop: 6 },
  meta: { fontSize: 12, color: colors.muted, marginTop: 6 },
  actionGrid: { flexDirection: 'row', gap: 8, marginTop: 14, flexWrap: 'wrap' },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: colors.ink, marginBottom: 10 },
  reqRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.line },
  reqName: { fontSize: 14, fontWeight: '700', color: colors.ink },
  tabRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  tabBtn: { flex: 1, paddingVertical: 9, borderRadius: 10, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignItems: 'center' },
  tabBtnActive: { backgroundColor: colors.teal, borderColor: colors.teal },
  tabText: { fontSize: 13, fontWeight: '700', color: colors.muted },
  tabTextActive: { color: '#FFFFFF' },
  taskTitle: { fontSize: 15, fontWeight: '700', color: colors.ink, flex: 1 },
  memberRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line },
  pct: { fontSize: 16, fontWeight: '800', color: colors.teal },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'center', padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: colors.ink, marginBottom: 12 },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 8 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: colors.line, marginRight: 8, backgroundColor: colors.surface },
  chipActive: { backgroundColor: colors.teal, borderColor: colors.teal },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.text },
  chipTextActive: { color: '#FFFFFF' },
})
