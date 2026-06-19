import { Reciter } from './types';

export const PRESET_RECITERS: Reciter[] = [
  { id: 'mishary', name: 'Mishary Rashid Alafasy', serverUrl: 'https://server8.mp3quran.net/afs' },
  { id: 'abdulbasit', name: 'Abdul Basit (Murattal)', serverUrl: 'https://server7.mp3quran.net/basit' },
  { id: 'shuraim', name: 'Saud Al-Shuraim', serverUrl: 'https://server7.mp3quran.net/shur' },
  { id: 'sudais', name: 'Abdulrahman Al-Sudais', serverUrl: 'https://server11.mp3quran.net/sds' },
  { id: 'maher', name: 'Maher Al Muaiqly', serverUrl: 'https://server12.mp3quran.net/maher' },
  { id: 'husary', name: 'Mahmoud Khalil Al-Husary', serverUrl: 'https://server13.mp3quran.net/husr' },
  { id: 'qatami', name: 'Nasser Al-Qatami', serverUrl: 'https://server6.mp3quran.net/qtm' },
  { id: 'ajamy', name: 'Ahmed Al-Ajmy', serverUrl: 'https://server10.mp3quran.net/ajm' },
];

export const PRESET_BACKGROUNDS = [
  { id: 'bg1', label: 'Cosmic Nebula', url: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&q=80&w=1080&h=1920' },
  { id: 'bg2', label: 'Desert Dunes', url: 'https://images.unsplash.com/photo-1542401886-65d6c61db217?auto=format&fit=crop&q=80&w=1080&h=1920' },
  { id: 'bg3', label: 'Mountain Peaks', url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=1080&h=1920' },
  { id: 'bg4', label: 'Serene Ocean', url: 'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&q=80&w=1080&h=1920' },
  { id: 'bg5', label: 'Dark Minimalist', url: 'https://images.unsplash.com/photo-1480796927426-f609979314bd?auto=format&fit=crop&q=80&w=1080&h=1920' },
];

export const fetchSurahs = async () => {
  // Free API, no key required
  const res = await fetch('https://api.alquran.cloud/v1/surah');
  const data = await res.json();
  return data.data;
};

export const fetchPexelsBackgrounds = async (apiKey: string, query: string = 'nature night') => {
  try {
    const res = await fetch(`https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&orientation=portrait&size=large&per_page=10`, {
      headers: {
        Authorization: apiKey
      }
    });
    if (!res.ok) throw new Error('Failed to fetch from pexels');
    const data = await res.json();
    return data.photos.map((photo: any) => ({
      id: photo.id.toString(),
      label: `Pexels ${photo.photographer}`,
      url: photo.src.large2x || photo.src.large,
      source: 'pexels' as const
    }));
  } catch (err) {
    console.error(err);
    return [];
  }
};

// Helper: 1 -> "001"
export const formatSurahNumber = (num: number) => {
  return num.toString().padStart(3, '0');
};

