// Hanya teks dan ilustrasi bawaan. Unggahan peserta tetap dibatasi ke JPG, PNG dan WebP.
const designs = [
  ['Desain', 'Produk', '#23205a', '#af9bff', '#ff975c', 'M-94 -60H85V62H-94Z M-42 -60V62 M-42 -6H85'],
  ['Karier', 'Teknologi', '#053f42', '#6fe6c4', '#ffe485', 'M-100 64H-48V14H8V-32H64V-78H105 M22 -78H105V5'],
  ['Inovasi', 'Pelajar', '#6b2042', '#fe9fbc', '#ffe189', 'M0 -96L26 -31L97 -30L42 14L58 82L0 44L-58 82L-42 14L-97 -30L-26 -31Z'],
  ['Fotografi', 'Kampus', '#1b365e', '#7dc6ff', '#ffbf72', 'M-102 -52H-44L-23 -80H23L44 -52H102V73H-102Z M43 9A43 43 0 1 1 -43 9A43 43 0 1 1 43 9'],
  ['Literasi', 'Digital', '#44316a', '#d9a9ff', '#9ce2d9', 'M0 -46Q-50 -86 -96 -65V55Q-50 34 0 74Q50 34 96 55V-65Q50 -86 0 -46V74'],
  ['Ide', 'Bisnis', '#623323', '#ffb775', '#cdec76', 'M-32 47H32C32 9 72 8 72 -40A72 65 0 0 0 -72 -40C-72 8 -32 9 -32 47 M-25 78H25'],
  ['Web', 'Development', '#19357c', '#9ab6ff', '#ccff88', 'M-55 -48L-109 0L-55 48M55 -48L109 0L55 48M20 -80L-20 80'],
  ['Keamanan', 'Siber', '#14393c', '#5fddc4', '#fee785', 'M0 -96L80 -65V-5Q80 59 0 98Q-80 59 -80 -5V-65Z M-36 -5L-7 24L41 -29'],
  ['Poster', 'Kreatif', '#712536', '#ff9c84', '#f8dc81', 'M-74 -94H74V94H-74Z M-74 42L-15 -12L18 21L74 -34 M-20 -50A12 12 0 1 1 -44 -50A12 12 0 1 1 -20 -50'],
  ['Analisis', 'Data', '#1a3853', '#85cedf', '#feb777', 'M-88 72V-3H-50V72ZM-20 72V-70H18V72ZM48 72V-39H86V72Z'],
  ['Presentasi', 'Efektif', '#332060', '#d5a9ff', '#fec170', 'M-94 -67H94V43H-94Z M0 43V87 M-40 87H40 M-48 7L-12 -28L20 -4L55 -39'],
  ['Persiapan', 'Magang', '#174454', '#98e6d8', '#ffc878', 'M-96 -50H96V76H-96Z M-37 -50V-80H37V-50 M-96 -5H96 M0 -14V15'],
];

export function samplePoster(index) {
  const [first, second, bg, tint, accent, icon] = designs[index];
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 400" width="920" height="400">
    <rect width="920" height="400" fill="${bg}"/>
    <circle cx="805" cy="325" r="250" fill="${tint}" opacity=".18"/>
    <circle cx="776" cy="210" r="157" fill="${tint}"/>
    <circle cx="626" cy="322" r="59" fill="${accent}"/>
    <path d="${icon}" transform="translate(775 211) rotate(-9)" stroke="${bg}" stroke-width="16" stroke-linejoin="round" stroke-linecap="round" fill="none"/>
    <g font-family="Arial,sans-serif" font-weight="bold" font-size="78">
      <text x="46" y="195" fill="white">${first}</text>
      <text x="46" y="276" fill="${tint}">${second}</text>
      <text x="50" y="353" fill="white" font-size="22" letter-spacing="5">EVENTKU / ${String(index+1).padStart(2,'0')}</text>
    </g></svg>`);
}

export const details = [
  ['Lab Desain, Gedung A', 'Bawa laptop dan buat prototipe halaman pemesanan. Uji rancanganmu bersama peserta lain, lalu perbaiki alur berdasarkan masukan mereka.'],
  ['Auditorium Kampus', 'Kenali peran pengembang, analis data dan desainer produk. Bawa CV satu halaman untuk sesi ulasan bersama alumni.'],
  ['Aula Kampus Pakuwon', 'Presentasikan ide yang menjawab tantangan di sekolahmu.'],
  ['Taman Kampus', 'Latih komposisi dan pencahayaan alami dalam sesi berburu foto. Bawa kamera atau ponsel dengan baterai penuh.'],
  ['Ruang Seminar B201', 'Telusuri sumber sebuah berita dan periksa konteks foto sebelum membagikannya di media sosial.'],
  ['Aula Kampus Pakuwon', 'Sampaikan ide bisnis selama tiga menit. Tim juri menilai kebutuhan pelanggan, kelayakan biaya dan kejelasan presentasi.'],
  ['Lab Komputer 2', 'Bangun halaman portofolio responsif dengan HTML dan CSS. Bawa laptop dan siapkan satu contoh proyek.'],
  ['Ruang Seminar A301', 'Pelajari cara melindungi akun kampus, mengaktifkan autentikasi dua langkah dan mengenali pesan palsu.'],
  ['Studio Kreatif', 'Rancang poster bertema kampus bebas sampah. Karya dipamerkan dalam sesi penilaian bersama.'],
  ['Lab Komputer 1', 'Olah data survei kegiatan mahasiswa dan sajikan hasilnya dalam grafik yang mudah dibaca.'],
];

export function seedParticipants(accounts, events, registrations, password) {
  const names = ['Alya Putri', 'Bima Aditya', 'Citra Lestari', 'Damar Jati', 'Elin Wibowo', 'Farah Anisa', 'Gilang Surya', 'Hana Kusuma'];
  const ids = names.map((name, i) => {
    const email = `peserta${i + 1}@demo.test`;
    const userId = `demo-peserta-${i + 1}`;
    accounts.set(email, { password, user: { userId, name, email, role: 'mahasiswa', status: 'active', ukwmsVerified: true } });
    return userId;
  });
  const totals = [7, 8, 0, 4, 5, 2, 6, 3, 1, 5];
  totals.forEach((count, index) => {
    const event = events[index];
    if (event.registrationMode === 'external') return;
    if (index < 2) event.quota = 8;
    for (let i = 0; i < count; i++) {
      registrations.push({
        registrationId: `demo-rsvp-${index}-${i}`, eventId: event.eventId,
        userId: ids[(i + index) % ids.length], status: 'aktif',
        registeredAt: new Date(Date.now() - ((i * 17 + index * 5) % 160 + 1) * 3_600_000).toISOString(),
      });
      event.reservedSeats++;
    }
  });
}
