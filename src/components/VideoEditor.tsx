import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Loader2, Download, Video, CheckCircle2, Music, Clapperboard, MonitorPlay } from 'lucide-react';
import { useSettings } from '../SettingsContext';
import { fetchSurahs, fetchSurahDetails, formatSurahNumber, PRESET_BACKGROUNDS, PRESET_RECITERS, fetchPexelsBackgrounds } from '../api';
import { Surah, LocalAsset } from '../types';
import axios from 'axios';

export function VideoEditor() {
  const { settings } = useSettings();
  
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [backgrounds, setBackgrounds] = useState<any[]>(PRESET_BACKGROUNDS);
  const [selectedSurah, setSelectedSurah] = useState<Surah | null>(null);
  
  const [fromAyah, setFromAyah] = useState<number>(1);
  const [toAyah, setToAyah] = useState<number>(1);
  
  const [selectedReciter, setSelectedReciter] = useState(PRESET_RECITERS[0]);
  const [selectedBg, setSelectedBg] = useState(PRESET_BACKGROUNDS[0]);
  
  const [generating, setGenerating] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  
  const [currentPreviewAyahText, setCurrentPreviewAyahText] = useState("");
  const [currentPreviewAyahEnglish, setCurrentPreviewAyahEnglish] = useState("");

  const audioRef = useRef<HTMLAudioElement>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);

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

  const handleSelectSurah = (surah: Surah) => {
    setSelectedSurah(surah);
    setFromAyah(1);
    setToAyah(Math.min(5, surah.numberOfAyahs)); // Default 5 ayahs max to prevent long renders initially
    setCurrentPreviewAyahText(surah.name);
    setCurrentPreviewAyahEnglish(surah.englishName);
  };

  const handleGenerate = async () => {
    if (!selectedSurah || fromAyah > toAyah) return;
    setGenerating(true);
    setVideoUrl(null);
    setProgress(0);

    try {
      // 1. Fetch exact ayahs
      const ayahDetails = await fetchSurahDetails(selectedSurah.number, selectedReciter);
      const selectedAyahs = ayahDetails.filter((a: any) => a.number >= fromAyah && a.number <= toAyah);
      if (selectedAyahs.length === 0) throw new Error("No ayahs found in this range");
      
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
        bgImg.onerror = () => {
          console.warn("Falling back to default background due to CORS");
          bgImg.src = 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&q=80&w=10&h=10';
          setTimeout(resolve, 500); // Wait for fallback
        };
      });

      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioContext();

      // 2. Pre-fetch and decode all audio buffers
      const audioBuffers: AudioBuffer[] = [];
      const ayahTimings: { ayah: any, startTime: number, duration: number }[] = [];
      let currentTimeOffset = 0;

      for (let i = 0; i < selectedAyahs.length; i++) {
        const ayah = selectedAyahs[i];
        setProgress(5 + Math.floor((i / selectedAyahs.length) * 20));
        try {
          const response = await fetch(ayah.audio);
          const arrayBuffer = await response.arrayBuffer();
          const buffer = await audioCtx.decodeAudioData(arrayBuffer);
          audioBuffers.push(buffer);
          ayahTimings.push({ ayah, startTime: currentTimeOffset, duration: buffer.duration });
          currentTimeOffset += buffer.duration;
        } catch (err) {
          console.warn(`Failed to fetch/decode audio for ayah ${ayah.number}, using fallback silence`, err);
          const silentBuffer = audioCtx.createBuffer(2, audioCtx.sampleRate * 3, audioCtx.sampleRate);
          audioBuffers.push(silentBuffer);
          ayahTimings.push({ ayah, startTime: currentTimeOffset, duration: 3 });
          currentTimeOffset += 3;
        }
      }

      setProgress(30);

      // 3. Concatenate all audio buffers into one continuous buffer
      const mergedBuffer = audioCtx.createBuffer(
        2, 
        Math.max(1, Math.floor(audioCtx.sampleRate * currentTimeOffset)), 
        audioCtx.sampleRate
      );

      let offset = 0;
      for (const buffer of audioBuffers) {
        for (let channel = 0; channel < 2; channel++) {
          const channelData = mergedBuffer.getChannelData(channel);
          if (channel < buffer.numberOfChannels) {
            channelData.set(buffer.getChannelData(channel), offset);
          } else {
            channelData.set(buffer.getChannelData(0), offset);
          }
        }
        offset += buffer.length;
      }

      setProgress(40);

      const dest = audioCtx.createMediaStreamDestination();
      const source = audioCtx.createBufferSource();
      source.buffer = mergedBuffer;
      source.connect(dest);
      source.connect(audioCtx.destination); // For preview

      const canvasStream = canvas.captureStream(30);
      const combinedStream = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...dest.stream.getAudioTracks()
      ]);

      const mimeType = MediaRecorder.isTypeSupported('video/mp4') ? 'video/mp4' : 'video/webm';
      const mediaRecorder = new MediaRecorder(combinedStream, { mimeType, videoBitsPerSecond: 8000000 });
      const chunks: Blob[] = [];
      mediaRecorder.ondataavailable = (e) => chunks.push(e.data);

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType });
        const url = URL.createObjectURL(blob);
        setVideoUrl(url);
        setGenerating(false);
        setProgress(100);
      };

      let isRecording = true;
      mediaRecorder.start();
      const startTime = audioCtx.currentTime;
      source.start();

      source.onended = () => {
        if (!isRecording) return;
        isRecording = false;
        mediaRecorder.stop();
        source.disconnect();
      };

      const drawFrame = () => {
        if (!isRecording) return;
        const currentPlaybackTime = audioCtx.currentTime - startTime;
        
        const currentAyahTiming = ayahTimings.find(t => 
           currentPlaybackTime >= t.startTime && currentPlaybackTime < (t.startTime + t.duration)
        ) || ayahTimings[ayahTimings.length - 1];

        if (currentAyahTiming) {
          setCurrentPreviewAyahText(currentAyahTiming.ayah.text);
          setCurrentPreviewAyahEnglish(currentAyahTiming.ayah.english);
        }

        // Draw background
        const scale = Math.max(canvas.width / bgImg.width, canvas.height / bgImg.height);
        const x = (canvas.width / 2) - (bgImg.width / 2) * scale;
        const y = (canvas.height / 2) - (bgImg.height / 2) * scale;
        ctx.drawImage(bgImg, x, y, bgImg.width * scale, bgImg.height * scale);

        // Overlay dim
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = 'white';
        ctx.textAlign = 'center';
        
        // Wrap arabic text loosely
        ctx.font = 'bold 80px "Amiri", serif';
        const ayahText = currentAyahTiming ? currentAyahTiming.ayah.text : selectedSurah.name;
        wrapText(ctx, ayahText, canvas.width / 2, canvas.height / 2 - 100, canvas.width - 200, 120);
        
        ctx.font = 'bold 40px sans-serif';
        const ayahEnglish = currentAyahTiming ? currentAyahTiming.ayah.english : selectedSurah.englishName;
        wrapText(ctx, ayahEnglish, canvas.width / 2, canvas.height / 2 + 200, canvas.width - 200, 60);

        // Progress update
        const globalProgress = Math.min(1, currentPlaybackTime / Math.max(1, currentTimeOffset));
        setProgress(40 + Math.floor(globalProgress * 60));
        
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        ctx.fillRect(100, canvas.height - 150, canvas.width - 200, 10);
        ctx.fillStyle = '#10b981';
        ctx.fillRect(100, canvas.height - 150, (canvas.width - 200) * globalProgress, 10);

        requestAnimationFrame(drawFrame);
      };

      drawFrame();
      
    } catch (err) {
      console.error("Generation error:", err);
      // Fallback
      alert('Generation failed cleanly safely. Please check console if needed. Falling back.');
      setGenerating(false);
    }
  };

  // Utility to handle text wrapping on canvas
  const wrapText = (context: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) => {
    const words = text.split(' ');
    let line = '';
    let currentY = y;

    for(let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      const metrics = context.measureText(testLine);
      const testWidth = metrics.width;
      if (testWidth > maxWidth && n > 0) {
        context.fillText(line, x, currentY);
        line = words[n] + ' ';
        currentY += lineHeight;
      }
      else {
        line = testLine;
      }
    }
    context.fillText(line, x, currentY);
  }

  return (
    <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 pb-20">
      
      {/* Editor Controls */}
      <div className="lg:col-span-7 space-y-8">
        
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <Clapperboard className="w-5 h-5 text-purple-500" />
            1. Select Surah & Range
          </h2>
          <div className="h-64 overflow-y-auto pr-2 custom-scrollbar space-y-2">
            {surahs.map((surah) => (
              <button
                key={surah.number}
                onClick={() => handleSelectSurah(surah)}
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
          
          <AnimatePresence>
            {selectedSurah && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }} 
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="flex gap-4 pt-2 overflow-hidden"
              >
                <div className="flex-1 space-y-2">
                  <label className="text-xs text-gray-400 font-medium">From Ayah</label>
                  <input 
                    type="number" 
                    min={1} 
                    max={selectedSurah.numberOfAyahs} 
                    value={fromAyah} 
                    onChange={(e) => setFromAyah(Math.max(1, Math.min(Number(e.target.value), selectedSurah.numberOfAyahs)))}
                    className="w-full bg-[#1C1C1E] border border-gray-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div className="flex-1 space-y-2">
                  <label className="text-xs text-gray-400 font-medium">To Ayah</label>
                  <input 
                    type="number" 
                    min={fromAyah} 
                    max={selectedSurah.numberOfAyahs} 
                    value={toAyah} 
                    onChange={(e) => setToAyah(Math.max(fromAyah, Math.min(Number(e.target.value), selectedSurah.numberOfAyahs)))}
                    className="w-full bg-[#1C1C1E] border border-gray-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <Music className="w-5 h-5 text-emerald-500" />
            2. Select Reciter
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 max-h-48 overflow-y-auto custom-scrollbar pr-2">
            {PRESET_RECITERS.map((reciter) => (
              <button
                key={reciter.id}
                onClick={() => setSelectedReciter(reciter)}
                className={`p-3 rounded-xl border text-left transition-all ${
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
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-white flex items-center gap-2">
              <MonitorPlay className="w-5 h-5 text-blue-500" />
              3. Visual Background
            </h2>
            <span className="text-xs font-mono px-2 py-1 bg-gray-800 rounded text-gray-400">
              {settings.offlineMode ? '50 CINEMATIC ASSETS' : 'API ENHANCED'}
            </span>
          </div>
          
          <div className="grid grid-cols-4 md:grid-cols-6 gap-3 max-h-64 overflow-y-auto custom-scrollbar pr-2">
            <div className="relative aspect-[9/16] rounded-lg overflow-hidden border-2 border-dashed border-gray-700 hover:border-gray-500 transition-colors bg-[#1C1C1E] flex flex-col items-center justify-center cursor-pointer">
              <input 
                type="file" 
                accept="image/*"
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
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
                <p className="text-xs text-gray-400 font-medium">Upload</p>
                <p className="text-[9px] text-gray-500">Image</p>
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
                <img src={bg.url} alt={bg.label} className="w-full h-full object-cover" loading="lazy" />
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
        <div className="sticky top-8 bg-[#1C1C1E] border border-gray-800 rounded-3xl overflow-hidden p-6 shadow-2xl flex flex-col h-[750px]">
          
          <div className="flex-1 rounded-2xl overflow-hidden bg-black relative flex items-center justify-center isolate">
            <img 
              src={selectedBg.url} 
              alt="Preview Background" 
              className="absolute inset-0 w-full h-full object-cover opacity-60 pointer-events-none" 
            />
            
            <div className="z-10 text-center space-y-4 p-8 w-full max-w-[90%] backdrop-blur-md bg-black/40 rounded-3xl border border-white/10 flex flex-col items-center justify-center min-h-[250px]">
              {selectedSurah ? (
                <>
                  <h3 className="font-arabic text-3xl md:text-5xl text-white drop-shadow-lg leading-tight w-full break-words break-all text-center">
                    {currentPreviewAyahText || selectedSurah.name}
                  </h3>
                  <p className="text-gray-300 text-sm md:text-base font-medium tracking-wide uppercase mt-4 w-full break-words text-center">
                    {currentPreviewAyahEnglish || selectedSurah.englishName}
                  </p>
                </>
              ) : (
                <p className="text-gray-500">Select a Surah to preview</p>
              )}
            </div>

            <audio ref={audioRef} crossOrigin="anonymous" controls className="absolute bottom-4 left-4 right-4 w-[calc(100%-2rem)] z-20 h-10 shadow-lg rounded-full opacity-80 hover:opacity-100 transition-opacity" />
          </div>

          <div className="mt-6 space-y-4">
            {generating ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm text-gray-400 font-mono">
                  <span>Rendering Pipeline (Client)</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-2 w-full bg-gray-900 rounded-full overflow-hidden">
                  <motion.div 
                    className="h-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.8)]"
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ ease: "linear" }}
                  />
                </div>
                <p className="text-xs text-emerald-400 font-medium text-center flex items-center justify-center gap-2">
                  <Loader2 className="w-3 h-3 animate-spin"/> Exporting Ayahs [{fromAyah}-{toAyah}]...
                </p>
              </div>
            ) : videoUrl ? (
               <a 
                 href={videoUrl} 
                 download={`Quran_Video_${selectedSurah?.englishName}_Ayahs_${fromAyah}-${toAyah}.mp4`}
                 className="w-full flex items-center justify-center gap-2 bg-emerald-500 text-black py-4 rounded-xl font-bold hover:bg-emerald-400 transition-colors shadow-[0_0_30px_rgba(16,185,129,0.2)]"
               >
                 <Download className="w-5 h-5"/> Download Exported Video
               </a>
            ) : (
              <button
                onClick={handleGenerate}
                disabled={!selectedSurah || fromAyah > toAyah || generating}
                className="w-full flex items-center justify-center gap-2 bg-white text-black disabled:bg-gray-800 disabled:text-gray-600 py-4 rounded-xl font-bold hover:bg-gray-200 transition-colors"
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
