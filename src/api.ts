import { Reciter, Surah } from './types';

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

const cinematicIds = [
  "1462331940025-496dfbfc7564", "1542401886-65d6c61db217", "1464822759023-fed622ff2c3b",
  "1505118380757-91f5f5632de0", "1480796927426-f609979314bd", "1478760329108-5c3ed9d495a0",
  "1444080748398-69ce542b8e3a", "1501862700950-18382cd41497", "1472214103451-9374bd1c798e",
  "1490730141103-6cac27aaab94", "1532767153582-b1a0e8d4700e", "1519681395726-259fcb0606f6",
  "1534062330058-29a39dbde7f6", "1503177119275-0aa32b3a9368", "1504198453309-9b9356163351",
  "1532156689626-d667dcbfbd71", "1470071131384-001b85755b36", "1447752809965-01f2f841b9c9",
  "1419242902214-272bda639ba4", "1433086966358-54859d0ed716", "1418065460487-3e4210fd6f47",
  "1475070929565-c98f84adf54c", "1431440898524-7388147d3454", "1492305175278-3b3af1401311",
  "1426604908151-24866f5c88c7", "1504186524103-91c6e12e3e55", "1510405230983-34e85aaeb583",
  "1470245037108-a925f6e80b4f", "1477587780070-5bfa8294dc15", "1502484433062-8eeb29505e6e"
];

export const PRESET_BACKGROUNDS = Array.from({ length: 50 }).map((_, i) => ({
  id: `preset-bg-${i}`,
  label: `Cinematic Visual ${i + 1}`,
  url: `https://images.unsplash.com/photo-${cinematicIds[i % cinematicIds.length]}?auto=format&fit=crop&q=80&w=1080&h=1920`,
  source: 'local' as const
}));

export const fetchSurahs = async () => {
  const res = await fetch('https://api.alquran.cloud/v1/surah');
  const data = await res.json();
  return data.data;
};

export const fetchSurahDetails = async (surahNumber: number, reciter: Reciter) => {
  try {
    const res = await fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/editions/quran-uthmani,en.asad,${reciter.id}`);
    if (!res.ok) throw new Error("Failed to fetch surah details");
    const data = await res.json();
    const [arabic, english, audio] = data.data;
    
    return arabic.ayahs.map((ayah: any, index: number) => {
      let audioUrl = audio?.ayahs?.[index]?.audio;
      if (!audioUrl) {
         const s = surahNumber.toString().padStart(3, '0');
         const a = ayah.numberInSurah.toString().padStart(3, '0');
         audioUrl = `${reciter.serverUrl}${s}${a}.mp3`;
      }
      return {
        number: ayah.numberInSurah,
        text: ayah.text,
        english: english?.ayahs?.[index]?.text || "No translation available.",
        audio: audioUrl
      };
    });
  } catch (err) {
    console.error(err);
    return [];
  }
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

export const formatSurahNumber = (num: number) => {
  return num.toString().padStart(3, '0');
};

