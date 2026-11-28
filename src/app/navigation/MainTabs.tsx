import React from 'react';
import { View, Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  LayoutDashboard,
  Bird,
  ClipboardList,
  Tag,
  CircleDollarSign,
} from 'lucide-react-native';

import { useAuth } from '../../features/auth';
import { FirmHeader } from '../../features/farms';
import { DashboardScreen } from '../../features/dashboard';
import { BatchesScreen } from '../../features/batches';
import { DailyLogScreen } from '../../features/daily-logs';
import { SalesScreen } from '../../features/sales';
import { ExpensesScreen } from '../../features/expenses';
import { colors } from '../../core/theme';
import { useModalVisibility } from '../../core/context/ModalContext';

const Tab = createBottomTabNavigator();

function renderTabIcon(routeName: string, focused: boolean) {
  const color = focused ? colors.brand : colors.textMuted;
  const size = focused ? 22 : 18;

  switch (routeName) {
    case 'Dashboard':
      return <LayoutDashboard size={size} color={color} />;
    case 'Batches':
      return <Bird size={size} color={color} />;
    case 'Daily Log':
      return <ClipboardList size={size} color={color} />;
    case 'Sales':
      return <Tag size={size} color={color} />;
    case 'Expenses':
      return <CircleDollarSign size={size} color={color} />;
    default:
      return <LayoutDashboard size={size} color={color} />;
  }
}

export function MainTabs() {
  const { user } = useAuth();
  const { isModalOpen } = useModalVisibility();
  const isWorker = user?.role === 'worker';

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <FirmHeader />
      <Tab.Navigator
        id="main-tabs"
        initialRouteName="Dashboard"
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused }) => renderTabIcon(route.name, focused),
          tabBarLabel: ({ focused }) => (
            <Text
              style={{
                fontSize: 10,
                fontWeight: focused ? '800' : '600',
                color: focused ? colors.brand : colors.textMuted,
                marginBottom: 3,
                textAlign: 'center',
              }}
            >
              {route.name === 'Batches' ? 'Flocks' : route.name}
            </Text>
          ),
          tabBarStyle: isModalOpen
            ? { display: 'none', height: 0, opacity: 0 }
            : {
                backgroundColor: colors.surface,
                borderTopColor: colors.border,
                borderTopWidth: 1,
                height: 68,
                paddingTop: 6,
              },
          tabBarActiveTintColor: colors.brand,
          tabBarInactiveTintColor: colors.textMuted,
          headerShown: false,
        })}
      >
        <Tab.Screen name="Dashboard" component={DashboardScreen} />
        <Tab.Screen name="Batches" component={BatchesScreen} />
        <Tab.Screen name="Daily Log" component={DailyLogScreen} />

        {!isWorker && <Tab.Screen name="Sales" component={SalesScreen} />}
        {!isWorker && <Tab.Screen name="Expenses" component={ExpensesScreen} />}
      </Tab.Navigator>
    </View>
  );
}
