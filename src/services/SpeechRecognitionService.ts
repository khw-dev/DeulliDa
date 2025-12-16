import { Audio } from "expo-av";
import * as FileSystem from "expo-file-system/legacy";
import { SpeechRecognitionResult } from "../types";

const DEFAULT_SERVER_URL = "http://localhost:8000";

class SpeechRecognitionService {
  private recording: Audio.Recording | null = null;
  private isRecording = false;
  private serverUrl: string = DEFAULT_SERVER_URL;
  private onResultCallback: ((result: SpeechRecognitionResult) => void) | null =
    null;
  private recordingTimer: NodeJS.Timeout | null = null;
  private silenceTimer: NodeJS.Timeout | null = null;
  private lastAudioLevel = 0;
  private silenceThreshold = -40;
  private silenceDuration = 0;
  private minRecordingTime = 1000;

  setServerUrl(url: string): void {
    this.serverUrl = url;
  }

  async requestPermissions(): Promise<boolean> {
    try {
      const permission = await Audio.requestPermissionsAsync();
      return permission.granted;
    } catch (error) {
      return false;
    }
  }

  async checkServerHealth(): Promise<boolean> {
    try {
      const response = await fetch(`${this.serverUrl}/health`);
      return response.ok;
    } catch {
      return false;
    }
  }

  async startListening(
    onResult: (result: SpeechRecognitionResult) => void
  ): Promise<boolean> {
    try {
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        return false;
      }

      this.onResultCallback = onResult;

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync({
        ...Audio.RecordingOptionsPresets.HIGH_QUALITY,
        isMeteringEnabled: true,
      });

      this.recording = recording;
      this.isRecording = true;
      this.silenceDuration = 0;

      this.startSilenceDetection();
      this.startSegmentedRecording();

      return true;
    } catch (error) {
      console.error("Recording start failed:", error);
      return false;
    }
  }

  private async startSilenceDetection(): Promise<void> {
    this.silenceTimer = setInterval(async () => {
      if (!this.isRecording || !this.recording) return;

      try {
        const status = await this.recording.getStatusAsync();
        if (status.isRecording && status.metering !== undefined) {
          const audioLevel = status.metering;

          if (audioLevel < this.silenceThreshold) {
            this.silenceDuration += 200;

            if (
              this.silenceDuration >= 1500 &&
              status.durationMillis > this.minRecordingTime
            ) {
              await this.processCurrentRecording();
            }
          } else {
            this.silenceDuration = 0;
          }

          this.lastAudioLevel = audioLevel;
        }
      } catch (error) {
        console.error("Silence detection error:", error);
      }
    }, 200);
  }

  private async processCurrentRecording(): Promise<void> {
    if (!this.recording || !this.isRecording) return;

    try {
      const status = await this.recording.getStatusAsync();
      if (status.isRecording) {
        await this.recording.stopAndUnloadAsync();
        const uri = this.recording.getURI();

        if (uri && this.onResultCallback) {
          const result = await this.transcribeWithServer(uri);
          if (result) {
            this.onResultCallback(result);
          }
        }
      }
      this.recording = null;

      if (this.isRecording) {
        const { recording } = await Audio.Recording.createAsync({
          ...Audio.RecordingOptionsPresets.HIGH_QUALITY,
          isMeteringEnabled: true,
        });
        this.recording = recording;
        this.silenceDuration = 0;
      }
    } catch (error) {
      console.error("Process recording error", error);
    }
  }

  private async startSegmentedRecording(): Promise<void> {
    this.recordingTimer = setInterval(async () => {
      if (!this.isRecording) return;

      try {
        const status = await this.recording?.getStatusAsync();
        if (status && status.isRecording && status.durationMillis > 15000) {
          await this.processCurrentRecording();
        }
      } catch (error) {
        console.error("Segment recording error", error);
      }
    }, 1000);
  }

  private async transcribeWithServer(
    uri: string
  ): Promise<SpeechRecognitionResult | null> {
    try {
      const fileInfo = await FileSystem.getInfoAsync(uri);
      if (!fileInfo.exists) {
        console.error("File does not exist", uri);
        return null;
      }

      const formData = new FormData();
      formData.append("file", {
        uri: uri,
        type: "audio/m4a",
        name: "recording.m4a",
      } as any);

      console.log("Sending request to", `${this.serverUrl}/transcribe`);

      const response = await fetch(`${this.serverUrl}/transcribe`, {
        method: "POST",
        body: formData,
        headers: {
          Accept: "application/json",
        },
      });

      console.log("Response status", response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Server error", errorText);
        return null;
      }

      const data = await response.json();
      const text = data.text?.trim();

      if (!text) return null;

      return {
        text,
        confidence: 0.95,
        isFinal: true,
        timestamp: new Date(),
        emotion: data.emotion,
        emotionConfidence: data.emotion_confidence,
      };
    } catch (error) {
      console.error("Transcription failed:", error);
      if (error instanceof Error) {
        console.error("Error details:", error.message);
        if (error.message.includes("Network request failed")) {
          console.error("네트워크 연결 실패. 서버 URL을 확인", this.serverUrl);
        }
      }
      return null;
    }
  }

  async stopListening(): Promise<void> {
    this.isRecording = false;

    if (this.silenceTimer) {
      clearInterval(this.silenceTimer);
      this.silenceTimer = null;
    }

    if (this.recordingTimer) {
      clearInterval(this.recordingTimer);
      this.recordingTimer = null;
    }

    if (this.recording) {
      try {
        const status = await this.recording.getStatusAsync();
        if (status.isRecording || status.canRecord) {
          await this.recording.stopAndUnloadAsync();
        }
      } catch (error) {
        console.error("Stop recording error:", error);
      }
      this.recording = null;
    }

    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
    });

    this.onResultCallback = null;
    this.silenceDuration = 0;
  }

  getIsRecording(): boolean {
    return this.isRecording;
  }
}

export const speechRecognitionService = new SpeechRecognitionService();
