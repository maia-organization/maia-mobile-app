import { PreSessionScreen } from '../screens/PreSessionScreen';
import { RunningPreferencesScreen } from '../screens/RunningPreferencesScreen';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { CycleEducationScreen } from '../screens/CycleEducationScreen';
import { FeedbackScreen } from '../screens/FeedbackScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { MessagingScreen } from '../screens/MessagingScreen';
import { GroupsScreen } from '../screens/GroupsScreen';
import { GroupDetailScreen } from '../screens/GroupDetailScreen';
import { FollowsScreen } from '../screens/FollowsScreen';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { ProfileSettingsScreen } from '../screens/ProfileSettingsScreen';
import { ProfileSetupScreen } from '../screens/ProfileSetupScreen';
import { PublishRunScreen } from '../screens/PublishRunScreen';
import { PasswordResetRequestScreen } from '../screens/PasswordResetRequestScreen';
import { PasswordResetScreen } from '../screens/PasswordResetScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { SessionScreen } from '../screens/SessionScreen';
import { SessionSummaryScreen } from '../screens/SessionSummaryScreen';
import { StatsScreen } from '../screens/StatsScreen';
import { WelcomeScreen } from '../screens/WelcomeScreen';
import { colors } from '../theme';
import { MainTabsNavigator } from './MainTabsNavigator';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { clearAuthToken, getAuthToken, saveAuthToken } from '../services/authStorage';
import { syncWeeklyGoalReminder } from '../services/weeklyGoalReminder';
import { completeOnboarding, hasCompletedOnboarding } from '../services/onboardingStorage';

const Stack = createNativeStackNavigator();

const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.ink,
    card: colors.ink,
    primary: colors.rose,
    text: colors.white
  }
};

const linking = {
  config: {
    screens: {
      PasswordReset: 'reset-password'
    }
  },
  prefixes: ['maia://']
};

export function AuthNavigator() {
  const [token, setToken] = useState(null);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    let isMounted = true;

    const restoreSession = async () => {
      try {
        const [storedToken, onboardingCompleted] = await Promise.all([
          getAuthToken(),
          hasCompletedOnboarding()
        ]);
        if (isMounted) {
          setToken(storedToken);
          setHasSeenOnboarding(onboardingCompleted);
        }
      } catch {
        if (isMounted) {
          setToken(null);
          setHasSeenOnboarding(false);
        }
      } finally {
        if (isMounted) {
          setIsReady(true);
        }
      }
    };

    void restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleAuthenticated = async ({ token: nextToken }) => {
    await saveAuthToken(nextToken);
    setToken(nextToken);
  };

  const handleLogout = async () => {
    await clearAuthToken();
    await syncWeeklyGoalReminder(false).catch(() => {});
    setToken(null);
  };

  const handleOnboardingCompleted = async () => {
    await completeOnboarding();
    setHasSeenOnboarding(true);
  };

  if (!isReady) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.honey} />
      </View>
    );
  }

  return (
    <NavigationContainer linking={linking} theme={navigationTheme}>
      <Stack.Navigator
        initialRouteName={token ? 'MainTabs' : hasSeenOnboarding ? 'Welcome' : 'Onboarding'}
        screenOptions={{
          animation: reduceMotion ? 'none' : 'slide_from_right',
          contentStyle: { backgroundColor: colors.ink },
          headerShown: false
        }}
      >
        <Stack.Screen name="Onboarding">
          {(props) => <OnboardingScreen {...props} onComplete={handleOnboardingCompleted} />}
        </Stack.Screen>
        <Stack.Screen component={WelcomeScreen} name="Welcome" />
        <Stack.Screen name="Login">
          {(props) => <LoginScreen {...props} onAuthenticated={handleAuthenticated} />}
        </Stack.Screen>
        <Stack.Screen name="Register">
          {(props) => <RegisterScreen {...props} onAuthenticated={handleAuthenticated} />}
        </Stack.Screen>
        <Stack.Screen component={PasswordResetRequestScreen} name="PasswordResetRequest" />
        <Stack.Screen component={PasswordResetScreen} name="PasswordReset" />
        <Stack.Screen component={MainTabsNavigator} name="MainTabs" />
        <Stack.Screen component={CycleEducationScreen} name="CycleEducation" />
        <Stack.Screen component={PreSessionScreen} name="PreSession" />
        <Stack.Screen component={RunningPreferencesScreen} name="RunningPreferences" />
        <Stack.Screen component={SessionScreen} name="Session" />
        <Stack.Screen component={SessionSummaryScreen} name="SessionSummary" />
        <Stack.Screen component={FeedbackScreen} name="Feedback" />
        <Stack.Screen component={MessagingScreen} name="Messages" />
        <Stack.Screen component={GroupsScreen} name="Groups" />
        <Stack.Screen component={GroupDetailScreen} name="GroupDetail" />
        <Stack.Screen component={FollowsScreen} name="Follows" />
        <Stack.Screen component={PublishRunScreen} name="PublishRun" />
        <Stack.Screen component={StatsScreen} name="Stats" />
        <Stack.Screen component={ProfileSetupScreen} name="ProfileSetup" />
        <Stack.Screen name="ProfileSettings">
          {(props) => <ProfileSettingsScreen {...props} onLogout={handleLogout} />}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loading: {
    alignItems: 'center',
    backgroundColor: colors.ink,
    flex: 1,
    justifyContent: 'center'
  }
});
