// src/navigation/MainTabNavigator.js
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import HomeScreen from '../screens/HomeScreen';
import WalletScreen from '../screens/WalletScreen';
import HistoryScreen from '../screens/HistoryScreen';
import ProfileScreen from '../screens/ProfileScreen';
import { COLORS } from '../theme';

var Tab = createBottomTabNavigator();

function getTabBarIcon(routeName) {
  return function (iconProps) {
    var color = iconProps.color;
    var size = iconProps.size;
    var focused = iconProps.focused;
    var iconName = 'home';

    if (routeName === 'HomeTab') {
      iconName = focused ? 'map' : 'map-outline';
    } else if (routeName === 'WalletTab') {
      iconName = focused ? 'wallet' : 'wallet-outline';
    } else if (routeName === 'HistoryTab') {
      iconName = focused ? 'receipt' : 'receipt-outline';
    } else if (routeName === 'ProfileTab') {
      iconName = focused ? 'person' : 'person-outline';
    }

    return <Ionicons name={iconName} size={size} color={color} />;
  };
}

export default function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={function (routeInfo) {
        var route = routeInfo.route;
        return {
          headerShown: false,
          tabBarIcon: getTabBarIcon(route.name),
          tabBarActiveTintColor: COLORS.primary,
          tabBarInactiveTintColor: COLORS.textSecondary,
          tabBarStyle: { height: 60, paddingBottom: 8, paddingTop: 6 },
        };
      }}
    >
      <Tab.Screen name="HomeTab" component={HomeScreen} options={{ tabBarLabel: 'Tram sac' }} />
      <Tab.Screen name="WalletTab" component={WalletScreen} options={{ tabBarLabel: 'Vi tien' }} />
      <Tab.Screen name="HistoryTab" component={HistoryScreen} options={{ tabBarLabel: 'Lich su' }} />
      <Tab.Screen name="ProfileTab" component={ProfileScreen} options={{ tabBarLabel: 'Ho so' }} />
    </Tab.Navigator>
  );
}
