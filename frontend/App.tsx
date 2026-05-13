import React from "react";
import { useFonts } from "expo-font";
import { PressStart2P_400Regular } from "@expo-google-fonts/press-start-2p";
import { DMSans_400Regular, DMSans_500Medium } from "@expo-google-fonts/dm-sans";
import { Ionicons } from "@expo/vector-icons";
import { NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createStackNavigator } from "@react-navigation/stack";
import { MenuScreen } from "./src/screens/MenuScreen";
import { VoiceScreen } from "./src/screens/VoiceScreen";
import { OrderScreen } from "./src/screens/OrderScreen";
import { HistoryScreen } from "./src/screens/HistoryScreen";
import CustomizeScreen from "./src/screens/CustomizeScreen";
import CustomerDetailsScreen from "./src/screens/CustomerDetailsScreen";
import { useAppStore } from "./src/store/useAppStore";
import { theme } from "./src/constants/theme";

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

function Tabs() {
  const orderItemCount = useAppStore((s) => s.order.items.length);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.bgPanel,
          borderTopWidth: theme.borderWidth,
          borderTopColor: theme.borderColor,
          paddingBottom: 12,
          paddingTop: 8,
          height: 62
        },
        tabBarActiveTintColor: theme.accentAmber,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarLabelStyle: {
          fontFamily: theme.fontDisplay,
          fontSize: 7,
          marginTop: 2
        }
      }}
    >
      <Tab.Screen
        name="Menu"
        component={MenuScreen}
        options={{
          tabBarLabel: "Menu",
          tabBarIcon: ({ color }) => <Ionicons name="home-outline" color={color} size={18} />
        }}
      />
      <Tab.Screen
        name="Voice"
        component={VoiceScreen}
        options={{
          tabBarLabel: "Voice",
          tabBarIcon: ({ color }) => <Ionicons name="mic-outline" color={color} size={18} />
        }}
      />
      <Tab.Screen
        name="Order"
        component={OrderScreen}
        options={{
          tabBarLabel: "Order",
          tabBarIcon: ({ color }) => <Ionicons name="receipt-outline" color={color} size={18} />,
          tabBarBadge: orderItemCount > 0 ? orderItemCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: theme.accentRed,
            color: "#fff",
            fontSize: 8,
            fontFamily: theme.fontDisplay,
            minWidth: 16,
            height: 16,
            borderRadius: 8,
            borderWidth: 1.5,
            borderColor: theme.borderColor
          }
        }}
      />
      <Tab.Screen
        name="History"
        component={HistoryScreen}
        options={{
          tabBarLabel: "History",
          tabBarIcon: ({ color }) => <Ionicons name="time-outline" color={color} size={18} />
        }}
      />
    </Tab.Navigator>
  );
}

function RootStack() {
  const customerProfile = useAppStore((s) => s.customerProfile);

  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false }}
      initialRouteName={customerProfile ? "Root" : "CustomerDetails"}
    >
      <Stack.Screen name="CustomerDetails" component={CustomerDetailsScreen} />
      <Stack.Screen name="Root" component={Tabs} />
      <Stack.Screen name="Customize" component={CustomizeScreen} options={{ headerShown: false }} />
    </Stack.Navigator>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    PressStart2P_400Regular,
    DMSans_400Regular,
    DMSans_500Medium
  });

  if (!fontsLoaded) return null;

  return (
    <NavigationContainer>
      <RootStack />
    </NavigationContainer>
  );
}
