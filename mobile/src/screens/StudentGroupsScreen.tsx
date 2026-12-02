import { useFocusEffect } from '@react-navigation/native'
import React, { useCallback, useState } from 'react'
import { Modal, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import api from '../api/client'
import { Card, EmptyState, ErrorBanner, Field, LoadingView, OutlineButton, PrimaryButton, StatusBadge } from '../components/ui'
import { colors, errorText } from '../theme'

export default function StudentGroupsScreen({ navigation }: any) {
  const [groups, setGroups] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const [createOpen, setCreateOpen] = useState(false)
  const [name, setName] = useState('')
  const [projectTitle, setProjectTitle] = useState('')
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)

  const [joinOpen, setJoinOpen] = useState(false)
  const [groupCode, setGroupCode] = useState('')
  const [preview, setPreview] = useState<any>(null)

  const load = useCallback(async () => {
    try {
      setError('')
      const { data } = await api.get('/groups')
      setGroups(data)
    } catch (err) {
      setError(errorText(err, 'Failed to load groups'))
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useFocusEffect(useCallback(() => { load() }, [load]))

  const handleCreate = async () => {
    setError('')
    setSaving(true)
    try {
      await api.post('/groups', {
        name: name.trim(),
        project_title: projectTitle.trim(),
        subject: subject.trim() || null,
        project_description: description.trim() || null,
      })
      setCreateOpen(false)
      setName(''); setProjectTitle(''); setSubject(''); setDescription('')
      load()
    } catch (err) {
      setError(errorText(err, 'Could not create group'))
    } finally {
      setSaving(false)
    }
  }

  const handleLookup = async () => {
    setError('')
    setPreview(null)
    try {
      const { data } = await api.get(`/groups/lookup/${groupCode.trim()}`)
      setPreview(data)
    } catch (err) {
      setError(errorText(err, 'Group not found'))
    }
  }

  const handleJoin = async () => {
    setError('')
    setSaving(true)
    try {
      await api.post('/groups/join', { group_code: groupCode.trim() })
      setJoinOpen(false)
      setGroupCode(''); setPreview(null)
      load()
    } catch (err) {
      setError(errorText(err, 'Could not send join request'))
    } finally {
      setSaving(false)
    }
  }

  if (loading && !groups.length) return <LoadingView />

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load() }} />}
    >
      <View style={styles.actionsRow}>
        <PrimaryButton title="+ Create Group" onPress={() => setCreateOpen(true)} style={{ flex: 1 }} />
        <OutlineButton title="Join by Code" onPress={() => setJoinOpen(true)} style={{ flex: 1 }} />
      </View>

      <ErrorBanner message={error} />

      {groups.length ? (
        groups.map((g) => (
          <TouchableOpacity
            key={g.id}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('GroupDetail', { groupId: g.id })}
            style={{ marginBottom: 12 }}
          >
            <Card>
              <View style={styles.cardTop}>
                <Text style={styles.groupName}>{g.name}</Text>
                <StatusBadge status={g.my_role} />
              </View>
              <Text style={styles.projectTitle}>{g.project_title}</Text>
              <Text style={styles.meta}>
                Code: {g.group_code} · {g.member_count} member{g.member_count === 1 ? '' : 's'}
              </Text>
            </Card>
          </TouchableOpacity>
        ))
      ) : (
        <Card>
          <EmptyState
            icon="people-outline"
            title="No groups yet"
            subtitle="Create a group as leader or join one using a group code."
          />
        </Card>
      )}

      <Modal visible={createOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <Text style={styles.modalTitle}>Create a Group</Text>
            <Field label="Group name" value={name} onChangeText={setName} placeholder="Team Alpha" />
            <Field label="Project title" value={projectTitle} onChangeText={setProjectTitle} placeholder="Smart Attendance App" />
            <Field label="Subject (optional)" value={subject} onChangeText={setSubject} placeholder="Software Engineering" />
            <Field label="Description (optional)" value={description} onChangeText={setDescription} multiline placeholder="Brief summary..." />
            <View style={styles.modalBtns}>
              <OutlineButton title="Cancel" onPress={() => setCreateOpen(false)} style={{ flex: 1 }} />
              <PrimaryButton title="Create" onPress={handleCreate} loading={saving} style={{ flex: 1 }} />
            </View>
          </Card>
        </View>
      </Modal>

      <Modal visible={joinOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <Text style={styles.modalTitle}>Join a Group</Text>
            <Field label="Group code" value={groupCode} onChangeText={setGroupCode} placeholder="e.g. GRP-AB12" autoCapitalize="characters" />
            <OutlineButton title="Look up group" onPress={handleLookup} style={{ marginBottom: 12 }} />
            {preview && (
              <View style={styles.previewBox}>
                <Text style={styles.groupName}>{preview.name}</Text>
                <Text style={styles.projectTitle}>{preview.project_title}</Text>
                <Text style={styles.meta}>Leader: {preview.leader_name} · {preview.member_count} members</Text>
              </View>
            )}
            <View style={styles.modalBtns}>
              <OutlineButton title="Cancel" onPress={() => { setJoinOpen(false); setPreview(null) }} style={{ flex: 1 }} />
              <PrimaryButton title="Request Join" onPress={handleJoin} loading={saving} style={{ flex: 1 }} />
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
  actionsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  groupName: { fontSize: 16, fontWeight: '800', color: colors.ink, flex: 1 },
  projectTitle: { fontSize: 14, color: colors.text, marginTop: 4, fontWeight: '500' },
  meta: { fontSize: 12, color: colors.muted, marginTop: 6 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'center', padding: 20 },
  modalCard: { maxHeight: '85%' },
  modalTitle: { fontSize: 18, fontWeight: '800', color: colors.ink, marginBottom: 14 },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 8 },
  previewBox: { backgroundColor: colors.tealSoft, padding: 12, borderRadius: 12, marginBottom: 12 },
})
