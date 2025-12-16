import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  SafeAreaView,
  StatusBar,
  TextInput,
  Switch,
  Alert,
} from "react-native";
import { storageService } from "../services/StorageService";
import { summaryService } from "../services/SummaryService";
import { speechRecognitionService } from "../services/SpeechRecognitionService";
import { UserSettings } from "../types";

interface Props {
  navigation: any;
}

export const SettingsScreen: React.FC<Props> = ({ navigation }) => {
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [serverUrl, setServerUrl] = useState("http://localhost:8000");
  const [isApiKeyVisible, setIsApiKeyVisible] = useState(false);
  const [serverStatus, setServerStatus] = useState<
    "checking" | "online" | "offline"
  >("checking");

  useEffect(() => {
    loadSettings();
  }, []);

  useEffect(() => {
    checkServerStatus();
  }, [serverUrl]);

  const loadSettings = async () => {
    const data = await storageService.getSettings();
    setSettings(data);
    setApiKey(data.openaiApiKey || "");
    setServerUrl(data.serverUrl || "http://localhost:8000");
  };

  const checkServerStatus = async () => {
    setServerStatus("checking");
    speechRecognitionService.setServerUrl(serverUrl);
    const isOnline = await speechRecognitionService.checkServerHealth();
    setServerStatus(isOnline ? "online" : "offline");
  };

  const updateSetting = async (key: keyof UserSettings, value: any) => {
    if (!settings) return;
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    await storageService.saveSettings(updated);
  };

  const saveApiKey = async () => {
    await updateSetting("openaiApiKey", apiKey);
    summaryService.setApiKey(apiKey);
    Alert.alert("저장 완료", "API 키가 저장되었습니다.");
  };

  const saveServerUrl = async () => {
    await updateSetting("serverUrl", serverUrl);
    speechRecognitionService.setServerUrl(serverUrl);
    checkServerStatus();
    Alert.alert("저장 완료", "서버 주소가 저장되었습니다.");
  };

  const clearAllData = () => {
    Alert.alert(
      "데이터 삭제",
      "모든 대화 기록이 삭제됩니다. 계속하시겠습니까?",
      [
        { text: "취소", style: "cancel" },
        {
          text: "삭제",
          style: "destructive",
          onPress: async () => {
            await storageService.clearAllData();
            Alert.alert("완료", "모든 데이터가 삭제되었습니다.");
          },
        },
      ]
    );
  };

  if (!settings) return null;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Text style={styles.backText}>이전</Text>
        </Pressable>
        <Text style={styles.title}>설정</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>STT 서버 설정</Text>
          <View style={styles.card}>
            <Text style={styles.cardLabel}>서버 주소</Text>
            <Text style={styles.cardDescription}>
              음성인식 백엔드 서버 주소를 입력하세요
            </Text>
            <View style={styles.apiKeyContainer}>
              <TextInput
                style={styles.apiKeyInput}
                value={serverUrl}
                onChangeText={setServerUrl}
                placeholder="http://localhost:8000"
                placeholderTextColor="#ADB5BD"
                autoCapitalize="none"
                autoCorrect={false}
              />
              <View
                style={[
                  styles.statusDot,
                  serverStatus === "online" && styles.statusOnline,
                  serverStatus === "offline" && styles.statusOffline,
                  serverStatus === "checking" && styles.statusChecking,
                ]}
              />
            </View>
            <Pressable style={styles.saveButton} onPress={saveServerUrl}>
              <Text style={styles.saveButtonText}>저장</Text>
            </Pressable>
            <Text style={styles.statusText}>
              {serverStatus === "online" && "서버 연결됨"}
              {serverStatus === "offline" && "서버에 연결할 수 없습니다"}
              {serverStatus === "checking" && "연결 확인 중..."}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>GPT 요약 설정 (선택)</Text>
          <View style={styles.card}>
            <Text style={styles.cardLabel}>OpenAI API 키</Text>
            <Text style={styles.cardDescription}>
              대화 요약(GPT)에 사용됩니다 (없어도 기본 요약 제공)
            </Text>
            <View style={styles.apiKeyContainer}>
              <TextInput
                style={styles.apiKeyInput}
                value={apiKey}
                onChangeText={setApiKey}
                placeholder="sk-..."
                placeholderTextColor="#ADB5BD"
                secureTextEntry={!isApiKeyVisible}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Pressable
                style={styles.visibilityButton}
                onPress={() => setIsApiKeyVisible(!isApiKeyVisible)}
              >
                <Text style={styles.visibilityText}>
                  {isApiKeyVisible ? "숨기기" : "보기"}
                </Text>
              </Pressable>
            </View>
            <Pressable style={styles.saveButton} onPress={saveApiKey}>
              <Text style={styles.saveButtonText}>저장</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>표시 설정</Text>
          <View style={styles.card}>
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>감정 표시</Text>
                <Text style={styles.settingDescription}>
                  대화의 감정 톤을 표시합니다
                </Text>
              </View>
              <Switch
                value={settings.showEmotions}
                onValueChange={(value) => updateSetting("showEmotions", value)}
                trackColor={{ false: "#E9ECEF", true: "#3182F6" }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View style={styles.divider} />

            <View style={styles.settingRow}>
              <Text style={styles.settingLabel}>글자 크기</Text>
            </View>
            <View style={styles.fontSizeContainer}>
              {(["small", "medium", "large"] as const).map((size) => (
                <Pressable
                  key={size}
                  style={[
                    styles.fontSizeButton,
                    settings.fontSize === size && styles.fontSizeButtonActive,
                  ]}
                  onPress={() => updateSetting("fontSize", size)}
                >
                  <Text
                    style={[
                      styles.fontSizeText,
                      settings.fontSize === size && styles.fontSizeTextActive,
                    ]}
                  >
                    {size === "small"
                      ? "작게"
                      : size === "medium"
                      ? "보통"
                      : "크게"}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>하이라이트 설정</Text>
          <View style={styles.card}>
            {[
              {
                key: "highlightDates",
                label: "날짜/시간",
                desc: "날짜와 시간 정보",
              },
              {
                key: "highlightMoney",
                label: "금액",
                desc: "돈과 관련된 정보",
              },
              { key: "highlightNames", label: "이름", desc: "사람 이름" },
              {
                key: "highlightImportant",
                label: "중요 키워드",
                desc: "중요, 주의 등",
              },
            ].map((item, index) => (
              <React.Fragment key={item.key}>
                {index > 0 && <View style={styles.divider} />}
                <View style={styles.settingRow}>
                  <View style={styles.settingInfo}>
                    <Text style={styles.settingLabel}>{item.label}</Text>
                    <Text style={styles.settingDescription}>{item.desc}</Text>
                  </View>
                  <Switch
                    value={settings[item.key as keyof UserSettings] as boolean}
                    onValueChange={(value) =>
                      updateSetting(item.key as keyof UserSettings, value)
                    }
                    trackColor={{ false: "#E9ECEF", true: "#3182F6" }}
                    thumbColor="#FFFFFF"
                  />
                </View>
              </React.Fragment>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>저장 설정</Text>
          <View style={styles.card}>
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>자동 저장</Text>
                <Text style={styles.settingDescription}>
                  대화 종료 시 자동으로 저장
                </Text>
              </View>
              <Switch
                value={settings.autoSave}
                onValueChange={(value) => updateSetting("autoSave", value)}
                trackColor={{ false: "#E9ECEF", true: "#3182F6" }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>데이터 관리</Text>
          <View style={styles.card}>
            <Pressable style={styles.dangerButton} onPress={clearAllData}>
              <Text style={styles.dangerButtonText}>모든 데이터 삭제</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>들리다 v1.0.0</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F7F8FA",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F3F5",
  },
  backButton: {
    width: 60,
  },
  backText: {
    fontSize: 16,
    color: "#3182F6",
    fontWeight: "500",
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#191F28",
  },
  placeholder: {
    width: 60,
  },
  content: {
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#8B95A1",
    marginBottom: 12,
    marginLeft: 4,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
  },
  cardLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: "#191F28",
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 13,
    color: "#8B95A1",
    marginBottom: 12,
  },
  apiKeyContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  apiKeyInput: {
    flex: 1,
    backgroundColor: "#F1F3F5",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: "#191F28",
  },
  visibilityButton: {
    marginLeft: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  visibilityText: {
    fontSize: 14,
    color: "#3182F6",
    fontWeight: "500",
  },
  saveButton: {
    backgroundColor: "#3182F6",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
  },
  settingInfo: {
    flex: 1,
    marginRight: 12,
  },
  settingLabel: {
    fontSize: 15,
    fontWeight: "500",
    color: "#191F28",
    marginBottom: 2,
  },
  settingDescription: {
    fontSize: 13,
    color: "#8B95A1",
  },
  divider: {
    height: 1,
    backgroundColor: "#F1F3F5",
    marginVertical: 8,
  },
  fontSizeContainer: {
    flexDirection: "row",
    gap: 8,
    marginTop: 8,
  },
  fontSizeButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#F1F3F5",
    alignItems: "center",
  },
  fontSizeButtonActive: {
    backgroundColor: "#3182F6",
  },
  fontSizeText: {
    fontSize: 14,
    color: "#4E5968",
    fontWeight: "500",
  },
  fontSizeTextActive: {
    color: "#FFFFFF",
  },
  dangerButton: {
    backgroundColor: "#FFEBEE",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
  },
  dangerButtonText: {
    color: "#EF5350",
    fontSize: 15,
    fontWeight: "600",
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginLeft: 12,
  },
  statusOnline: {
    backgroundColor: "#4CAF50",
  },
  statusOffline: {
    backgroundColor: "#EF5350",
  },
  statusChecking: {
    backgroundColor: "#FFA726",
  },
  statusText: {
    fontSize: 12,
    color: "#8B95A1",
    textAlign: "center",
    marginTop: 8,
  },
  footer: {
    alignItems: "center",
    paddingVertical: 24,
  },
  footerText: {
    fontSize: 13,
    color: "#ADB5BD",
  },
});
