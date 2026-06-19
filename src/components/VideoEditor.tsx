import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Loader2, Download, Video, CheckCircle2, Music, Clapperboard, MonitorPlay } from 'lucide-react';
import { useSettings } from '../SettingsContext';
import { fetchSurahs, formatSurahNumber, PRESET_BACKGROUNDS, PRESET_RECITERS, fetchPexelsBackgrounds } from '../api';
import { Surah, LocalAsset } from '../types';
import axios from 'axios';

export function VideoEditor() {
  const { settings } = useSettings();
  
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [backgrounds, setBackgrounds] = useState<any[]>(PRESET_BACKGROUNDS);
  const [selectedSurah, setSelectedSurah] = useState<Surah | null>(null);
  const [selectedReciter, setSelectedReciter] = useState(PRESET_RECITERS[0]);
  const [selectedBg, setSelectedBg] = useState(PRESET_BACKGROUNDS[0]);
  
  const [generating, setGenerating] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    fetchSurahs().then(setSurahs).catch(console.error);
  }, []);

  useEffect(() => {
    if (!settings.offlineMode && settings.pexelsApiKey) {
      fetchPexelsBackgrounds(settings.pexelsApiKey).then((apiBgs) => {
        if (apiBgs.length > 0) {
          setBackgrounds(apiBgs);
          setSelectedBg(apiBgs[0]);
        }
      });
    } else {
      setBackgrounds(PRESET_BACKGROUNDS);
      setSelectedBg(PRESET_BACKGROUNDS[0]);
    }
  }, [settings.offlineMode, settings.pexelsApiKey]);

  const getAudioUrl = (surahNumber: number) => {
    return `${selectedReciter.serverUrl}/${formatSurahNumber(surahNumber)}.mp3`;
  };

  const handlePreviewAudio = (surah: Surah) => {
    setSelectedSurah(surah);
    if (audioRef.current) {
      audioRef.current.src = getAudioUrl(surah.number);
      audioRef.current.play();
    }
  };

  const handleGenerate = async () => {
    if (!selectedSurah || !audioRef.current) return;
    setGenerating(true);
    setVideoUrl(null);
    setProgress(0);

    try {
      const audio = audioRef.current;
      audio.crossOrigin = "anonymous";
      audio.src = getAudioUrl(selectedSurah.number);
      await new Promise((resolve, reject) => {
        audio.oncanplaythrough = resolve;
        audio.onerror = () => reject(new Error("Audio load failed - possible CORS block"));
        audio.load();
      });

      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1920;
      const ctx = canvas.getContext('2d')!;

      // Load background image
      const bgImg = new Image();
      bgImg.crossOrigin = "anonymous";
      bgImg.src = selectedBg.url;
      await new Promise((resolve, reject) => {
        bgImg.onload = resolve;
        bgImg.onerror = reject;
      });

      // Audio setup for capture
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioContext();
      const dest = audioCtx.createMediaStreamDestination();
      const source = audioCtx.createMediaElementSource(audio);
      source.connect(dest);
      source.connect(audioCtx.destination); // to hear while recording

      const canvasStream = canvas.captureStream(30);
      const combinedStream = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...dest.stream.getAudioTracks()
      ]);

      const mediaRecorder = new MediaRecorder(combinedStream, { mimeType: 'video/webm' });
      const chunks: Blob[] = [];
      mediaRecorder.ondataavailable = (e) => chunks.push(e.data);

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        setVideoUrl(url);
        setGenerating(false);
        setProgress(100);
      };

      mediaRecorder.start();
      audio.play();

      const drawFrame = () => {
        if (mediaRecorder.state !== 'recording') return;

        // Draw background
        const scale = Math.max(canvas.width / bgImg.width, canvas.height / bgImg.height);
        const x = (canvas.width / 2) - (bgImg.width / 2) * scale;
        const y = (canvas.height / 2) - (bgImg.height / 2) * scale;
        ctx.drawImage(bgImg, x, y, bgImg.width * scale, bgImg.height * scale);

        // Overlay text
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = 'white';
        ctx.textAlign = 'center';
        
        ctx.font = 'bold 120px "Amiri", serif';
        ctx.fillText(selectedSurah.name, canvas.width / 2, canvas.height / 2 - 50);
        
        ctx.font = 'bold 50px sans-serif';
        ctx.fillText(selectedSurah.englishName.toUpperCase(), canvas.width / 2, canvas.height / 2 + 80);

        // Progress bar simulation
        if (audio.duration) {
          const currentProgress = (audio.currentTime / audio.duration);
          setProgress(Math.floor(currentProgress * 100));
          
          ctx.fillStyle = 'rgba(255,255,255,0.2)';
          ctx.fillRect(100, canvas.height - 150, canvas.width - 200, 10);
          ctx.fillStyle = 'white';
          ctx.fillRect(100, canvas.height - 150, (canvas.width - 200) * currentProgress, 10);
        }

        requestAnimationFrame(drawFrame);
      };

      drawFrame();

      audio.onended = () => {
        mediaRecorder.stop();
        source.disconnect();
      };
      
    } catch (err) {
      console.error(err);
      alert('Generation failed or CORS blocked media. Check console.');
      setGenerating(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 pb-20">
      
      {/* Editor Controls */}
      <div className="lg:col-span-7 space-y-8">
        
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <Music className="w-5 h-5 text-emerald-500" />
            1. Select Reciter
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {PRESET_RECITERS.map((reciter) => (
              <button
                key={reciter.id}
                onClick={() => setSelectedReciter(reciter)}
                className={`p-4 rounded-xl border text-left transition-all ${
                  selectedReciter.id === reciter.id 
                    ? 'bg-emerald-500/10 border-emerald-500/50' 
                    : 'bg-[#1C1C1E] border-gray-800 hover:border-gray-700'
                }`}
              >
                <div className="font-medium text-white text-sm">{reciter.name}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <Clapperboard className="w-5 h-5 text-purple-500" />
            2. Select Surah
          </h2>
          <div className="h-64 overflow-y-auto pr-2 custom-scrollbar space-y-2">
            {surahs.map((surah) => (
              <button
                key={surah.number}
                onClick={() => handlePreviewAudio(surah)}
                className={`w-full p-4 rounded-xl border flex items-center justify-between transition-all ${
                  selectedSurah?.number === surah.number
                    ? 'bg-purple-500/10 border-purple-500/50'
                    : 'bg-[#1C1C1E] border-gray-800 hover:border-gray-700'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className="w-8 h-8 rounded-full bg-black/40 flex items-center justify-center text-xs font-mono text-gray-400">
                    {surah.number}
                  </div>
                  <div className="text-left">
                    <div className="font-medium text-white">{surah.englishName}</div>
                    <div className="text-xs text-gray-500">{surah.revelationType} • {surah.numberOfAyahs} ayahs</div>
                  </div>
                </div>
                <div className="font-arabic text-xl text-white">{surah.name}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-white flex items-center gap-2">
              <MonitorPlay className="w-5 h-5 text-blue-500" />
              3. Visual Background
            </h2>
            <span className="text-xs font-mono px-2 py-1 bg-gray-800 rounded text-gray-400">
              {settings.offlineMode ? 'LOCAL ASSETS' : 'API ENHANCED (PEXELS)'}
            </span>
          </div>
          
          <div className="grid grid-cols-5 gap-3">
            <div className="relative aspect-[9/16] rounded-lg overflow-hidden border-2 border-dashed border-gray-700 hover:border-gray-500 transition-colors bg-[#1C1C1E] flex flex-col items-center justify-center cursor-pointer">
              <input 
                type="file" 
                accept="image/*"
                className="absolute inset-0 opacity-0 cursor-pointer"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const localUrl = URL.createObjectURL(file);
                    const newBg: LocalAsset = {
                      id: `upload-${Date.now()}`,
                      url: localUrl,
                      previewUrl: localUrl,
                      source: 'local',
                      label: 'Custom Upload'
                    };
                    setBackgrounds(prev => [newBg, ...prev]);
                    setSelectedBg(newBg);
                  }
                }}
              />
              <div className="text-center p-2">
                <p className="text-xs text-gray-400 font-medium">Drag & Drop</p>
                <p className="text-[10px] text-gray-500">Custom Image</p>
              </div>
            </div>
            {backgrounds.map((bg) => (
              <button
                key={bg.id}
                onClick={() => setSelectedBg(bg)}
                className={`relative aspect-[9/16] rounded-lg overflow-hidden border-2 transition-all ${
                  selectedBg.id === bg.id ? 'border-blue-500' : 'border-transparent hover:border-gray-600'
                }`}
              >
                <img src={bg.url} alt={bg.label} className="w-full h-full object-cover" />
                {selectedBg.id === bg.id && (
                  <div className="absolute inset-0 bg-blue-500/20 flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6 text-white drop-shadow-md" />
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* Preview & Render Pipeline */}
      <div className="lg:col-span-5 relative">
        <div className="sticky top-8 bg-[#1C1C1E] border border-gray-800 rounded-3xl overflow-hidden p-6 shadow-2xl flex flex-col h-[700px]">
          
          <div className="flex-1 rounded-2xl overflow-hidden bg-black relative flex items-center justify-center isolate">
            <img 
              src={selectedBg.url} 
              alt="Preview Background" 
              className="absolute inset-0 w-full h-full object-cover opacity-60 pointer-events-none" 
            />
            
            <div className="z-10 text-center space-y-4 p-8 w-full max-w-[80%] backdrop-blur-md bg-black/40 rounded-3xl border border-white/10">
              {selectedSurah ? (
                <>
                  <h3 className="font-arabic text-4xl text-white drop-shadow-lg leading-tight">{selectedSurah.name}</h3>
                  <p className="text-gray-300 text-sm font-medium tracking-wide uppercase">{selectedSurah.englishName}</p>
                </>
              ) : (
                <p className="text-gray-500">Select a Surah to preview</p>
              )}
            </div>

            <audio ref={audioRef} crossOrigin="anonymous" controls className="absolute bottom-4 left-4 right-4 w-[calc(100%-2rem)] z-20 h-10 shadow-lg rounded-full" />
          </div>

          <div className="mt-6 space-y-4">
            {generating ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm text-gray-400 font-mono">
                  <span>Rendering Engine (Native)</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-2 w-full bg-gray-900 rounded-full overflow-hidden">
                  <motion.div 
                    className="h-full bg-white"
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
                <p className="text-xs text-gray-500 text-center flex items-center justify-center gap-2">
                  <Loader2 className="w-3 h-3 animate-spin"/> Processing Video... (Might take up to 60s)
                </p>
              </div>
            ) : videoUrl ? (
               <a 
                 href={videoUrl} 
                 download 
                 className="w-full flex items-center justify-center gap-2 bg-emerald-500 text-black py-4 rounded-xl font-semibold hover:bg-emerald-400 transition-colors shadow-[0_0_20px_rgba(16,185,129,0.3)]"
               >
                 <Download className="w-5 h-5"/> Download Exported MP4
               </a>
            ) : (
              <button
                onClick={handleGenerate}
                disabled={!selectedSurah}
                className="w-full flex items-center justify-center gap-2 bg-white text-black disabled:bg-gray-800 disabled:text-gray-600 py-4 rounded-xl font-semibold hover:bg-gray-200 transition-colors"
              >
                <Video className="w-5 h-5"/> Generate Final Video
              </button>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
