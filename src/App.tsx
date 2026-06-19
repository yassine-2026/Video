/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { SettingsPane } from './components/SettingsPane';
import { VideoEditor } from './components/VideoEditor';
import { LayoutDashboard, Settings as SettingsIcon } from 'lucide-react';
import { SettingsProvider } from './SettingsContext';

function MainLayout() {
  const [activeTab, setActiveTab] = useState<'editor' | 'settings'>('editor');

  return (
    <div className="min-h-screen bg-[#0E0E10] text-[#EFEFEF] font-sans selection:bg-emerald-500/30">
      
      {/* Top Header */}
      <header className="sticky top-0 z-50 bg-[#0E0E10]/80 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-400 to-blue-500 flex items-center justify-center shadow-lg">
               <svg className="w-5 h-5 text-white block" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                 <path strokeLinecap="round" strokeLinejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                 <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
               </svg>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white">Quran Video Generator <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-blue-500">Pro</span></h1>
          </div>
          
          <nav className="flex items-center gap-1 bg-[#1C1C1E] p-1 rounded-lg border border-white/5">
            <button
              onClick={() => setActiveTab('editor')}
              className={`flex items-center gap-2 px-4 py-1.5 text-sm font-medium rounded-md transition-all ${
                activeTab === 'editor' ? 'bg-[#2C2C2E] text-white shadow' : 'text-gray-400 hover:text-white'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              Editor
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-2 px-4 py-1.5 text-sm font-medium rounded-md transition-all ${
                activeTab === 'settings' ? 'bg-[#2C2C2E] text-white shadow' : 'text-gray-400 hover:text-white'
              }`}
            >
              <SettingsIcon className="w-4 h-4" />
              Settings
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-6 py-12">
        {activeTab === 'editor' ? <VideoEditor /> : <SettingsPane />}
      </main>
      
    </div>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <MainLayout />
    </SettingsProvider>
  );
}
