const fs = require('fs');

async function testGoogleTTS() {
  const text = encodeURIComponent('Halo warga SMK Negeri 1 Magelang! Selamat datang di Si Voska.');
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=id&client=tw-ob&q=${text}`;
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
      }
    });
    console.log('Status:', res.status, 'Content-Type:', res.headers.get('content-type'));
    if (res.ok) {
      const buffer = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync('public/assets/test_audio.mp3', buffer);
      console.log('Saved audio successfully! Size:', buffer.length, 'bytes');
    }
  } catch (e) {
    console.error('Fetch error:', e.message);
  }
}
testGoogleTTS();
