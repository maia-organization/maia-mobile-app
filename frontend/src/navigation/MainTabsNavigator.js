import { useMemo } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Image } from 'expo-image';

import { HomeScreen } from '../screens/HomeScreen';
import { CycleScreen } from '../screens/CycleScreen';
import { CommunityScreen } from '../screens/CommunityScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { PlanningScreen } from '../screens/PlanningScreen';
import { StatsScreen } from '../screens/StatsScreen';
import { SymptomsScreen } from '../screens/SymptomsScreen';
import { colors, fonts, spacing } from '../theme';
import { useReducedMotion } from '../hooks/useReducedMotion';

const Tab = createBottomTabNavigator();

const tabs = [
  {
    label: 'Accueil',
    name: 'Home',
    muted: require('../../assets/figma/nav-home-muted.svg'),
    active: require('../../assets/figma/nav-home-active.svg')
  },
  {
    label: 'Cycle',
    name: 'Cycle',
    muted: require('../../assets/figma/nav-cycle-muted.svg'),
    active: require('../../assets/figma/nav-cycle-active.svg')
  },
  {
    label: 'Communauté',
    name: 'Community',
    muted: require('../../assets/figma/nav-community-muted.svg'),
    active: require('../../assets/figma/nav-community-active.svg')
  },
  { label: 'Planning', name: 'Planning', calendar: require('../../assets/figma/nav-calendar.svg') },
  { label: 'Objectifs', name: 'Stats' },
  {
    label: 'Profil',
    name: 'Profile',
    muted: require('../../assets/figma/nav-profile-muted.svg'),
    active: require('../../assets/figma/nav-profile-active.svg')
  }
];

export function BottomNavigation({ descriptors, insets, navigation, state }) {
  return (
    <View
      accessibilityRole="tablist"
      style={[styles.tabBar, { paddingBottom: Math.max(insets?.bottom || 0, spacing.sm) }]}
    >
      <View style={styles.tabBarInner}>
        {state.routes.map((route, index) => {
          const tab = tabs.find(({ name }) => name === route.name);
          if (!tab) return null;

          const { options } = descriptors[route.key];
          const isCurrentRoute = state.index === index;
          const isFocused =
            isCurrentRoute ||
            (route.name === 'Cycle' && state.routes[state.index].name === 'Symptoms');
          const label = options.tabBarLabel || options.title || tab.label;

          const handlePress = () => {
            const event = navigation.emit({
              canPreventDefault: true,
              target: route.key,
              type: 'tabPress'
            });

            if (!isCurrentRoute && !event.defaultPrevented) navigation.navigate(route.name);
          };

          return (
            <Pressable
              accessibilityLabel={`Aller à ${label}`}
              accessibilityRole="tab"
              accessibilityState={{ selected: isFocused }}
              key={route.key}
              onPress={handlePress}
              style={({ pressed }) => [styles.tab, pressed && styles.tabPressed]}
            >
              {tab.muted ? (
                <Image
                  source={isFocused ? tab.active : tab.muted}
                  style={styles.tabIcon}
                  contentFit="contain"
                  accessible={false}
                />
              ) : tab.calendar ? (
                <View style={styles.tabIconSlot}>
                  <Image
                    source={tab.calendar}
                    tintColor={isFocused ? colors.figmaYellow : colors.tabMuted}
                    testID="planning-tab-icon"
                    style={styles.calendarIcon}
                    contentFit="contain"
                    accessible={false}
                  />
                </View>
              ) : route.name === 'Stats' ? (
                <View
                  style={styles.statsIcon}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  {[7.5, 12, 16].map((height) => (
                    <View
                      key={height}
                      style={[styles.statsBar, { height }, isFocused && styles.statsBarActive]}
                    />
                  ))}
                </View>
              ) : null}
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[styles.tabLabel, isFocused && styles.tabLabelActive]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function SwipeableTabScreen({ children, navigation, route }) {
  const routeIndex = tabs.findIndex((tab) => tab.name === route.name);
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          gesture.numberActiveTouches === 1 &&
          Math.abs(gesture.dx) > 18 &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy) * 2,
        onPanResponderRelease: (_, gesture) => {
          if (Math.abs(gesture.dx) < 72 || Math.abs(gesture.dx) < Math.abs(gesture.dy) * 1.5) {
            return;
          }

          const nextIndex = routeIndex + (gesture.dx < 0 ? 1 : -1);
          if (tabs[nextIndex]) navigation.navigate(tabs[nextIndex].name);
        }
      }),
    [navigation, routeIndex]
  );

  return (
    <View {...panResponder.panHandlers} style={styles.tabScreen}>
      {children}
    </View>
  );
}

function HomeTab({ onLogout, ...props }) {
  return (
    <SwipeableTabScreen {...props}>
      <HomeScreen {...props} onLogout={onLogout} />
    </SwipeableTabScreen>
  );
}

function CycleTab(props) {
  return (
    <SwipeableTabScreen {...props}>
      <CycleScreen {...props} />
    </SwipeableTabScreen>
  );
}

function CommunityTab(props) {
  return (
    <SwipeableTabScreen {...props}>
      <CommunityScreen {...props} />
    </SwipeableTabScreen>
  );
}

function PlanningTab(props) {
  return (
    <SwipeableTabScreen {...props}>
      <PlanningScreen {...props} />
    </SwipeableTabScreen>
  );
}

function StatsTab(props) {
  return (
    <SwipeableTabScreen {...props}>
      <StatsScreen {...props} />
    </SwipeableTabScreen>
  );
}

function ProfileTab(props) {
  return (
    <SwipeableTabScreen {...props}>
      <ProfileScreen {...props} />
    </SwipeableTabScreen>
  );
}

export function MainTabsNavigator({ onLogout }) {
  const reduceMotion = useReducedMotion();

  return (
    <Tab.Navigator
      screenOptions={{
        animation: reduceMotion ? 'none' : 'shift',
        headerShown: false,
        tabBarHideOnKeyboard: false
      }}
      tabBar={(props) => <BottomNavigation {...props} />}
    >
      <Tab.Screen name="Home" options={{ tabBarLabel: 'Accueil' }}>
        {(props) => <HomeTab {...props} onLogout={onLogout} />}
      </Tab.Screen>
      <Tab.Screen component={CycleTab} name="Cycle" options={{ tabBarLabel: 'Cycle' }} />
      <Tab.Screen
        component={CommunityTab}
        name="Community"
        options={{ tabBarLabel: 'Communauté' }}
      />
      <Tab.Screen component={PlanningTab} name="Planning" options={{ tabBarLabel: 'Planning' }} />
      <Tab.Screen component={StatsTab} name="Stats" options={{ tabBarLabel: 'Objectifs' }} />
      <Tab.Screen
        component={SymptomsScreen}
        name="Symptoms"
        options={{ tabBarButton: () => null }}
      />
      <Tab.Screen component={ProfileTab} name="Profile" options={{ tabBarLabel: 'Profil' }} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.ink,
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.sm
  },
  tabBarInner: {
    backgroundColor: colors.surface,
    borderColor: 'rgba(252,252,252,0.1)',
    borderWidth: 0.5,
    borderRadius: 38,
    flexDirection: 'row',
    minHeight: 68,
    paddingHorizontal: 4,
    paddingVertical: 4
  },
  tab: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    minHeight: 48,
    gap: 3,
    paddingHorizontal: 1
  },
  tabIcon: { width: 24, height: 24 },
  tabIconSlot: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  calendarIcon: { width: 20, height: 22 },
  statsIcon: {
    width: 24,
    height: 24,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 2.6,
    paddingBottom: 4
  },
  statsBar: { width: 3.6, borderRadius: 1.6, backgroundColor: colors.tabMuted },
  statsBarActive: { backgroundColor: colors.figmaYellow },
  tabLabel: {
    color: colors.tabMuted,
    fontFamily: fonts.body,
    fontSize: 10,
    lineHeight: 15,
    textAlign: 'center'
  },
  tabLabelActive: { color: colors.figmaYellow },
  tabPressed: { opacity: 0.72 },
  tabScreen: {
    flex: 1
  }
});
