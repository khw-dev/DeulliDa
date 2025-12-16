import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  SafeAreaView,
  StatusBar,
} from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { LiveCaptionScreen } from "./src/screens/LiveCaptionScreen";
import { ConversationListScreen } from "./src/screens/ConversationListScreen";
import { ConversationDetailScreen } from "./src/screens/ConversationDetailScreen";
import { SettingsScreen } from "./src/screens/SettingsScreen";
import { storageService } from "./src/services/StorageService";
import { summaryService } from "./src/services/SummaryService";
import { speechRecognitionService } from "./src/services/SpeechRecognitionService";

type RootStackParamList = {
  Home: undefined;
  LiveCaption: undefined;
  ConversationList: undefined;
  ConversationDetail: { conversationId: string };
  Settings: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const HomeScreen = ({ navigation }: any) => {
  useEffect(() => {
    initializeServices();
  }, []);

  const initializeServices = async () => {
    const settings = await storageService.getSettings();
    if (settings.openaiApiKey) {
      summaryService.setApiKey(settings.openaiApiKey);
    }
    if (settings.serverUrl) {
      speechRecognitionService.setServerUrl(settings.serverUrl);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <View style={styles.header}>
        <View>
          <Text style={styles.appName}>들리다</Text>
          <Text style={styles.tagline}>당신이 대화를 놓치지 않도록</Text>
        </View>
        <Pressable
          style={styles.settingsButton}
          onPress={() => navigation.navigate("Settings")}
        >
          <Text style={styles.settingsText}>설정</Text>
        </Pressable>
      </View>

      <View style={styles.content}>
        <Pressable
          style={styles.mainButton}
          onPress={() => navigation.navigate("LiveCaption")}
        >
          <View style={styles.mainButtonIcon}>
            <View style={styles.micIcon} />
          </View>
          <Text style={styles.mainButtonTitle}>실시간 자막</Text>
          <Text style={styles.mainButtonDescription}>
            대화를 텍스트로 변환합니다
          </Text>
        </Pressable>

        <Pressable
          style={styles.secondaryButton}
          onPress={() => navigation.navigate("ConversationList")}
        >
          <View style={styles.secondaryButtonContent}>
            <Text style={styles.secondaryButtonTitle}>대화 기록</Text>
            <Text style={styles.secondaryButtonDescription}>
              저장된 대화를 확인하세요
            </Text>
          </View>
          <Text style={styles.arrow}>→</Text>
        </Pressable>
      </View>

      <View style={styles.footer}>
        <View style={styles.featureList}>
          <View style={styles.featureItem}>
            <View style={[styles.featureDot, { backgroundColor: "#2E7D32" }]} />
            <Text style={styles.featureText}>날짜 강조</Text>
          </View>
          <View style={styles.featureItem}>
            <View style={[styles.featureDot, { backgroundColor: "#E65100" }]} />
            <Text style={styles.featureText}>금액 강조</Text>
          </View>
          <View style={styles.featureItem}>
            <View style={[styles.featureDot, { backgroundColor: "#7B1FA2" }]} />
            <Text style={styles.featureText}>이름 강조</Text>
          </View>
          <View style={styles.featureItem}>
            <View style={[styles.featureDot, { backgroundColor: "#C62828" }]} />
            <Text style={styles.featureText}>복약 정보</Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "#F7F8FA" },
          animation: "slide_from_right",
        }}
      >
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="LiveCaption" component={LiveCaptionScreen} />
        <Stack.Screen
          name="ConversationList"
          component={ConversationListScreen}
        />
        <Stack.Screen
          name="ConversationDetail"
          component={ConversationDetailScreen}
        />
        <Stack.Screen name="Settings" component={SettingsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 16,
  },
  appName: {
    fontSize: 28,
    fontWeight: "700",
    color: "#191F28",
    marginBottom: 4,
  },
  tagline: {
    fontSize: 15,
    color: "#8B95A1",
  },
  settingsButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#F1F3F5",
    borderRadius: 20,
  },
  settingsText: {
    fontSize: 14,
    color: "#4E5968",
    fontWeight: "500",
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  mainButton: {
    backgroundColor: "#3182F6",
    borderRadius: 24,
    padding: 28,
    alignItems: "center",
    marginBottom: 16,
  },
  mainButtonIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  micIcon: {
    width: 20,
    height: 28,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
  },
  mainButtonTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#FFFFFF",
    marginBottom: 8,
  },
  mainButtonDescription: {
    fontSize: 15,
    color: "rgba(255,255,255,0.8)",
  },
  secondaryButton: {
    backgroundColor: "#F7F8FA",
    borderRadius: 20,
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  secondaryButtonContent: {
    flex: 1,
  },
  secondaryButtonTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: "#191F28",
    marginBottom: 4,
  },
  secondaryButtonDescription: {
    fontSize: 14,
    color: "#8B95A1",
  },
  arrow: {
    fontSize: 20,
    color: "#ADB5BD",
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  featureList: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 16,
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  featureDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  featureText: {
    fontSize: 13,
    color: "#8B95A1",
  },
});
