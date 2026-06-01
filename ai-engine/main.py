import os
import whisper
from fastapi import FastAPI
from pydantic import BaseModel
from moviepy.editor import VideoFileClip, concatenate_videoclips

app = FastAPI()

class VideoRequest(BaseModel):
    file_path: str
    cut_silences: bool
    generate_subtitles: bool
    extract_highlights: bool

print("Loading Whisper AI Model (Base)...")
model = whisper.load_model("base")
print("✅ Whisper Model Loaded Successfully! 🚀")

def format_timestamp(seconds: float):
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    millis = int((seconds - int(seconds)) * 1000)
    return f"{hours:02}:{minutes:02}:{secs:02},{millis:03}"

@app.get("/")
def read_root():
    return {"message": "AI Engine is active and ready to cut videos!"}

@app.post("/process-video")
def process_video(request: VideoRequest):
    print("\n🔥 AI Engine triggered! 🔥")
    
    try:
        print("🎬 Step 1: Loading Video & Extracting Audio...")
        video = VideoFileClip(request.file_path)
        audio_path = "temp_audio.wav"
        video.audio.write_audiofile(audio_path, logger=None)
        
        print("🧠 Step 2: AI is analyzing audio (Applying Language Filters)...")
        # 🚀 FIX 1: AI ko Urdu/Alien language likhne se rokna
        result = model.transcribe(
            audio_path, 
            task="transcribe",      # Translate nahi karega, original bhasha sunega
            language="hi",          # 'hi' (Hindi) set karne se Urdu/Arabic script aana band ho jayega
            fp16=False,             
            condition_on_previous_text=False,
            no_speech_threshold=0.65,
            logprob_threshold=-1.0
        )
        segments = result["segments"]
        
        output_video_path = request.file_path
        output_srt_path = None

        if request.generate_subtitles:
            print("📝 Step 3: Generating Professional .srt Subtitles...")
            srt_path = request.file_path.replace(".mp4", ".srt")
            
            with open(srt_path, "w", encoding="utf-8") as srt_file:
                for i, segment in enumerate(segments):
                    start_time = format_timestamp(segment["start"])
                    end_time = format_timestamp(segment["end"])
                    text = segment["text"].strip()
                    
                    if text:
                        srt_file.write(f"{i + 1}\n")
                        srt_file.write(f"{start_time} --> {end_time}\n")
                        srt_file.write(f"{text}\n\n")
            
            output_srt_path = srt_path
            print(f"✅ Subtitles perfectly synced and saved at: {srt_path}")

        if request.cut_silences:
            print("✂️ Step 4: Auto-Cutting Silences (Applying Razor Tool)...")
            clips_to_keep = []
            
            for segment in segments:
                start_time = segment["start"]
                end_time = min(segment["end"], video.duration)
                
                if start_time < end_time:
                    clips_to_keep.append(video.subclip(start_time, end_time))
            
            if clips_to_keep:
                print("🎞️ Step 5: Rendering final edited video (🔥 TURBO MODE ON 🔥)...")
                final_video = concatenate_videoclips(clips_to_keep)
                output_video_path = request.file_path.replace(".mp4", "_AutoCut.mp4")
                
                # 🚀 FIX 2: Kachhua speed khatam, ultrafast render + Video corruption fix
                final_video.write_videofile(
                    output_video_path, 
                    codec="libx264", 
                    audio_codec="aac", 
                    preset="ultrafast", 
                    threads=4,
                    fps=video.fps # Video ko play hone layaak banayega
                )
                print(f"✅ Final Auto-Cut Video saved at: {output_video_path}")
                final_video.close()
            else:
                print("⚠️ Koi aawaz nahi mili, video cut nahi hui.")
        
        # 🚀 FIX 3: Highlight Reel abhi main process ko corrupt nahi karega
        if request.extract_highlights:
            print("🌟 Step 6: Highlight Reel Requested (Safe-Skipping to prevent video corruption)")
            
        video.close()
        
        # Kachra saaf karna
        if os.path.exists(audio_path):
            os.remove(audio_path)
            
        return {
            "status": "SUCCESS",
            "message": "AI successfully processed the video!",
            "output_video": output_video_path,
            "output_subtitles": output_srt_path
        }

    except Exception as e:
        print(f"❌ Error: {str(e)}")
        return {"status": "ERROR", "message": str(e)}