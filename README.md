# Speech Translator Local

🎤 Ứng dụng web cục bộ cho việc ghi âm hoặc tải lên tệp âm thanh, chuyển đổi giọng nói thành văn bản bằng faster-whisper, dịch thông qua giao diện dịch có thể cắm được, và lưu trữ lịch sử transcript trong SQLite.

## 📋 Tổng Quan

**Speech Translator Local** là một nền tảng dịch thuật âm thanh cục bộ đầy đủ tính năng, được thiết kế để chạy trên máy tính cá nhân mà không cần kết nối internet. Ứng dụng hỗ trợ:

- 🎙️ Ghi âm trực tiếp từ micrô
- 📁 Tải lên và xử lý tệp âm thanh (MP3, WAV, M4A, v.v.)
- 🤖 Chuyển đổi giọng nói → văn bản (ASR) bằng Faster-Whisper
- 🌐 Dịch đa ngôn ngữ (Google, Ollama, Argos Translate)
- 💾 Lịch sử transcript được lưu trữ trong SQLite
- 🔌 WebSocket support cho streaming real-time
- 📊 Giao diện trực quan với Tailwind CSS
- 🐳 Hỗ trợ Docker Compose

## 🎯 Tính Năng Chính

- **Nhận Dạng Giọng Nói (ASR)**: Sử dụng Faster-Whisper với các mô hình tối ưu hóa CPU
- **Dịch Thuật**: Hỗ trợ nhiều provider (Google Translate, Ollama, Argos)
- **Lịch Sử**: Lưu trữ tất cả các bản ghi âm và transcript
- **VAD (Voice Activity Detection)**: Phát hiện giọng nói tự động
- **Tải Lên Tệp**: Hỗ trợ tệp âm thanh lớn (max 200MB)
- **API REST**: Endpoints đầy đủ cho integration

## 🏗️ Kiến Trúc

```
┌─────────────────────────────────────────────┐
│         Frontend (React + TypeScript)       │
│  - AudioWaveform, RecorderPanel             │
│  - TranscriptViewer, LanguageSelector       │
│  - WebSocket Connection Management          │
└──────────────┬──────────────────────────────┘
               │ HTTP/WebSocket (port 5173)
               │
┌──────────────┴──────────────────────────────┐
│      Backend (FastAPI + Python)             │
│  - /api/transcribe-file (Upload & ASR)      │
│  - /ws/transcribe (WebSocket Streaming)     │
│  - /api/history (Transcript History)        │
│  - Translation Services Layer                │
└──────────────┬──────────────────────────────┘
               │
        ┌──────┴──────┐
        │             │
   ┌────▼─────┐  ┌───▼────────┐
   │  SQLite  │  │ Storage    │
   │   DB     │  │ (Audios,   │
   │          │  │ Transcripts│
   └──────────┘  └────────────┘
```

## 💻 Yêu Cầu Hệ Thống

### Phần Cứng Khuyến Nghị

- **OS**: Linux Mint 22.2 hoặc Ubuntu 22.04+
- **CPU**: Intel Core i7-1260P hoặc tương đương (hoặc AMD Ryzen 7)
- **RAM**: 16 GB
- **Storage**: 20+ GB (cho Whisper models)
- **GPU**: Không bắt buộc (CPU-optimized)

### Phần Mềm

```bash
sudo apt update
sudo apt install -y ffmpeg python3.11 python3.11-venv nodejs npm
```

**Phiên Bản:**
- Python: 3.11+
- Node.js: 18+
- npm: 9+

## ⚙️ Cài Đặt Nhanh

### 1. Backend Setup

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env  # Hoặc chỉnh sửa .env hiện tại
python -m uvicorn app.main:app --host 127.0.0.1 --port 18300 --reload
```

**Kiểm tra Sức Khỏe:**
```bash
curl http://127.0.0.1:18300/api/health
```

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Mở trình duyệt: `http://localhost:5173`

### 3. Chạy Cả Hai Cùng Lúc

```bash
./scripts/run_dev.sh
```

## 🔧 Cấu Hình (Environment Variables)

### ASR (Automatic Speech Recognition)

```env
# Whisper Configuration
ASR_ENGINE=faster-whisper
WHISPER_MODEL=small              # base, small, medium, large-v3
WHISPER_DEVICE=cpu               # cpu hoặc cuda
WHISPER_COMPUTE_TYPE=int8        # int8, int16, float16, float32
WHISPER_INITIAL_PROMPT=...       # Gợi ý ban đầu cho Whisper
BEAM_SIZE=1                       # Beam search size
CPU_THREADS=8                     # Số luồng CPU
```

### VAD (Voice Activity Detection)

```env
VAD_ENABLED=true
VAD_MIN_SPEECH_MS=250            # Thời gian phát hiện tối thiểu
VAD_MIN_SILENCE_MS=700           # Thời gian im lặng để kết thúc
SAMPLE_RATE=16000                # Hz
AUDIO_CHANNELS=1                 # Mono
MAX_AUDIO_UPLOAD_MB=200
REALTIME_PARTIAL_CHUNKS=5
```

### Translation

```env
TRANSLATION_PROVIDER=google      # google, ollama, argos, none
TRANSLATION_API_KEY=             # Nếu cần

# Ollama Configuration (nếu dùng ollama)
OLLAMA_URL=https://api.example/ollama
OLLAMA_MODEL=qwen2.5:14b
OLLAMA_API_KEY=your-api-key
OLLAMA_AUTH_HEADER=apikey
```

### Database & Storage

```env
DATABASE_URL=sqlite:///./storage/transcripts.db
STORAGE_DIR=storage
```

## 🧪 Kiểm Tra Chức Năng

### Test Upload Tệp Âm Thanh

```bash
curl -X POST http://127.0.0.1:18300/api/transcribe-file \
  -F "file=@/path/to/audio.wav" \
  -F "source_language=vi" \
  -F "target_language=en" \
  -F "translate=true"
```

### Test Ghi Âm Micrô

1. Khởi động backend và frontend
2. Mở `http://localhost:5173`
3. Cho phép quyền truy cập micrô
4. Nhấp "Start", nói chuyện, rồi nhấp "Stop"
5. Kết quả sẽ hiển thị ngay

## 📊 Lựa Chọn Model Whisper

| Model | Tốc độ | Độ chính xác | RAM | Thích hợp cho |
|-------|---------|------------|-----|---------------|
| tiny | ⚡⚡⚡ | ⭐⭐ | 1GB | Demo, test |
| base | ⚡⚡ | ⭐⭐⭐ | 1GB | Laptop yếu |
| small | ⚡ | ⭐⭐⭐⭐ | 2GB | **Khuyến nghị** |
| medium | 🐢 | ⭐⭐⭐⭐ | 5GB | Server tốt |
| large-v3 | 🐢🐢 | ⭐⭐⭐⭐⭐ | 10GB | GPU workstation |

**Lưu ý:** Lần chạy đầu tiên sẽ tải model (có thể mất 5-15 phút).

## 🐳 Docker Compose

```bash
docker-compose up -d
```

Truy cập:
- Frontend: `http://localhost:5173`
- Backend: `http://localhost:18300/api/health`

## 📡 API Endpoints

### Health Check
- `GET /api/health` - Kiểm tra trạng thái server

### Transcription
- `POST /api/transcribe-file` - Tải lên và chuyển đổi tệp âm thanh
- `WS /ws/transcribe` - WebSocket streaming transcription

### History
- `GET /api/history` - Lấy danh sách tất cả transcripts
- `GET /api/history/{id}` - Lấy chi tiết transcript
- `GET /api/history/{id}/download.txt` - Tải transcript (TXT)
- `GET /api/history/{id}/download.json` - Tải transcript (JSON)

## 🔍 Troubleshooting

### ❌ Vấn đề: Micrô không hoạt động
**Giải pháp:**
```bash
# Kiểm tra thiết bị âm thanh
arecord -l
# Cho phép quyền trong browser
# Kiểm tra CORS settings trong .env
```

### ❌ Vấn đề: Model tải chậm
**Giải pháp:**
- Dùng model `small` hoặc `base` thay vì `large-v3`
- Tăng `CPU_THREADS`
- Xem xét dùng GPU nếu có NVIDIA

### ❌ Vấn đề: Lỗi bộ nhớ
**Giải pháp:**
```bash
# Kiểm tra RAM
free -h
# Giảm BEAM_SIZE từ 5 xuống 1
# Sử dụng int8 compute type
```

### ❌ Vấn đề: Translation không hoạt động
**Giải pháp:**
- Kiểm tra API key (Google Translate)
- Kiểm tra URL Ollama nếu dùng Ollama
- Set `TRANSLATION_PROVIDER=none` để disable

## 📦 Cấu Trúc Dự Án

```
speech-translator-local/
├── backend/                    # FastAPI server
│   ├── app/
│   │   ├── api/               # API routes
│   │   ├── services/          # Business logic (ASR, Translation, etc.)
│   │   ├── db/                # Database models & operations
│   │   ├── schemas/           # Pydantic models
│   │   ├── core/              # Configuration, logging, errors
│   │   └── utils/             # Helper functions
│   ├── storage/               # Audio & transcript storage
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/                   # React TypeScript
│   ├── src/
│   │   ├── components/        # React components
│   │   ├── hooks/             # Custom React hooks
│   │   ├── api/               # HTTP & WebSocket clients
│   │   ├── types/             # TypeScript types
│   │   └── styles/            # Tailwind CSS
│   ├── package.json
│   └── vite.config.ts
├── scripts/                    # Setup & run scripts
├── docker-compose.yml
└── README.md
```

## 🚀 Deployment

### Sản Xuất (Production)

```bash
# Build Docker image
docker build -t speech-translator:latest ./backend

# Chạy với Docker Compose
docker-compose -f docker-compose.yml up -d
```

### Environment Production

```env
APP_ENV=production
WHISPER_DEVICE=cuda  # Nếu có GPU
WHISPER_COMPUTE_TYPE=float32
TRANSLATION_PROVIDER=google
```

## 📝 Ghi Chú

- **Mô hình Whisper**: Tải từ Hugging Face lần đầu, sau đó lưu cache
- **Database**: SQLite lưu trữ locally, không cần external DB
- **Privacy**: Tất cả xử lý cục bộ, không có dữ liệu gửi đi
- **Performance**: Tối ưu cho CPU, không yêu cầu GPU

## 📄 Liên Kết Thêm

- [Faster-Whisper Documentation](https://github.com/SYSTRAN/faster-whisper)
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [React Documentation](https://react.dev/)
- [Docker Documentation](https://docs.docker.com/)

---

**Phiên bản:** 1.0.0  
**Cập nhật lần cuối:** June 2026

- `DummyTranslator`: default, returns `[translation disabled] ...`.
- `ArgosTranslator`: optional, used when `TRANSLATION_PROVIDER=argos` and Argos Translate is installed.
- `OptionalExternalTranslator`: placeholder for external APIs loaded from `.env`.

No API key is hard-coded.

## Troubleshooting

- Missing ffmpeg: `sudo apt update && sudo apt install -y ffmpeg`
- Microphone permission: check browser site permissions and system input device.
- CORS error: ensure `FRONTEND_ORIGIN=http://localhost:5173` in `backend/.env`.
- Model download is slow: first run downloads from Hugging Face cache.
- Not enough RAM: switch `WHISPER_MODEL=base`.
- CPU is slow: keep `BEAM_SIZE=1`, `WHISPER_COMPUTE_TYPE=int8`, and try shorter files.

## Future Optimizations

- Real streaming inference with PCM chunks and incremental VAD.
- Argos model installation UI.
- SRT/VTT download route.
- Background job queue for long uploads.
- Speaker diarization.
# speech-translator-local
