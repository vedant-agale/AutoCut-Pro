# AutoCut Pro: AI-Powered Automated Video Editor & Subtitle Generator

AutoCut Pro is an intelligent, full-stack video processing application designed to streamline the video editing workflow. Leveraging Machine Learning (Whisper AI) and programmatic video manipulation (MoviePy), the application automates time-consuming tasks like silent-interval cutting and highly precise bilingual subtitle generation.

---

## Key Features

- **Dynamic File Validation:** Restricts uploads strictly to `.mp4` and `.mov` formats with a secure 50MB demo size guard on the frontend to prevent server crashes.
- **AI-Powered Voice Activity Detection:** Uses OpenAI's Whisper model with custom anti-hallucination thresholds (`no_speech_threshold=0.65`) to filter ambient noise and avoid text repetition loops.
- **Bilingual Transcription/Subtitles:** Transcribes mixed Hindi/English (Hinglish) audio accurately into clean Devanagari script (`language="hi"`), eliminating arbitrary script translation glitches.
- **High-Speed Turbo Rendering:** Employs multi-threaded CPU video composition via MoviePy using `preset="ultrafast"` and explicit frame-rate locking to reduce rendering times by up to 10x.
- **Direct Streaming Downloads:** Delivers fully processed video clips and synchronized `.srt` subtitle files directly to the client's browser using memory-efficient file resource mapping in Spring Boot.

---

##  Architecture & Data Flow

The system is built on a decoupled, three-tier asynchronous architecture designed to handle heavy multi-media payloads seamlessly.

[React Frontend] (Port 5173)
│
│  1. Multipart FormData (Video + Config Flags)
▼
[Spring Boot Enterprise Backend] (Port 8080)
│
│  2. Local Disk Storage / Disk I/O Write
│  3. HTTP POST RestTemplate JSON Trigger
▼
[Python FastAPI AI Engine] (Port 8000) ──► Runs Whisper AI & MoviePy Render
│
│  4. Returns JSON Processed File Paths
▼
[Spring Boot Enterprise Backend]
│
│  5. Maps Binary Blobs to Controller Streams
▼
[React Frontend] ──► Triggers Browser Native Downloads


---

## Tech Stack

- **Frontend:** React.js, Tailwind CSS, Native JavaScript File Web APIs
- **Backend Routing:** Java Spring Boot, Spring Web (RESTful Controllers), Hibernate ORM, MySQL
- **AI & Processing Engine:** Python 3.12, FastAPI, OpenAI Whisper (Base ML Model), MoviePy (FFmpeg wrapper)

---

##  Getting Started (Startup Sequence)

To spin up the ecosystem locally, follow this exact sequence across your terminals:

### 1. Database & Enterprise Core (Spring Boot)
Ensure your **XAMPP / MySQL Service** is running on port `3306`, and a target schema matching your `application.properties` configuration exists.
```bash
cd backend-server
./mvnw clean spring-boot:run

2. AI Compute Node (Python Engine)
Initialize your isolated virtual environment containing the pre-loaded machine learning models and dependencies:

Bash
cd ai-engine
.\venv\Scripts\activate
uvicorn main:app --reload



3. User Interface Client (React)
Deploy the visual client environment:

Bash
cd frontend-ui
npm run dev



Key Technical Optimizations Added
Anti-Hallucination VAD Settings
Python
result = model.transcribe(
    audio_path, 
    task="transcribe",
    language="hi",
    condition_on_previous_text=False,
    no_speech_threshold=0.65,
    logprob_threshold=-1.0
)
Prevents Whisper from generating loops during ambient silent periods or dead video air.



Turbo Render Compiling
Python
final_video.write_videofile(
    output_video_path, 
    codec="libx264", 
    audio_codec="aac", 
    preset="ultrafast", 
    threads=4,
    fps=video.fps
)
Forces multi-threaded video encoding pipeline allocation to mitigate resource bottlenecks during serialization.





