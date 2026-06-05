# Frontend - Speech Translator Local

React + Vite + TypeScript + Tailwind CSS UI cho ứng dụng dịch thuật âm thanh cục bộ.

## 🚀 Cài Đặt Nhanh

```bash
npm install
npm run dev
```

Mở trình duyệt: `http://localhost:5173`

## 📦 Dependencies

**Main Dependencies:**
- **React** 18+ - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **Axios** - HTTP client

**Dev Dependencies:**
- **Vite plugins** - React, TypeScript
- **PostCSS** - CSS processing
- **Tailwind CSS** - Utility CSS framework

## ⚙️ Cấu Hình

### Environment Variables

```env
VITE_API_BASE=http://127.0.0.1:18300      # Backend API URL
VITE_WS_BASE=ws://127.0.0.1:18300         # WebSocket URL
```

Tạo file `.env` ở root:

```bash
cp .env.example .env
```

## 🏗️ Cấu Trúc Dự Án

```
frontend/
├── src/
│   ├── main.tsx                # Entry point
│   ├── App.tsx                 # Root component
│   ├── vite-env.d.ts           # Vite types
│   ├── api/
│   │   ├── httpClient.ts       # Axios HTTP client
│   │   └── websocketClient.ts  # WebSocket handler
│   ├── components/
│   │   ├── AudioWaveform.tsx   # Waveform visualization
│   │   ├── RecorderPanel.tsx   # Recording UI
│   │   ├── UploadPanel.tsx     # File upload UI
│   │   ├── TranscriptViewer.tsx # Transcript display
│   │   ├── SegmentTimeline.tsx # Timeline visualization
│   │   ├── LanguageSelector.tsx # Language picker
│   │   └── StatusBadge.tsx     # Status indicator
│   ├── hooks/
│   │   ├── useRecorder.ts      # Recording hook
│   │   └── useTranscriptionSocket.ts # WebSocket hook
│   ├── types/
│   │   └── transcript.ts       # TypeScript interfaces
│   └── styles/
│       └── index.css           # Global styles
├── index.html
├── package.json
├── tsconfig.json
├── tailwind.config.js
├── postcss.config.js
├── vite.config.ts
└── README.md
```

## 🧩 Component Architecture

### App Component
- Root component
- Manages main layout
- Routes management

### RecorderPanel
Props:
```typescript
interface RecorderPanelProps {
  isRecording: boolean;
  onStart: () => void;
  onStop: () => void;
  isProcessing: boolean;
}
```

Chức năng:
- Bắt đầu/dừng ghi âm
- Hiển thị trạng thái
- Xử lý lỗi micrô

### UploadPanel
Props:
```typescript
interface UploadPanelProps {
  onUpload: (file: File) => void;
  isUploading: boolean;
}
```

Chức năng:
- Chọn tệp âm thanh
- Drag-and-drop support
- File validation

### TranscriptViewer
Props:
```typescript
interface TranscriptViewerProps {
  transcript: string;
  translated?: string;
  sourceLanguage: string;
  targetLanguage?: string;
  confidence?: number;
}
```

Chức năng:
- Hiển thị transcript
- Hiển thị bản dịch
- Confidence score
- Copy to clipboard

### AudioWaveform
Props:
```typescript
interface AudioWaveformProps {
  audioBuffer?: AudioBuffer;
  isRecording: boolean;
  isPlaying?: boolean;
}
```

Chức năng:
- Visualize audio data
- Real-time waveform
- Play indicator

### LanguageSelector
Props:
```typescript
interface LanguageSelectorProps {
  sourceLanguage: string;
  targetLanguage: string;
  onSourceChange: (lang: string) => void;
  onTargetChange: (lang: string) => void;
}
```

Chức năng:
- Select source language
- Select target language
- Language validation

### StatusBadge
Props:
```typescript
interface StatusBadgeProps {
  status: 'idle' | 'recording' | 'processing' | 'done' | 'error';
  message?: string;
}
```

Chức năng:
- Show status indicator
- Display message
- Color coding

### SegmentTimeline
Props:
```typescript
interface SegmentTimelineProps {
  segments: Segment[];
  currentTime: number;
  onSeek: (time: number) => void;
}
```

Chức năng:
- Display timeline
- Show segments
- Seek to position

## 🪝 Custom Hooks

### useRecorder Hook

```typescript
const { 
  isRecording,
  audioBuffer,
  error,
  startRecording,
  stopRecording,
  clearRecording
} = useRecorder();
```

Chức năng:
- Capture microphone audio
- WebM format recording
- WebRTC audio processing
- Error handling

### useTranscriptionSocket Hook

```typescript
const {
  transcript,
  partialTranscript,
  isConnected,
  isProcessing,
  error,
  connect,
  disconnect,
  sendAudio
} = useTranscriptionSocket({
  wsUrl: 'ws://...',
  sourceLanguage: 'vi',
  targetLanguage: 'en'
});
```

Chức năng:
- WebSocket connection
- Stream audio chunks
- Handle real-time updates
- Error recovery

## 🎨 Styling

### Tailwind CSS Configuration

```javascript
// tailwind.config.js
module.exports = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#3b82f6',
        success: '#10b981',
        error: '#ef4444',
      }
    }
  }
}
```

### CSS Variables

```css
/* index.css */
:root {
  --primary-color: #3b82f6;
  --secondary-color: #6b7280;
  --success-color: #10b981;
  --error-color: #ef4444;
}
```

## 🌍 TypeScript Types

```typescript
// src/types/transcript.ts

interface Segment {
  id: number;
  start: number;
  end: number;
  text: string;
  translated?: string;
}

interface Transcript {
  id: string;
  filename: string;
  transcript: string;
  translated?: string;
  sourceLanguage: string;
  targetLanguage?: string;
  duration: number;
  confidence: number;
  createdAt: string;
  segments: Segment[];
}

interface HistoryItem {
  id: string;
  filename: string;
  transcript: string;
  translated?: string;
  sourceLanguage: string;
  targetLanguage?: string;
  duration: number;
  createdAt: string;
}
```

## 📡 API Integration

### HTTP Client (httpClient.ts)

```typescript
import axios from 'axios';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE,
  timeout: 60000,
});

// Endpoints:
// - GET /api/health
// - POST /api/transcribe-file
// - GET /api/history
// - GET /api/history/{id}
```

### WebSocket Client (websocketClient.ts)

```typescript
class TranscriptionWebSocket {
  constructor(url: string, options?: WebSocketOptions);
  connect(): Promise<void>;
  sendAudio(chunk: Blob): void;
  onMessage(callback: (data: MessageData) => void): void;
  disconnect(): void;
}
```

## 🚀 Build & Deploy

### Development Server

```bash
npm run dev
```

Chạy với reload tự động, source maps, dev tools.

### Production Build

```bash
npm run build
```

Output: `dist/` folder

Tối ưu hóa:
- Code splitting
- Minification
- Tree shaking
- Asset optimization

### Preview Build

```bash
npm run preview
```

Xem bản build trước khi deploy.

## 🧪 Testing

### Unit Tests (Optional)

```bash
npm run test
```

(Thêm Vitest hoặc Jest)

### E2E Tests (Optional)

```bash
npm run test:e2e
```

(Thêm Playwright hoặc Cypress)

## 🔄 Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

**Yêu cầu:**
- WebRTC support (Microphone)
- WebSocket support
- AudioContext API
- File API

## 🐛 Troubleshooting

### ❌ Micrô không hoạt động
```bash
# Kiểm tra browser console cho errors
# Cho phép quyền truy cập micrô
# Kiểm tra CORS settings
```

### ❌ WebSocket connection failed
```bash
# Kiểm tra backend URL trong .env
# Kiểm tra CORS headers
# Kiểm tra WebSocket proxy
```

### ❌ Build errors
```bash
# Clear node_modules & reinstall
rm -rf node_modules pnpm-lock.yaml
npm install

# Clear Vite cache
rm -rf .vite
npm run build
```

## 🔍 Development Tips

### 1. Hot Module Replacement (HMR)
Tự động reload khi thay đổi code

### 2. React DevTools
```bash
# Cài extension trong browser
# Mở DevTools: F12 -> React
```

### 3. Network Inspection
```bash
# DevTools -> Network tab
# Xem HTTP requests & WebSocket messages
```

### 4. Performance Profiling
```bash
# DevTools -> Performance tab
# Record & analyze rendering
```

### 5. TypeScript Checking
```bash
# Check types mà không build
npx tsc --noEmit
```

## 📚 Resources

- [React Documentation](https://react.dev/)
- [Vite Documentation](https://vitejs.dev/)
- [TypeScript Documentation](https://www.typescriptlang.org/)
- [Tailwind CSS Documentation](https://tailwindcss.com/)
- [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)
- [WebSocket API](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket)

## 🚀 Performance Optimization

### Code Splitting
```typescript
// Lazy load components
const TranscriptViewer = lazy(() => 
  import('./components/TranscriptViewer')
);
```

### Image Optimization
```bash
# Use optimized formats
# Consider WebP with fallbacks
```

### Bundle Analysis
```bash
npm install --save-dev rollup-plugin-visualizer
```

### Caching Strategy
- Static assets: 1 year cache
- HTML: no cache
- API responses: 5 minute cache

## 📝 Code Style

### ESLint (Optional)
```bash
npm install --save-dev eslint
```

### Prettier (Optional)
```bash
npm install --save-dev prettier
```

### Naming Conventions
- Components: PascalCase (`MyComponent.tsx`)
- Hooks: camelCase with `use` prefix (`useRecorder.ts`)
- Utilities: camelCase (`fileUtils.ts`)
- Types: PascalCase (`Transcript.ts`)
- Constants: UPPER_SNAKE_CASE (`API_BASE_URL`)

---

**Phiên bản:** 1.0.0  
**Cập nhật lần cuối:** June 2026
