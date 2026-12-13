import { useLocalization } from '@/hooks/use-localization';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '@/constants/theme';

export default function TabsLayout() {
  const { t } = useLocalization();
  const insets = useSafeAreaInsets();
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: theme.colors.text,
      tabBarInactiveTintColor: theme.colors.text,
      tabBarActiveBackgroundColor: theme.colors.surface,
      tabBarLabelPosition: 'below-icon',
      tabBarLabelStyle: { fontFamily: theme.typography.fontFamily, ...theme.typography.label },
      tabBarStyle: { backgroundColor: theme.colors.background, borderTopColor: theme.colors.surface, height: 76 + insets.bottom, paddingTop: 8, paddingBottom: Math.max(insets.bottom, 8) },
    }}>
      <Tabs.Screen name="index" options={{ title: t('navigation.home'), tabBarAccessibilityLabel: t('navigation.home'), tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? 'home' : 'home-outline'} color={typeof color === 'string' ? color : theme.colors.text} size={size} /> }} />
      <Tabs.Screen name="chapters" options={{ title: t('navigation.chapters'), tabBarAccessibilityLabel: t('navigation.chapters'), tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? 'book' : 'book-outline'} color={typeof color === 'string' ? color : theme.colors.text} size={size} /> }} />
      <Tabs.Screen name="search" options={{ title: t('navigation.search'), tabBarAccessibilityLabel: t('navigation.search'), tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? 'search' : 'search-outline'} color={typeof color === 'string' ? color : theme.colors.text} size={size} /> }} />
      <Tabs.Screen name="bookmarks" options={{ title: t('navigation.bookmarks'), tabBarAccessibilityLabel: t('navigation.bookmarks'), tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? 'bookmark' : 'bookmark-outline'} color={typeof color === 'string' ? color : theme.colors.text} size={size} /> }} />
    </Tabs>
  );
}
