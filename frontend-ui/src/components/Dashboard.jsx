import React, { useState } from 'react';

const Dashboard = () => {
  // --- States ---
  const [selectedFile, setSelectedFile] = useState(null);
  
  // Checkbox States
  const [cutSilences, setCutSilences] = useState(true);
  const [generateSubtitles, setGenerateSubtitles] = useState(true);
  const [extractHighlights, setExtractHighlights] = useState(false);
  
  // AI Processing States
  const [isProcessing, setIsProcessing] = useState(false);
  const [aiResult, setAiResult] = useState(null);

  // --- Handlers ---
  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      
      // 🚀 EDGE CASE 1: File Type Validation (.mp4 aur .mov strictly allowed)
      const allowedExtensions = ['mp4', 'mov'];
      const fileExtension = file.name.split('.').pop().toLowerCase();
      
      if (!allowedExtensions.includes(fileExtension)) {
        alert("Bhai, sirf MP4 aur MOV video files hi allowed hain! Kuch aur mat upload kar.");
        e.target.value = ""; // File Input to clear karne ke liye
        return;
      }
      
      // 🚀 EDGE CASE 2: File Size Validation (Max 50MB for Demo)
      const MAX_SIZE_MB = 50;
      const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;
      
      if (file.size > MAX_SIZE_BYTES) {
        alert(`Bhai, video bohot badi hai! Demo ke liye max ${MAX_SIZE_MB}MB ki file hi allow hai. Tera file size: ${(file.size / (1024 * 1024)).toFixed(2)} MB`);
        e.target.value = ""; // File Input clear karne ke liye
        return;
      }

      // Agar dono checks pass ho gaye, tabhi state update karo
      setSelectedFile(file);
      setAiResult(null); // Nayi file aane par purana result hata do
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    setAiResult(null);
  };

  // File download karne ka custom handler
  const handleDownload = async (filePath) => {
    try {
      const downloadUrl = `http://localhost:8080/api/videos/download?filePath=${encodeURIComponent(filePath)}`;
      
      const response = await fetch(downloadUrl);
      if (!response.ok) throw new Error("Download failed");

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      const fileName = filePath.split('\\').pop().split('/').pop();
      link.setAttribute('download', fileName);
      
      document.body.appendChild(link);
      link.click();
      
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Download Error:", error);
      alert("Bhai, file download karne mein kuch gadbad ho gayi!");
    }
  };

  const handleStartProcessing = async () => {
    if (!selectedFile) {
      alert("Bhai, pehle ek video file toh select kar le!");
      return;
    }

    setIsProcessing(true);
    setAiResult(null);

    try {
      // 1. Data Prepare karna Java Backend (Spring Boot) ke liye
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("cutSilences", cutSilences);
      formData.append("subtitles", generateSubtitles);
      formData.append("highlights", extractHighlights);

      // 2. Spring Boot server par request bhejna
      const response = await fetch("http://localhost:8080/api/videos/upload", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      // 3. Agar backend se SUCCESS aaya, toh UI update karo
      if (response.ok && data.ai_status && data.ai_status.status === "SUCCESS") {
        setAiResult({
          video: data.ai_status.output_video,
          srt: data.ai_status.output_subtitles,
        });
      } else {
        alert("Oops! Server par kuch gadbad ho gayi.");
        console.error("Server Error:", data);
      }
    } catch (error) {
      console.error("Connection Error:", error);
      alert("Server se connect nahi ho pa raha. Kya Spring Boot chalu hai?");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 p-8 font-sans">
      <div className="max-w-3xl mx-auto space-y-8">
        
        {/* HEADER */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">
            AutoCut Pro
          </h1>
          <p className="text-gray-400 text-lg">AI-Powered Video Editor</p>
        </div>

        <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 shadow-2xl">
          
          {/* FILE UPLOAD SECTION */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4 text-gray-200 border-b border-gray-700 pb-2">1. Upload Video</h2>
            
            {!selectedFile ? (
              <div className="border-2 border-dashed border-gray-600 rounded-lg p-10 flex flex-col items-center justify-center bg-gray-900 hover:border-blue-500 transition-colors cursor-pointer">
                <input 
                  type="file" 
                  accept="video/mp4, video/quicktime" 
                  className="hidden" 
                  id="video-upload" 
                  onChange={handleFileChange}
                />
                <label htmlFor="video-upload" className="cursor-pointer text-center">
                  <div className="text-4xl mb-3">📁</div>
                  <p className="text-gray-300 font-medium">Click to browse or drag & drop</p>
                  <p className="text-gray-500 text-sm mt-1">MP4 or MOV strictly (Max 50MB)</p>
                </label>
              </div>
            ) : (
              <div className="border border-green-500/50 bg-green-900/10 rounded-lg p-4 flex justify-between items-center">
                <div className="flex items-center space-x-3">
                  <div className="text-2xl">🎬</div>
                  <div>
                    <p className="text-green-400 font-medium truncate max-w-xs">{selectedFile.name}</p>
                    <p className="text-gray-500 text-sm">{(selectedFile.size / (1024 * 1024)).toFixed(2)} MB</p>
                  </div>
                </div>
                <button 
                  onClick={removeFile}
                  disabled={isProcessing}
                  className="text-red-400 hover:text-red-300 text-sm font-semibold underline disabled:opacity-50"
                >
                  Remove & Select Another
                </button>
              </div>
            )}
          </div>

          {/* AI OPERATIONS (CHECKBOXES) */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4 text-gray-200 border-b border-gray-700 pb-2">2. AI Operations</h2>
            <div className="space-y-4">
              
              {/* Checkbox 1 */}
              <label className="flex items-start space-x-3 cursor-pointer group">
                <div className="flex-shrink-0 mt-1">
                  <input 
                    type="checkbox" 
                    checked={cutSilences} 
                    onChange={(e) => setCutSilences(e.target.checked)}
                    disabled={isProcessing}
                    className="w-5 h-5 rounded border-gray-600 bg-gray-700 text-blue-500 focus:ring-blue-500 focus:ring-offset-gray-800"
                  />
                </div>
                <div>
                  <p className="text-gray-200 font-medium group-hover:text-blue-400 transition-colors">Auto-Cut Silences</p>
                  <p className="text-gray-500 text-sm">Removes dead air & pauses automatically</p>
                </div>
              </label>

              {/* Checkbox 2 */}
              <label className="flex items-start space-x-3 cursor-pointer group">
                <div className="flex-shrink-0 mt-1">
                  <input 
                    type="checkbox" 
                    checked={generateSubtitles} 
                    onChange={(e) => setGenerateSubtitles(e.target.checked)}
                    disabled={isProcessing}
                    className="w-5 h-5 rounded border-gray-600 bg-gray-700 text-blue-500 focus:ring-blue-500 focus:ring-offset-gray-800"
                  />
                </div>
                <div>
                  <p className="text-gray-200 font-medium group-hover:text-blue-400 transition-colors">Generate Subtitles</p>
                  <p className="text-gray-500 text-sm">Creates precise .srt file synced with audio</p>
                </div>
              </label>

              {/* Checkbox 3 */}
              <label className="flex items-start space-x-3 cursor-pointer group">
                <div className="flex-shrink-0 mt-1">
                  <input 
                    type="checkbox" 
                    checked={extractHighlights} 
                    onChange={(e) => setExtractHighlights(e.target.checked)}
                    disabled={isProcessing}
                    className="w-5 h-5 rounded border-gray-600 bg-gray-700 text-blue-500 focus:ring-blue-500 focus:ring-offset-gray-800"
                  />
                </div>
                <div>
                  <p className="text-gray-200 font-medium group-hover:text-blue-400 transition-colors">Extract Highlight Reel</p>
                  <p className="text-gray-500 text-sm">Finds best 60s for Shorts/Reels</p>
                </div>
              </label>

            </div>
          </div>

          {/* DYNAMIC ACTION AREA */}
          <div className="mt-8 border-t border-gray-700 pt-6">
            
            {/* STATE 1: Default Button */}
            {!isProcessing && !aiResult && (
              <button 
                onClick={handleStartProcessing}
                disabled={!selectedFile}
                className={`w-full font-bold py-4 px-8 rounded-lg shadow-lg transition-all transform hover:scale-[1.02] ${
                  selectedFile 
                    ? "bg-blue-600 hover:bg-blue-500 text-white" 
                    : "bg-gray-700 text-gray-500 cursor-not-allowed"
                }`}
              >
                Start Processing...
              </button>
            )}

            {/* STATE 2: AI Loading Animation */}
            {isProcessing && (
              <div className="flex flex-col items-center justify-center space-y-4 py-6 bg-gray-900 rounded-lg border border-gray-700">
                <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-blue-400 font-medium animate-pulse">
                  AI is cutting your video & generating subtitles...
                </p>
                <p className="text-gray-500 text-xs text-center px-4">
                  (Grab a coffee, this might take a minute depending on video length)
                </p>
              </div>
            )}

            {/* STATE 3: Success & Download Buttons */}
            {!isProcessing && aiResult && (
              <div className="flex flex-col space-y-4 bg-green-900/20 p-6 rounded-lg border border-green-500/30 text-center">
                <h3 className="text-green-400 font-bold text-xl">✨ AI Magic Complete! ✨</h3>
                
                <div className="flex flex-col sm:flex-row justify-center gap-4 mt-4">
                  {aiResult.video && (
                    <button 
                      onClick={() => handleDownload(aiResult.video)}
                      className="bg-blue-600 hover:bg-blue-500 text-white font-semibold py-3 px-6 rounded-lg shadow-lg transition-all flex items-center justify-center space-x-2"
                    >
                      <span>🎬</span>
                      <span>Download Auto-Cut Video</span>
                    </button>
                  )}
                  
                  {aiResult.srt && (
                    <button 
                      onClick={() => handleDownload(aiResult.srt)}
                      className="bg-purple-600 hover:bg-purple-500 text-white font-semibold py-3 px-6 rounded-lg shadow-lg transition-all flex items-center justify-center space-x-2"
                    >
                      <span>📝</span>
                      <span>Download .srt Subtitles</span>
                    </button>
                  )}
                </div>
                
                <button 
                  onClick={() => setAiResult(null)} 
                  className="mt-6 text-sm text-gray-400 hover:text-white underline"
                >
                  Process another video
                </button>
              </div>
            )}

          </div>

        </div>
      </div>
    </div>
  );
};

export default Dashboard;