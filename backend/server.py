import asyncio
import json
import os
import tempfile
import httpx
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import base64
from dotenv import load_dotenv
import librosa
import numpy as np

load_dotenv()

app = FastAPI(title="DeulliDa STT Server")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_API_URL = "https://api.groq.com/openai/v1/audio/transcriptions"

def analyze_audio_emotion(audio_data: bytes) -> dict:
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
        f.write(audio_data)
        temp_path = f.name
    
    try:
        y, sr = librosa.load(temp_path, sr=None)
        
        pitches, magnitudes = librosa.piptrack(y=y, sr=sr)
        pitch_values = []
        for t in range(pitches.shape[1]):
            index = magnitudes[:, t].argmax()
            pitch = pitches[index, t]
            if pitch > 0:
                pitch_values.append(pitch)
        
        mean_pitch = np.mean(pitch_values) if pitch_values else 0
        pitch_std = np.std(pitch_values) if pitch_values else 0
        
        rms = librosa.feature.rms(y=y)[0]
        mean_energy = np.mean(rms)
        energy_std = np.std(rms)
        
        tempo, _ = librosa.beat.beat_track(y=y, sr=sr)
        
        zcr = librosa.feature.zero_crossing_rate(y)[0]
        mean_zcr = np.mean(zcr)
        
        emotion = "neutral"
        confidence = 0.5
        
        if mean_pitch > 200 and energy_std > 0.02:
            if pitch_std > 50:
                emotion = "surprised"
                confidence = 0.75
            else:
                emotion = "happy"
                confidence = 0.7
        elif mean_pitch < 150 and mean_energy < 0.02:
            emotion = "sad"
            confidence = 0.65
        elif mean_energy > 0.05 and mean_zcr > 0.1:
            emotion = "angry"
            confidence = 0.7
        elif pitch_std > 60 and energy_std > 0.03:
            emotion = "excited"
            confidence = 0.68
        elif mean_energy < 0.015 and pitch_std < 30:
            emotion = "fearful"
            confidence = 0.6
        
        return {
            "emotion": emotion,
            "confidence": confidence,
            "audio_features": {
                "mean_pitch": float(mean_pitch),
                "pitch_std": float(pitch_std),
                "mean_energy": float(mean_energy),
                "energy_std": float(energy_std),
                "tempo": float(tempo),
                "mean_zcr": float(mean_zcr)
            }
        }
    except Exception as e:
        print(f"Audio analysis error: {e}")
        return {"emotion": "neutral", "confidence": 0.5}
    finally:
        os.unlink(temp_path)

async def transcribe_audio(audio_data: bytes, language: str = "ko") -> str:
    if not GROQ_API_KEY:
        raise HTTPException(status_code=500, detail="GROQ_API_KEY not set")
    
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
        f.write(audio_data)
        temp_path = f.name
    
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            with open(temp_path, "rb") as audio_file:
                files = {"file": ("audio.wav", audio_file, "audio/wav")}
                data = {
                    "model": "whisper-large-v3-turbo",
                    "language": language,
                    "response_format": "json"
                }
                headers = {"Authorization": f"Bearer {GROQ_API_KEY}"}
                
                response = await client.post(
                    GROQ_API_URL,
                    files=files,
                    data=data,
                    headers=headers
                )
                
                if response.status_code != 200:
                    print(f"Groq API error: {response.text}")
                    return ""
                
                result = response.json()
                return result.get("text", "").strip()
    finally:
        os.unlink(temp_path)


@app.get("/health")
async def health_check():
    return {"status": "ok", "groq_configured": bool(GROQ_API_KEY)}


@app.post("/transcribe")
async def transcribe_endpoint(file: UploadFile = File(...), language: str = "ko"):
    audio_data = await file.read()
    text = await transcribe_audio(audio_data, language)
    emotion_data = analyze_audio_emotion(audio_data)
    return {
        "text": text,
        "emotion": emotion_data.get("emotion", "neutral"),
        "emotion_confidence": emotion_data.get("confidence", 0.5),
        "audio_features": emotion_data.get("audio_features", {})
    }


@app.websocket("/ws/transcribe")
async def websocket_transcribe(websocket: WebSocket):
    await websocket.accept()
    print("WebSocket client connected")
    
    try:
        while True:
            data = await websocket.receive()
            
            if "bytes" in data:
                audio_data = data["bytes"]
            elif "text" in data:
                message = json.loads(data["text"])
                if message.get("type") == "audio":
                    audio_data = base64.b64decode(message["data"])
                elif message.get("type") == "ping":
                    await websocket.send_json({"type": "pong"})
                    continue
                else:
                    continue
            else:
                continue
            
            if len(audio_data) < 1000:
                continue
                
            try:
                text = await transcribe_audio(audio_data)
                if text:
                    await websocket.send_json({
                        "type": "transcription",
                        "text": text,
                        "isFinal": True
                    })
            except Exception as e:
                print(f"Transcription error: {e}")
                await websocket.send_json({
                    "type": "error",
                    "message": str(e)
                })
                
    except WebSocketDisconnect:
        print("WebSocket client disconnected")
    except Exception as e:
        print(f"WebSocket error: {e}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
