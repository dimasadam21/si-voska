const { execSync } = require('child_process');

try {
  const psCmd = `powershell -NoProfile -Command "Add-Type -AssemblyName System.Speech; (New-Object System.Speech.Synthesis.SpeechSynthesizer).GetInstalledVoices() | ForEach-Object { $_.VoiceInfo.Name }"`;
  const out = execSync(psCmd).toString();
  console.log('Installed Windows Voices:\n' + out);
} catch (e) {
  console.error('Error checking voices:', e.message);
}
