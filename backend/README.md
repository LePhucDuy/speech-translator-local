# Backend - Speech Translator Local

FastAPI service cho xử lý giọng nói thành văn bản cục bộ, dịch thuật, lịch sử SQLite, tải lên tệp, và streaming WebSocket.

## 🚀 Cài Đặt Nhanh

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env  # Chỉnh sửa theo cần thiết
python -m uvicorn app.main:app --host 127.0.0.1 --port 18300 --reload
```

## 📋 Dependencies

Xem [requirements.txt](requirements.txt) để danh sách đầy đủ:

- **FastAPI** 0.115.6 - Web framework
- **Uvicorn** 0.34.0 - ASGI server
- **Faster-Whisper** 1.1.0 - Speech-to-text
- **SQLAlchemy** 2.0.36 - ORM database
- **Pydantic** 2.10.4 - Data validation
- **WebRTC VAD** 2.0.10 - Voice activity detection
- **deep-translator** 1.11.4 - Translation
- **requests** 2.32.3 - HTTP client

## ⚙️ Cấu Hình Biến Môi Trường

### ASR (Automatic Speech Recognition)

```env
ASR_ENGINE=faster-whisper

# Model Configuration
WHISPER_MODEL=small              # tiny, base, small, medium, large-v3, large-v3-turbo
WHISPER_DEVICE=cpu               # cpu, cuda, cuda:0, mps
WHISPER_COMPUTE_TYPE=int8        # int8, int16, float16, float32

# Performance Tuning
BEAM_SIZE=1                       # 1-10: Lớn hơn = chính xác hơn nhưng chậm hơn
CPU_THREADS=8                     # Số luồng CPU để sử dụng
BATCH_SIZE=1                      # Số file/chunk xử lý song song

# Initial Prompt (Gợi ý cho mô hình)
WHISPER_INITIAL_PROMPT=Đây là âm thanh tiếng Việt. Hãy chép lại chính xác tiếng Việt có dấu...
```

### Voice Activity Detection (VAD)

```env
VAD_ENABLED=true                 # Bật/tắt VAD
VAD_AGGRESSIVENESS=1             # 0-3: thấp hơn = ít bỏ sót giọng nói xa
VAD_MIN_SPEECH_MS=250            # Thời gian tối thiểu để phát hiện giọng nói (ms)
VAD_MIN_SILENCE_MS=1000          # Giữ segment lâu hơn trong hội trường nhiều vang

# Audio Processing
SAMPLE_RATE=16000                # Tần số mẫu (Hz)
AUDIO_CHANNELS=1                 # Mono=1, Stereo=2
AUDIO_FILTER_ENABLED=true        # Bật lọc tối ưu giọng nói hội trường
AUDIO_GAIN_DB=9                  # Tăng âm trước ASR
AUDIO_HIGHPASS_HZ=80             # Cắt ù nền thấp
AUDIO_LOWPASS_HZ=7600            # Cắt nhiễu cao ngoài vùng giọng nói
AUDIO_DENOISE_ENABLED=true       # Giảm nhiễu phổ bằng ffmpeg afftdn
AUDIO_DENOISE_LEVEL=18           # 8-30: lớn hơn = giảm nhiễu mạnh hơn
AUDIO_GATE_ENABLED=true          # Hạ tiếng nền dưới ngưỡng
AUDIO_GATE_THRESHOLD_DB=-42      # Gần 0 hơn = gate mạnh hơn
AUDIO_SPEECH_NORM_ENABLED=true   # Nâng giọng nói nhỏ/xa
AUDIO_COMPRESSOR_ENABLED=true    # Nén dynamic range, hạn chế vỡ tiếng
AUDIO_LOUDNORM_ENABLED=true      # Chuẩn hóa loudness cho nguồn âm xa
MAX_AUDIO_UPLOAD_MB=200          # Kích thước tệp tối đa
REALTIME_PARTIAL_CHUNKS=4        # Số chunk để gửi kết quả riêng phần
```

### Translation Services

```env
# Provider: none, google, ollama, argos
TRANSLATION_PROVIDER=google

# Google Translate
TRANSLATION_API_KEY=             # API key cho Google (nếu cần)

# Ollama Configuration
OLLAMA_URL=https://api.example/ollama
OLLAMA_MODEL=qwen2.5:14b         # Local model để dùng
OLLAMA_API_KEY=your-key
OLLAMA_AUTH_HEADER=apikey        # Header auth type
```

### Database & Storage

```env
DATABASE_URL=sqlite:///./storage/transcripts.db
STORAGE_DIR=storage              # Thư mục lưu audio và transcript

APP_NAME=Speech Translator Local
APP_ENV=development              # development, production
BACKEND_HOST=127.0.0.1
BACKEND_PORT=18300
FRONTEND_ORIGIN=http://localhost:5173
```

## 📡 API Endpoints

### Health Check

```http
GET /api/health
```

**Response (200 OK):**
```json
{
  "status": "ok",
  "app": "Speech Translator Local",
  "timestamp": "2026-06-05T10:30:00"
}
```

### File Upload & Transcription

```http
POST /api/transcribe-file
Content-Type: multipart/form-data

file: <binary audio file>
source_language: vi               # Language code
target_language: en               # Target language for translation
translate: true                   # Whether to translate
```

**Query Parameters:**
- `source_language` (string): Mã ngôn ngữ (vi, en, zh, etc.)
- `target_language` (string, optional): Ngôn ngữ dịch đích
- `translate` (boolean): Có dịch hay không (default: false)

**Response (200 OK):**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "filename": "audio.wav",
  "duration": 45.5,
  "transcript": "Xin chào, đây là bản transcript",
  "translated": "Hello, this is a transcript",
  "source_language": "vi",
  "target_language": "en",
  "created_at": "2026-06-05T10:30:00",
  "confidence": 0.92
}
```

### WebSocket Streaming Transcription

```http
WS /ws/transcribe

Query Parameters:
- source_language: vi
- target_language: en (optional)
- translate: true/false
```

**Gửi dữ liệu (binary WebM chunks):**
```
<binary audio chunks>
<binary audio chunks>
...
```

**Nhận dữ liệu (JSON):**
```json
{
  "type": "partial",
  "text": "Xin chào..."
}
```

```json
{
  "type": "final",
  "text": "Xin chào, đây là bản transcript",
  "translated": "Hello, this is a transcript",
  "confidence": 0.95
}
```

### History - Danh Sách Transcripts

```http
GET /api/history

Query Parameters:
- skip: 0          # Pagination skip
- limit: 50        # Pagination limit
- search: string   # Search text
```

**Response (200 OK):**
```json
{
  "items": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "filename": "audio_2026-06-05.wav",
      "transcript": "Xin chào",
      "translated": "Hello",
      "created_at": "2026-06-05T10:30:00",
      "duration": 45.5,
      "source_language": "vi",
      "target_language": "en"
    }
  ],
  "total": 1,
  "skip": 0,
  "limit": 50
}
```

### History - Chi Tiết

```http
GET /api/history/{id}
```

**Response (200 OK):**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "filename": "audio.wav",
  "transcript": "Xin chào, đây là bản transcript",
  "translated": "Hello, this is a transcript",
  "source_language": "vi",
  "target_language": "en",
  "duration": 45.5,
  "created_at": "2026-06-05T10:30:00",
  "file_path": "storage/audio/...",
  "segments": [
    {
      "id": 0,
      "start": 0.0,
      "end": 5.0,
      "text": "Xin chào"
    }
  ]
}
```

### Download Transcript (TXT)

```http
GET /api/history/{id}/download.txt
```

**Response:** Plain text file

### Download Transcript (JSON)

```http
GET /api/history/{id}/download.json
```

**Response:** JSON file với chi tiết đầy đủ

## 🏗️ Kiến Trúc

### Thư Mục Chính

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py                 # FastAPI app setup
│   ├── api/
│   │   ├── routes_health.py   # Health check endpoint
│   │   ├── routes_transcribe.py # File upload endpoint
│   │   ├── routes_history.py   # History endpoints
│   │   └── websocket_transcribe.py # WebSocket endpoint
│   ├── services/
│   │   ├── asr_service.py     # Faster-Whisper ASR
│   │   ├── audio_service.py   # Audio processing
│   │   ├── translation_service.py # Translation logic
│   │   ├── storage_service.py # File storage
│   │   ├── transcript_service.py # Transcript DB ops
│   │   └── vad_service.py     # Voice activity detection
│   ├── db/
│   │   ├── database.py        # DB connection & init
│   │   └── models.py          # SQLAlchemy models
│   ├── schemas/
│   │   ├── common.py          # Common schemas
│   │   └── transcript.py      # Transcript schemas
│   ├── core/
│   │   ├── config.py          # Settings & env vars
│   │   ├── errors.py          # Error definitions
│   │   └── logging.py         # Logging setup
│   └── utils/
│       ├── file_utils.py      # File operations
│       └── time_utils.py      # Time utilities
├── storage/                    # Data storage
│   ├── audio/                 # Audio files
│   ├── temp/                  # Temporary files
│   ├── transcripts/           # JSON transcripts
│   └── transcripts.db         # SQLite database
├── requirements.txt
├── Dockerfile
└── README.md
```

### Services Layer

#### ASR Service (asr_service.py)
- Khởi tạo Faster-Whisper model
- Xử lý transcription từ file
- Cache model cho performance

#### Audio Service (audio_service.py)
- Chuyển đổi định dạng âm thanh
- Lấy sample rate & duration
- Xử lý WebM → WAV

#### Translation Service (translation_service.py)
- Support nhiều provider (Google, Ollama, Argos)
- Caching kết quả dịch
- Fallback logic

#### Storage Service (storage_service.py)
- Lưu audio files
- Lưu JSON transcripts
- Cleanup cũ files

#### Transcript Service (transcript_service.py)
- CRUD operations cho database
- Search & filtering
- Export formats

#### VAD Service (vad_service.py)
- Phát hiện giọng nói
- Cắt ngắn silence
- Detect end-of-speech

## 🗄️ Database Schema

### Transcript Model

```python
class Transcript(Base):
    id: UUID = Column(UUID(as_uuid=True), primary_key=True)
    filename: str                 # Original filename
    source_language: str          # Language code (vi, en, etc.)
    target_language: Optional[str] # Translation target
    transcript: str               # Raw transcription
    translated: Optional[str]     # Translated text
    duration: float               # Audio duration in seconds
    confidence: float             # Confidence score (0-1)
    file_path: str               # Path to audio file
    created_at: datetime         # Creation timestamp
    updated_at: datetime         # Last update
    segments: JSON               # Detailed segments with timestamps
```

## 🔍 Logging

Logs lưu trữ trong: `storage/logs/app.log`

Levels:
- `DEBUG`: Chi tiết
- `INFO`: Thông tin chung
- `WARNING`: Cảnh báo
- `ERROR`: Lỗi
- `CRITICAL`: Critical issues

```bash
# Xem logs
tail -f storage/logs/app.log

# Filter by level
grep "ERROR" storage/logs/app.log
```

## 🧪 Testing

```bash
# Test health check
curl -X GET http://127.0.0.1:18300/api/health

# Test file transcription
curl -X POST http://127.0.0.1:18300/api/transcribe-file \
  -F "file=@sample.wav" \
  -F "source_language=vi" \
  -F "translate=true" \
  -F "target_language=en"

# Test history
curl http://127.0.0.1:18300/api/history
```

## 🐳 Docker

```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY app/ .
CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "18300"]
```

**Build & Run:**
```bash
docker build -t speech-translator-backend .
docker run -p 18300:18300 speech-translator-backend
```

## 🚀 Performance Tips

1. **Model Caching**: Model tự động cache, lần đầu chậm nhất
2. **Batch Processing**: Xử lý nhiều file song song
3. **VAD**: Tắt VAD nếu không cần (tiết kiệm CPU)
4. **Compute Type**: int8 nhanh hơn float32 nhưng ít chính xác
5. **Beam Size**: Giảm từ 5 xuống 1 để tăng tốc độ

## 🐛 Troubleshooting

### OutOfMemoryError
- Giảm `BEAM_SIZE`
- Sử dụng `WHISPER_COMPUTE_TYPE=int8`
- Tắt VAD nếu không cần

### Model Slow
- Dùng model nhỏ hơn (base thay small)
- Tăng `CPU_THREADS`
- Dùng GPU nếu có NVIDIA

### WebSocket Timeout
- Kiểm tra CORS settings
- Tăng WebSocket timeout trong config
- Kiểm tra browser console

## 📚 Tài Liệu Thêm

- [Faster-Whisper](https://github.com/SYSTRAN/faster-whisper)
- [FastAPI](https://fastapi.tiangolo.com/)
- [SQLAlchemy](https://docs.sqlalchemy.org/)
- [Pydantic](https://docs.pydantic.dev/)

---

**Phiên bản:** 1.0.0
