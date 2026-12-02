import { Ionicons } from '@expo/vector-icons'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import React from 'react'
import { TouchableOpacity, View } from 'react-native'
import { useAuth } from '../auth/AuthContext'
import { LoadingView } from '../components/ui'
import AnnouncementsScreen from '../screens/AnnouncementsScreen'
import AssignmentsScreen from '../screens/AssignmentsScreen'
import GroupDetailScreen from '../screens/GroupDetailScreen'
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
    <View style={{ flexDirection: 'row', gap: 14, marginRight: 4 }}>
      <TouchableOpacity onPress={() => navigation.navigate('Assignments')}>
        <Ionicons name="clipboard-outline" size={22} color={colors.ink} />
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate('Announcements')}>
        <Ionicons name="megaphone-outline" size={22} color={colors.ink} />
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate('Notifications')}>
        <Ionicons name="notifications-outline" size={22} color={colors.ink} />
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
        <Ionicons name="person-circle-outline" size={24} color={colors.teal} />
      </TouchableOpacity>
    </View>
  )
}

function StudentTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ navigation, route }) => ({
        tabBarActiveTintColor: colors.teal,
        tabBarInactiveTintColor: colors.input,
        headerStyle: { backgroundColor: colors.surface },
        headerTitleStyle: { fontWeight: '800', color: colors.ink },
        headerRight: () => <HeaderActions navigation={navigation} />,
        tabBarIcon: ({ color, size }) => {
          const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
            Home: 'home-outline',
            Groups: 'people-outline',
            Tasks: 'checkbox-outline',
            Classes: 'book-outline',
            Submissions: 'document-text-outline',
          }
          return <Ionicons name={icons[route.name] || 'ellipse-outline'} size={size} color={color} />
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
  return (
    <Tab.Navigator
      screenOptions={({ navigation, route }) => ({
        tabBarActiveTintColor: colors.teal,
        tabBarInactiveTintColor: colors.input,
        headerStyle: { backgroundColor: colors.surface },
        headerTitleStyle: { fontWeight: '800', color: colors.ink },
        headerRight: () => <HeaderActions navigation={navigation} />,
        tabBarIcon: ({ color, size }) => {
          const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
            Home: 'home-outline',
            Classes: 'book-outline',
            Groups: 'people-outline',
            Submissions: 'document-text-outline',
          }
          return <Ionicons name={icons[route.name] || 'ellipse-outline'} size={size} color={color} />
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
