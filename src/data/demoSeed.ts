import {
  AIAccount,
  AIProvider,
  AccountStatus,
  HubDatabase,
  SubscriptionType,
} from '../types/hub';

function hoursFromNow(hours: number): string {
  return new Date(Date.now() + hours * 3600 * 1000).toISOString();
}

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

function buildDemoAccounts(): AIAccount[] {
  const specs: Array<{
    provider: AIProvider;
    count: number;
    tier: SubscriptionType;
    prefix: string;
    domain: string;
  }> = [
    { provider: 'Claude', count: 14, tier: 'Pro', prefix: 'claude.studio', domain: 'creatormail.id' },
    { provider: 'ChatGPT', count: 10, tier: 'Plus', prefix: 'gpt.produksi', domain: 'creatormail.id' },
    { provider: 'Gemini', count: 10, tier: 'Pro', prefix: 'gemini.riset', domain: 'workspace.id' },
    { provider: 'Midjourney', count: 6, tier: 'Pro', prefix: 'mj.visual', domain: 'studioaset.id' },
    { provider: 'Runway', count: 5, tier: 'Pro', prefix: 'runway.gen', domain: 'motionlab.id' },
    { provider: 'ElevenLabs', count: 5, tier: 'Pro', prefix: 'el.narasi', domain: 'audiolab.id' },
    { provider: 'Kling AI', count: 4, tier: 'Pro', prefix: 'kling.klip', domain: 'motionlab.id' },
  ];

  const accounts: AIAccount[] = [];
  let index = 1;

  for (const spec of specs) {
    for (let i = 1; i <= spec.count; i++) {
      let status: AccountStatus = 'ready';
      let limitedAt: string | null = null;
      let estimatedResetAt: string | null = null;

      if (index % 7 === 0) {
        status = 'limited';
        limitedAt = hoursAgo(1.5 + (index % 3) * 0.7);
        estimatedResetAt = hoursFromNow(3.5 - (index % 3) * 0.7);
      } else if (index % 11 === 0) {
        status = 'waiting_reset';
        limitedAt = hoursAgo(5.4);
        estimatedResetAt = hoursAgo(0.4);
      }

      const padded = String(i).padStart(2, '0');
      accounts.push({
        id: `demo-acc-${String(index).padStart(3, '0')}`,
        provider: spec.provider,
        accountLabel: `${spec.provider} Node ${padded}`,
        email: `${spec.prefix}.${padded}@${spec.domain}`,
        subscriptionType: i % 5 === 0 ? 'Free' : spec.tier,
        notes:
          status === 'limited'
            ? 'Terkena batas kuota sesi 5 jam saat batch rendering naskah.'
            : status === 'waiting_reset'
              ? 'Estimasi waktu reset telah lewat, silakan verifikasi manual di aplikasi provider.'
              : `Akun aktif untuk alur kerja ${spec.provider} harian.`,
        status,
        limitedAt,
        estimatedResetAt,
        usageHistory: [
          {
            id: `hist-${index}-1`,
            timestamp: limitedAt ?? hoursAgo(12),
            action: status === 'ready' ? 'created' : 'marked_limited',
            note:
              status === 'ready'
                ? 'Akun ditambahkan ke inventaris demo.'
                : 'Ditandai terkena limit kuota penggunaan.',
          },
        ],
        createdAt: hoursAgo(72 + index),
        updatedAt: hoursAgo(index % 10),
        isDemo: true,
      });
      index += 1;
    }
  }

  return accounts;
}

export function createDemoSeed(): HubDatabase {
  const accounts = buildDemoAccounts();

  return {
    version: 1,
    accounts,
    skills: [
      {
        id: 'demo-skill-01',
        name: 'Arsitek Hook 3 Detik Pertama',
        category: 'Storytelling',
        description:
          'Pola pembukaan naskah video pendek untuk menahan retensi penonton di 3 detik awal menggunakan kontras fakta atau pertanyaan terbuka.',
        source: 'Claude Skill (.md) — Koleksi Internal Studio',
        notes: 'Cocok dipadukan dengan gaya Edukasi dan Dokumenter pendek 60 detik.',
        fileName: 'hook-3-detik.skill.md',
        rawContent:
          '# Arsitek Hook 3 Detik\n\n## Tujuan\nMenyusun 3 variasi pembuka video berdurasi maksimal 12 kata tanpa basa-basi.',
        createdAt: hoursAgo(96),
        updatedAt: hoursAgo(24),
        isDemo: true,
      },
      {
        id: 'demo-skill-02',
        name: 'Struktur Naskah Dokumenter Mikro',
        category: 'Scriptwriting',
        description:
          'Kerangka penulisan naskah 4 babak (Pemantik, Konteks, Titik Balik, Refleksi) untuk video berdurasi 3–8 menit.',
        source: 'Dokumentasi Tim Kreatif',
        notes: 'Gunakan kalimat aktif dan ritme jeda napas tiap 18 kata untuk narasi voiceover.',
        fileName: 'dokumenter-mikro.skill.md',
        createdAt: hoursAgo(80),
        updatedAt: hoursAgo(18),
        isDemo: true,
      },
      {
        id: 'demo-skill-03',
        name: 'Panduan Prompt Shot Sinematik 16:9',
        category: 'Image Generation',
        description:
          'Standarisasi deskripsi pencahayaan, lensa kamera, komposisi, dan palet warna agar aset ilustrasi antar-adegan tetap konsisten.',
        source: 'Referensi Prompt Midjourney & Gemini',
        notes: 'Sertakan selalu rasio aspek dan kata kunci pencahayaan konsisten.',
        createdAt: hoursAgo(70),
        updatedAt: hoursAgo(14),
        isDemo: true,
      },
      {
        id: 'demo-skill-04',
        name: 'Direktif Gerak Kinetic Typography',
        category: 'Motion Graphics',
        description:
          'Aturan tempo kemunculan teks di layar, kurva easing, dan penekanan kata kunci visual tanpa memenuhi bingkai.',
        source: 'Claude Skill (.md) — Motion Spec',
        notes: 'Batas maksimal 6 kata per layar agar mudah terbaca pada rasio 9:16.',
        fileName: 'kinetic-type-spec.skill.md',
        createdAt: hoursAgo(64),
        updatedAt: hoursAgo(10),
        isDemo: true,
      },
      {
        id: 'demo-skill-05',
        name: 'Pemecah Adegan Storyboard Cepat',
        category: 'Storyboarding',
        description:
          'Mengubah paragraf naskah menjadi daftar adegan bernomor lengkap dengan durasi detik, teks layar, dan arahan visual.',
        source: 'Template Produksi Video',
        notes: 'Ideal digunakan sebelum masuk tahap generasi gambar dan klip video.',
        createdAt: hoursAgo(50),
        updatedAt: hoursAgo(8),
        isDemo: true,
      },
      {
        id: 'demo-skill-06',
        name: 'Konsistensi Karakter 3D Turnaround',
        category: 'Visual Design',
        description:
          'Format deskripsi karakter tetap (pakaian, proporsi, ekspresi, palet warna) untuk menjaga kesinambungan karakter lintas adegan.',
        source: 'Asset Reference Guide',
        notes: 'Pasangkan dengan file referensi karakter Budi di Pustaka Aset.',
        createdAt: hoursAgo(40),
        updatedAt: hoursAgo(6),
        isDemo: true,
      },
      {
        id: 'demo-skill-07',
        name: 'Checklist Ekspor & Mastering Audio Video',
        category: 'Video Production',
        description:
          'Daftar periksa teknis sebelum publikasi: loudness -14 LUFS, safe-zone teks vertikal, dan pengecekan transisi antar-klip.',
        source: 'SOP Pascaproduksi Internal',
        notes: 'Wajib dicek sebelum memindahkan status proyek ke Published.',
        createdAt: hoursAgo(30),
        updatedAt: hoursAgo(3),
        isDemo: true,
      },
    ],
    projects: [
      {
        id: 'demo-proj-01',
        title: 'Mengapa Kota Modern Mulai Menghapus Jalan Layang',
        topic: 'Tata Kota & Mobilitas Masa Depan',
        platform: 'YouTube',
        aspectRatio: '16:9',
        duration: '08:30',
        style: 'Dokumenter',
        targetAudience: 'Dewasa muda urban, pecinta arsitektur & sains populer',
        hook: 'Di Seoul, membongkar jalan tol di tengah kota justru menurunkan kemacetan hingga 30%. Bagaimana bisa?',
        script:
          'Adegan pembuka menampilkan arsip jalan layang padat di pagi hari, lalu transisi ke sungai kota yang pulih. Narator menjelaskan konsep induced demand secara ringkas dan data lapangan.',
        visualDirection:
          'Pencahayaan senja bernuansa biru slate dan lampu kota hangat, transisi peta isometrik bersih dengan tipografi sans-serif tegas.',
        status: 'Storyboard',
        scheduledDate: hoursFromNow(48),
        createdAt: hoursAgo(120),
        updatedAt: hoursAgo(4),
        isDemo: true,
      },
      {
        id: 'demo-proj-02',
        title: '3 Kesalahan Prompt yang Membuat Karakter 3D Berubah Wajah',
        topic: 'Tutorial Produksi Konten AI',
        platform: 'TikTok / Reels',
        aspectRatio: '9:16',
        duration: '00:58',
        style: 'Animasi Karakter 3D',
        targetAudience: 'Kreator konten AI pemula & animator independen',
        hook: 'Karakter 3D kamu selalu ganti wajah di adegan kedua? Ini penyebab utamanya.',
        script:
          'Mulai dengan perbandingan dua frame gagal vs frame konsisten. Jelaskan penggunaan seed, lembar referensi turnaround, dan penguncian deskripsi pakaian.',
        visualDirection:
          'Fokus framing vertikal rapat pada karakter Budi, teks penekanan di sepertiga atas layar.',
        status: 'Production',
        scheduledDate: hoursFromNow(20),
        createdAt: hoursAgo(90),
        updatedAt: hoursAgo(2),
        isDemo: true,
      },
      {
        id: 'demo-proj-03',
        title: 'Anatomi Ritme Narasi dalam Video Edukasi 60 Detik',
        topic: 'Teknik Penulisan Naskah',
        platform: 'Instagram Reels',
        aspectRatio: '4:5',
        duration: '01:00',
        style: 'Kinetic Typography',
        targetAudience: 'Penulis naskah dan kreator edukasi',
        hook: 'Penonton tidak bosan karena videomu panjang—mereka pergi karena jeda kalimatmu datar.',
        script:
          'Demonstrasi langsung memotong kalimat bertele-tele menjadi ketukan 3-5-3 kata dengan iringan ketukan metronom halus.',
        visualDirection:
          'Latar gelap kontras tinggi, tipografi bersih bergerak selaras dengan intonasi suara.',
        status: 'Script',
        scheduledDate: hoursFromNow(72),
        createdAt: hoursAgo(60),
        updatedAt: hoursAgo(7),
        isDemo: true,
      },
      {
        id: 'demo-proj-04',
        title: 'Bagaimana Baterai Solid-State Mengubah Transportasi Nusantara',
        topic: 'Energi & Teknologi Bersih',
        platform: 'YouTube',
        aspectRatio: '16:9',
        duration: '06:15',
        style: 'Infografik Ilustrasi',
        targetAudience: 'Pembaca teknologi & mahasiswa teknik',
        hook: 'Bayangkan mengisi daya kendaraan listrik secepat mengisi bensin 5 menit.',
        script:
          'Penjelasan perbedaan elektrolit cair dan padat melalui ilustrasi penampang sel baterai.',
        visualDirection:
          'Gaya infografik editorial datar dengan aksen indigo dan diagram teknis presisi.',
        status: 'Planning',
        scheduledDate: hoursFromNow(120),
        createdAt: hoursAgo(45),
        updatedAt: hoursAgo(12),
        isDemo: true,
      },
      {
        id: 'demo-proj-05',
        title: 'Membangun Alur Kerja Studio Solo dengan 50+ Akun AI',
        topic: 'Produktivitas Kreator Digital',
        platform: 'LinkedIn / YouTube Shorts',
        aspectRatio: '1:1',
        duration: '01:30',
        style: 'Motion Graphics',
        targetAudience: 'Solo founder, produser kreatif, dan studio mikro',
        hook: 'Masalah terbesar kreator AI bukan kurangnya ide, melainkan kuota limit di tengah tenggat produksi.',
        script:
          'Cerita singkat mengatur jadwal rotasi akun dan menyimpan skill penulisan agar produksi harian tidak terhenti.',
        visualDirection:
          'Komposisi grid bersih 1:1 dengan transisi antarmuka meja kerja studio.',
        status: 'Published',
        scheduledDate: hoursAgo(24),
        createdAt: hoursAgo(150),
        updatedAt: hoursAgo(24),
        isDemo: true,
      },
    ],
    scenes: [
      {
        id: 'demo-scene-01',
        projectId: 'demo-proj-01',
        sceneNumber: 1,
        duration: '00:08',
        narration:
          'Di banyak kota besar, solusi pertama untuk kemacetan selalu terdengar sama: bangun jalan lebih lebar.',
        onScreenText: 'SOLUSI LAMA: TAMBAH JALAN',
        visualDescription:
          'Bidang lebar cakrawala kota Jakarta futuristik saat senja dengan jalur layang padat dan rel transit melintas.',
        imagePrompt:
          'Editorial architectural illustration of futuristic Jakarta skyline at dusk, elevated transit tracks, warm street lights, slate blue sky, clean geometric style, 16:9',
        videoPrompt:
          'Slow aerial dolly forward over futuristic city skyline at dusk, subtle moving transit trains, atmospheric lighting, smooth 24fps',
      },
      {
        id: 'demo-scene-02',
        projectId: 'demo-proj-01',
        sceneNumber: 2,
        duration: '00:12',
        narration:
          'Namun studi lalu lintas di berbagai negara menunjukkan fenomena unik bernama induced demand.',
        onScreenText: 'INDUCED DEMAND',
        visualDescription:
          'Diagram infografik sederhana memperlihatkan penambahan lajur jalan yang justru menarik volume kendaraan baru dalam hitungan bulan.',
        imagePrompt:
          'Minimalist flat editorial infographic showing urban traffic lanes expanding and filling with light trails, dark slate background, indigo and amber lines, 16:9',
        videoPrompt:
          'Clean 2D motion graphic animation of road lanes multiplying and light streams flowing smoothly, subtle camera zoom in',
      },
      {
        id: 'demo-scene-03',
        projectId: 'demo-proj-01',
        sceneNumber: 3,
        duration: '00:15',
        narration:
          'Ketika ruang kendaraan diganti jalur pejalan kaki dan angkutan massal, arus perjalanan harian justru lebih stabil.',
        onScreenText: 'RUANG PUBLIK & TRANSIT',
        visualDescription:
          'Transisi belah layar memperlihatkan perbandingan area beton padat menjadi taman kota yang terhubung ke stasiun MRT.',
        imagePrompt:
          'Modern urban boulevard transformed into pedestrian promenade with elevated mass transit station, warm morning light, architectural illustration, 16:9',
        videoPrompt:
          'Smooth horizontal wipe transition revealing green pedestrian park replacing highway, gentle crowd movement, crisp daylight',
      },
      {
        id: 'demo-scene-04',
        projectId: 'demo-proj-02',
        sceneNumber: 1,
        duration: '00:05',
        narration:
          'Karakter 3D kamu selalu ganti wajah di adegan kedua? Ini penyebab utamanya.',
        onScreenText: 'WAJAH BERUBAH DI TIAP ADEGAN?',
        visualDescription:
          'Close-up karakter Budi menoleh ke kamera dengan ekspresi heran, latar studio abu netral.',
        imagePrompt:
          'Stylized 3D character portrait of Indonesian creative director Budi wearing minimalist dark glasses and charcoal jacket, soft rim light, neutral studio backdrop, 9:16',
        videoPrompt:
          'Subtle head turn and expressive blink of 3D stylized male character with glasses, soft studio lighting, smooth 30fps',
      },
      {
        id: 'demo-scene-05',
        projectId: 'demo-proj-02',
        sceneNumber: 2,
        duration: '00:14',
        narration:
          'Selalu mulai dari lembar referensi turnaround empat sudut sebelum membuat adegan cerita.',
        onScreenText: 'GUNAKAN TURNAROUND SHEET',
        visualDescription:
          'Lembar referensi karakter menampilkan tampak depan, samping, tiga perempat, dan belakang secara sejajar.',
        imagePrompt:
          'Clean 3D character turnaround reference sheet front side 3/4 back views on light neutral studio background, matte Pixar-inspired shading, 9:16',
        videoPrompt:
          'Gentle camera pan across character turnaround reference views with subtle highlight glow on alignment lines',
      },
    ],
    reminders: [
      {
        id: 'demo-rem-01',
        title: 'Verifikasi Reset Claude Node 07',
        dateTime: hoursFromNow(2.8),
        type: 'reset',
        relatedId: 'demo-acc-007',
        notes: 'Cek kuota sesi Claude setelah masa jeda 5 jam selesai.',
        completed: false,
        isDemo: true,
      },
      {
        id: 'demo-rem-02',
        title: 'Sesi Produksi Klip Karakter 3D (Proyek Reels)',
        dateTime: hoursFromNow(6),
        type: 'production',
        relatedId: 'demo-proj-02',
        notes: 'Render 4 adegan vertikal menggunakan Runway Node 02.',
        completed: false,
        isDemo: true,
      },
      {
        id: 'demo-rem-03',
        title: 'Publikasi Video Dokumenter Tata Kota',
        dateTime: hoursFromNow(48),
        type: 'publish',
        relatedId: 'demo-proj-01',
        notes: 'Unggah ke YouTube beserta subtitle bahasa Indonesia.',
        completed: false,
        isDemo: true,
      },
      {
        id: 'demo-rem-04',
        title: 'Finalisasi Naskah Kinetic Typography',
        dateTime: hoursFromNow(26),
        type: 'production',
        relatedId: 'demo-proj-03',
        notes: 'Revisi hook 3 detik pertama menggunakan Arsitek Hook.',
        completed: false,
        isDemo: true,
      },
    ],
    assets: [
      {
        id: 'demo-asset-01',
        title: 'Referensi Karakter Budi (Turnaround)',
        type: 'Karakter',
        projectTag: '3 Kesalahan Prompt Karakter 3D',
        imageUrl: '/src/assets/images/asset_char_narrator_1797473543222.jpg',
        promptUsed:
          'Clean stylized 3D character turnaround reference sheet of Indonesian creative director wearing minimalist dark glasses and charcoal jacket',
        notes: 'Aset utama konsistensi karakter narator untuk seri tutorial vertikal 9:16.',
        createdAt: hoursAgo(48),
        isDemo: true,
      },
      {
        id: 'demo-asset-02',
        title: 'Ilustrasi Cakrawala Jakarta Futuristik',
        type: 'Ilustrasi',
        projectTag: 'Mengapa Kota Modern Mulai Menghapus Jalan Layang',
        imageUrl: '/src/assets/images/asset_illus_jakarta_future_1797473541804.jpg',
        promptUsed:
          'Modern editorial vector illustration of futuristic Jakarta skyline at dusk with elevated transit lines',
        notes: 'Dipakai sebagai adegan pembuka (00:00–00:08) pada video dokumenter 16:9.',
        createdAt: hoursAgo(36),
        isDemo: true,
      },
      {
        id: 'demo-asset-03',
        title: 'Meja Kerja Produksi & Monitor Storyboard',
        type: 'Gambar',
        projectTag: 'Membangun Alur Kerja Studio Solo',
        imageUrl: '/src/assets/images/asset_scene_motion_desk_1797473544291.jpg',
        promptUsed:
          'Minimalist creative production workstation with dual calibrated reference monitors showing timeline waveforms',
        notes: 'Foto/visual B-roll untuk segmen alur kerja studio kreatif.',
        createdAt: hoursAgo(24),
        isDemo: true,
      },
      {
        id: 'demo-asset-04',
        title: 'Paket Ambience Kota Senja & Stasiun Transit',
        type: 'Audio & SFX',
        projectTag: 'Mengapa Kota Modern Mulai Menghapus Jalan Layang',
        notes: 'Catatan mastering: atur level di -26 dB di bawah trek narasi utama.',
        createdAt: hoursAgo(18),
        isDemo: true,
      },
    ],
    activities: [
      {
        id: 'demo-act-01',
        timestamp: hoursAgo(0.4),
        module: 'Manajer Akun AI',
        action: 'Status menunggu reset',
        detail: 'Claude Node 11 melewati estimasi waktu reset 5 jam dan siap dikonfirmasi.',
        isDemo: true,
      },
      {
        id: 'demo-act-02',
        timestamp: hoursAgo(1.5),
        module: 'Manajer Akun AI',
        action: 'Ditandai Terbatas',
        detail: 'Claude Node 07 ditandai terbatas dengan estimasi reset +5 jam.',
        isDemo: true,
      },
      {
        id: 'demo-act-03',
        timestamp: hoursAgo(2.2),
        module: 'Studio Konten Video',
        action: 'Status produksi diperbarui',
        detail: 'Proyek "3 Kesalahan Prompt yang Membuat Karakter 3D Berubah Wajah" masuk tahap Production.',
        isDemo: true,
      },
      {
        id: 'demo-act-04',
        timestamp: hoursAgo(4.0),
        module: 'Storyboard',
        action: 'Adegan ditambahkan',
        detail: '3 adegan awal ditambahkan untuk proyek dokumenter tata kota.',
        isDemo: true,
      },
      {
        id: 'demo-act-05',
        timestamp: hoursAgo(6.5),
        module: 'Manajer Skill',
        action: 'Skill diperbarui',
        detail: 'Checklist Ekspor & Mastering Audio Video diperbarui dengan standar -14 LUFS.',
        isDemo: true,
      },
    ],
    settings: {
      theme: 'light',
      locale: 'id-ID',
      timezone: 'Asia/Jakarta',
      creatorName: 'Rian Studio',
      workspaceLabel: 'Ruang Kerja Kreatif Utama',
      googleCalendarPlanned: false,
    },
  };
}
