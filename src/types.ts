export interface Reciter {
  id: string;
  name: string;
  serverUrl: string; // Base URL where this reciter's audio files reside
}

export interface Surah {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
}

export interface LocalAsset {
  id: string;
  url: string;
  previewUrl: string;
  source: 'local' | 'pexels' | 'unsplash';
  credit?: string;
}

export interface Settings {
  pexelsApiKey: string;
  unsplashApiKey: string;
  huggingFaceKey: string;
  offlineMode: boolean;
}

// Preset Reciters relying on high-availability free Islamic CDNs (no API Keys needed)
export const PRESET_RECITERS: Reciter[] = [
  { id: 'ar.alafasy', name: 'Mishary Rashid Alafasy', serverUrl: 'https://everyayah.com/data/Alafasy_128kbps/' },
  { id: 'ar.abdulbasitmurattal', name: 'Abdul Basit (Murattal)', serverUrl: 'https://everyayah.com/data/Abdul_Basit_Murattal_192kbps/' },
  { id: 'ar.abdullahbasfar', name: 'Abdullah Basfar', serverUrl: 'https://everyayah.com/data/Abdullah_Basfar_192kbps/' },
  { id: 'ar.mahermuaiqly', name: 'Maher Al Muaiqly', serverUrl: 'https://everyayah.com/data/MaherAlMuaiqly128kbps/' },
  { id: 'ar.minshawi', name: 'Mohamed Siddiq Al-Minshawi', serverUrl: 'https://everyayah.com/data/Minshawy_Murattal_128kbps/' },
  { id: 'ar.hudhaify', name: 'Ali Al-Hudhaify', serverUrl: 'https://everyayah.com/data/Hudhaify_128kbps/' },
  { id: 'ar.husary', name: 'Mahmoud Khalil Al-Husary', serverUrl: 'https://everyayah.com/data/Husary_128kbps/' },
  { id: 'ar.saoodshuraym', name: 'Saud Al-Shuraim', serverUrl: 'https://everyayah.com/data/Saood_ash-Shuraym_128kbps/' },
];

export const DEFAULT_SETTINGS: Settings = {
  pexelsApiKey: '',
  unsplashApiKey: '',
  huggingFaceKey: '',
  offlineMode: true, // Default to offline mode
};
