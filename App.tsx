import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DialogueScreen } from './src/screens/DialogueScreen';
import { ExamScreen } from './src/screens/ExamScreen';
import { FreeChatScreen } from './src/screens/FreeChatScreen';
import { HomePathScreen } from './src/screens/HomePathScreen';
import { LessonScreen } from './src/screens/LessonScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { PracticeScreen } from './src/screens/PracticeScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { ReviewScreen } from './src/screens/ReviewScreen';
import { VocabBookScreen } from './src/screens/VocabBookScreen';
import { AppProvider, useApp } from './src/store/AppContext';
import { COLORS } from './src/theme/colors';
import type { MainTabParamList, RootStackParamList } from './src/types/navigation';

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primaryEdge,
        tabBarInactiveTintColor: COLORS.muted,
        tabBarStyle: {
          borderTopColor: COLORS.border,
          borderTopWidth: 1.5,
          backgroundColor: COLORS.white,
          paddingTop: 6,
          paddingBottom: 8,
          minHeight: 58,
        },
        tabBarItemStyle: {
          paddingVertical: 2,
          minWidth: 0,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
          marginBottom: 2,
        },
        tabBarIcon: ({ color, size }) => {
          const iconName: keyof typeof Ionicons.glyphMap =
            route.name === 'Lernpfad'
              ? 'map'
              : route.name === 'Sprechen'
                ? 'mic'
                : route.name === 'Vokabelbuch'
                  ? 'book'
                  : 'person';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Lernpfad" component={HomePathScreen} />
      <Tab.Screen
        name="Sprechen"
        component={PracticeScreen}
        options={{ title: 'Sprechen' }}
      />
      <Tab.Screen name="Vokabelbuch" component={VocabBookScreen} />
      <Tab.Screen name="Profil" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

function RootNavigator() {
  const { state, isHydrated } = useApp();

  if (!isHydrated) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: COLORS.surface,
        }}
      >
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!state.hasOnboarded) {
    return <OnboardingScreen />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="MainTabs" component={MainTabs} />
        <Stack.Screen
          name="Lesson"
          component={LessonScreen}
          options={{ presentation: 'fullScreenModal' }}
        />
        <Stack.Screen
          name="Dialogue"
          component={DialogueScreen}
          options={{ presentation: 'fullScreenModal' }}
        />
        <Stack.Screen
          name="Exam"
          component={ExamScreen}
          options={{ presentation: 'fullScreenModal' }}
        />
        <Stack.Screen
          name="Review"
          component={ReviewScreen}
          options={{ presentation: 'fullScreenModal' }}
        />
        <Stack.Screen
          name="FreeChat"
          component={FreeChatScreen}
          options={{ presentation: 'fullScreenModal' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider style={{ flex: 1, minHeight: 0, width: '100%' }}>
      <AppProvider>
        <StatusBar style="dark" />
        <RootNavigator />
      </AppProvider>
    </SafeAreaProvider>
  );
}
