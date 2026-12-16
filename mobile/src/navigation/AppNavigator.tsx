import { Ionicons } from '@expo/vector-icons'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import React from 'react'
import { StyleSheet, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useAuth } from '../auth/AuthContext'
import { LoadingView } from '../components/ui'
import AnnouncementsScreen from '../screens/AnnouncementsScreen'
import AssignmentsScreen from '../screens/AssignmentsScreen'
import GroupDetailScreen from '../screens/GroupDetailScreen'
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen'
import LoginScreen from '../screens/LoginScreen'
import MyTasksScreen from '../screens/MyTasksScreen'
import NotificationsScreen from '../screens/NotificationsScreen'
import ProfileScreen from '../screens/ProfileScreen'
import RegisterScreen from '../screens/RegisterScreen'
import StudentClassesScreen, { StudentSubmissionsScreen } from '../screens/StudentClassesScreen'
import StudentDashboardScreen from '../screens/StudentDashboardScreen'
import StudentGroupsScreen from '../screens/StudentGroupsScreen'
import TaskDetailScreen from '../screens/TaskDetailScreen'
import TeacherClassesScreen, { ClassDetailScreen } from '../screens/TeacherClassesScreen'
import TeacherDashboardScreen from '../screens/TeacherDashboardScreen'
import TeacherGroupsScreen from '../screens/TeacherGroupsScreen'
import TeacherSubmissionsScreen, { SubmissionReviewScreen } from '../screens/TeacherSubmissionsScreen'
import { colors } from '../theme'

const Stack = createNativeStackNavigator()
const Tab = createBottomTabNavigator()

function HeaderActions({ navigation }: any) {
  return (
    <View style={navStyles.headerActions}>
      <TouchableOpacity
        style={navStyles.iconBtn}
        onPress={() => navigation.navigate('Assignments')}
        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        accessibilityLabel="Assignments"
      >
        <Ionicons name="clipboard-outline" size={19} color={colors.text} />
      </TouchableOpacity>
      <TouchableOpacity
        style={navStyles.iconBtn}
        onPress={() => navigation.navigate('Announcements')}
        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        accessibilityLabel="Announcements"
      >
        <Ionicons name="megaphone-outline" size={19} color={colors.text} />
      </TouchableOpacity>
      <TouchableOpacity
        style={navStyles.iconBtn}
        onPress={() => navigation.navigate('Notifications')}
        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        accessibilityLabel="Notifications"
      >
        <Ionicons name="notifications-outline" size={19} color={colors.text} />
      </TouchableOpacity>
      <TouchableOpacity
        style={[navStyles.iconBtn, navStyles.profileBtn]}
        onPress={() => navigation.navigate('Profile')}
        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        accessibilityLabel="Profile and settings"
      >
        <Ionicons name="person" size={18} color={colors.teal} />
      </TouchableOpacity>
    </View>
  )
}

function StudentTabs() {
  const insets = useSafeAreaInsets()
  const bottomPad = Math.max(insets.bottom, 8)
  return (
    <Tab.Navigator
      screenOptions={({ navigation, route }) => ({
        tabBarActiveTintColor: colors.teal,
        tabBarInactiveTintColor: colors.input,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: '#E6EDF2',
          borderTopWidth: 1,
          height: 58 + bottomPad,
          paddingTop: 6,
          paddingBottom: bottomPad,
          elevation: 8,
          shadowColor: '#0F172A',
          shadowOpacity: 0.05,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: -2 },
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
          marginTop: 2,
        },
        headerStyle: { backgroundColor: colors.surface },
        headerShadowVisible: false,
        headerTitleStyle: { fontWeight: '800', fontSize: 20, color: colors.ink, letterSpacing: -0.3 },
        headerRight: () => <HeaderActions navigation={navigation} />,
        tabBarIcon: ({ color, focused }) => {
          const icons: Record<string, [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap]> = {
            Home: ['home', 'home-outline'],
            Groups: ['people', 'people-outline'],
            Tasks: ['checkbox', 'checkbox-outline'],
            Classes: ['book', 'book-outline'],
            Submissions: ['document-text', 'document-text-outline'],
          }
          const pair = icons[route.name] || ['ellipse', 'ellipse-outline']
          return <Ionicons name={focused ? pair[0] : pair[1]} size={22} color={color} />
        },
      })}
    >
      <Tab.Screen name="Home" component={StudentDashboardScreen} options={{ title: 'Dashboard' }} />
      <Tab.Screen name="Groups" component={StudentGroupsScreen} options={{ title: 'Groups' }} />
      <Tab.Screen name="Tasks" component={MyTasksScreen} options={{ title: 'My Tasks' }} />
      <Tab.Screen name="Classes" component={StudentClassesScreen} options={{ title: 'Classes' }} />
      <Tab.Screen name="Submissions" component={StudentSubmissionsScreen} options={{ title: 'Submissions' }} />
    </Tab.Navigator>
  )
}

function TeacherTabs() {
  const insets = useSafeAreaInsets()
  const bottomPad = Math.max(insets.bottom, 8)
  return (
    <Tab.Navigator
      screenOptions={({ navigation, route }) => ({
        tabBarActiveTintColor: colors.teal,
        tabBarInactiveTintColor: colors.input,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: '#E6EDF2',
          borderTopWidth: 1,
          height: 58 + bottomPad,
          paddingTop: 6,
          paddingBottom: bottomPad,
          elevation: 8,
          shadowColor: '#0F172A',
          shadowOpacity: 0.05,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: -2 },
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
          marginTop: 2,
        },
        headerStyle: { backgroundColor: colors.surface },
        headerShadowVisible: false,
        headerTitleStyle: { fontWeight: '800', fontSize: 20, color: colors.ink, letterSpacing: -0.3 },
        headerRight: () => <HeaderActions navigation={navigation} />,
        tabBarIcon: ({ color, focused }) => {
          const icons: Record<string, [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap]> = {
            Home: ['home', 'home-outline'],
            Classes: ['book', 'book-outline'],
            Groups: ['people', 'people-outline'],
            Submissions: ['document-text', 'document-text-outline'],
          }
          const pair = icons[route.name] || ['ellipse', 'ellipse-outline']
          return <Ionicons name={focused ? pair[0] : pair[1]} size={22} color={color} />
        },
      })}
    >
      <Tab.Screen name="Home" component={TeacherDashboardScreen} options={{ title: 'Dashboard' }} />
      <Tab.Screen name="Classes" component={TeacherClassesScreen} options={{ title: 'Classes' }} />
      <Tab.Screen name="Groups" component={TeacherGroupsScreen} options={{ title: 'Groups' }} />
      <Tab.Screen name="Submissions" component={TeacherSubmissionsScreen} options={{ title: 'Submissions' }} />
    </Tab.Navigator>
  )
}

const navStyles = StyleSheet.create({
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginRight: 10,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: '#E6EDF2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileBtn: {
    backgroundColor: colors.tealSoft,
    borderColor: colors.tealLight,
  },
})

export default function AppNavigator() {
  const { user, loading } = useAuth()

  if (loading) return <LoadingView label="Starting GroupSync..." />

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTitleStyle: { fontWeight: '800', color: colors.ink },
          headerTintColor: colors.teal,
        }}
      >
        {!user ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Register" component={RegisterScreen} options={{ headerShown: false }} />
          </>
        ) : (
          <>
            <Stack.Screen
              name="Main"
              component={user.role === 'teacher' ? TeacherTabs : StudentTabs}
              options={{ headerShown: false }}
            />
            <Stack.Screen name="GroupDetail" component={GroupDetailScreen} options={{ title: 'Group' }} />
            <Stack.Screen name="TaskDetail" component={TaskDetailScreen} options={{ title: 'Task' }} />
            <Stack.Screen name="ClassDetail" component={ClassDetailScreen} options={{ title: 'Class' }} />
            <Stack.Screen name="SubmissionReview" component={SubmissionReviewScreen} options={{ title: 'Review Submission' }} />
            <Stack.Screen name="Assignments" component={AssignmentsScreen} options={{ title: 'Assignments' }} />
            <Stack.Screen name="Announcements" component={AnnouncementsScreen} options={{ title: 'Announcements' }} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: 'Notifications' }} />
            <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile & Settings' }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  )
}
