import React from 'react';
import { useSettings } from '../SettingsContext';
import { Save, CheckCircle, Smartphone, WifiOff, Settings2 } from 'lucide-react';
import { motion } from 'framer-motion';

export function SettingsPane() {
  const { settings, updateSettings } = useSettings();
  const [saved, setSaved] = React.useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 pb-20">
      <div className="space-y-2">
        <h2 className="text-3xl font-medium tracking-tight text-white flex items-center gap-2">
          <Settings2 className="w-8 h-8" />
          Settings Config
        </h2>
        <p className="text-gray-400">Manage API keys and adjust processing logic.</p>
      </div>

      <div className="bg-[#1C1C1E] border border-gray-800 rounded-2xl overflow-hidden p-6 space-y-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-800 pb-6">
          <div className="space-y-1">
            <h3 className="font-medium text-white flex items-center gap-2">
              <WifiOff className="w-4 h-4 text-emerald-500" />
              Offline Mode
            </h3>
            <p className="text-sm text-gray-500">Run completely local without triggering external premium API limits.</p>
          </div>
          <button
            onClick={() => updateSettings({ offlineMode: !settings.offlineMode })}
            className={`w-12 h-6 rounded-full transition-colors relative ${settings.offlineMode ? 'bg-emerald-500' : 'bg-gray-700'}`}
          >
            <motion.div
              layout
              className="w-4 h-4 rounded-full bg-white absolute top-1"
              initial={false}
              animate={{ left: settings.offlineMode ? '26px' : '4px' }}
            />
          </button>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">Pexels API Key</label>
            <input
              type="password"
              value={settings.pexelsApiKey}
              onChange={(e) => updateSettings({ pexelsApiKey: e.target.value })}
              className="w-full bg-[#2C2C2E] border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all font-mono"
              placeholder="563492ad6f91700001000001..."
              disabled={settings.offlineMode}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">Unsplash API Key</label>
            <input
              type="password"
              value={settings.unsplashApiKey}
              onChange={(e) => updateSettings({ unsplashApiKey: e.target.value })}
              className="w-full bg-[#2C2C2E] border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all font-mono"
              placeholder="Your Unsplash Access Key"
              disabled={settings.offlineMode}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">HuggingFace API Key</label>
            <input
              type="password"
              value={settings.huggingFaceKey}
              onChange={(e) => updateSettings({ huggingFaceKey: e.target.value })}
              className="w-full bg-[#2C2C2E] border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all font-mono"
              placeholder="hf_..."
              disabled={settings.offlineMode}
            />
            <p className="text-xs text-gray-500 mt-1">For AI image generation & enhancement.</p>
          </div>
        </div>

        <div className="pt-4 flex items-center gap-4 border-t border-gray-800">
          <button
            onClick={handleSave}
            className="flex items-center justify-center gap-2 bg-white text-black px-6 py-2.5 rounded-lg font-medium hover:bg-gray-100 transition-colors"
          >
            {saved ? <CheckCircle className="w-5 h-5 text-emerald-500" /> : <Save className="w-5 h-5" />}
            Save Configurations
          </button>
          {settings.offlineMode && (
             <p className="text-xs text-emerald-500 font-medium flex items-center gap-1">
               <Smartphone className="w-4 h-4"/> 100% Offline Active
             </p>
          )}
        </div>
      </div>
    </div>
  );
}
