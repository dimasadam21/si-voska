import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const PROJECT_DIR = process.cwd();
const DEBOUNCE_MS = 30000; // Batch perubahan selama 30 detik agar tidak memicu limit deploy Vercel
let timeoutId = null;
let isSyncing = false;

// Format tanggal lokal
function getTimestamp() {
  const now = new Date();
  return now.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }).replace(/\//g, '-') + ' WIB';
}

function runCommand(cmd) {
  try {
    return execSync(cmd, { cwd: PROJECT_DIR, stdio: 'pipe', encoding: 'utf8' }).trim();
  } catch (err) {
    return null;
  }
}

function syncGit() {
  if (isSyncing) return;
  isSyncing = true;

  try {
    // 1. Cek apakah ada perubahan
    const status = runCommand('git status --porcelain');
    if (!status) {
      isSyncing = false;
      return;
    }

    console.log(`\n[${getTimestamp()}] ⚡ Terdeteksi perubahan file:`);
    const changedFiles = status
      .split('\n')
      .map(line => line.trim())
      .filter(Boolean)
      .slice(0, 5)
      .join(', ');

    console.log(`  File: ${changedFiles}${status.split('\n').length > 5 ? ' ...dan lainnya' : ''}`);

    // 2. Stage semua perubahan
    runCommand('git add -A');

    // 3. Buat commit otomatis
    const commitMsg = `auto: update ${getTimestamp()} [${changedFiles.slice(0, 50)}]`;
    const commitResult = runCommand(`git commit -m "${commitMsg.replace(/"/g, '\\"')}"`);
    console.log(`  ✓ Commit berhasil: "${commitMsg}"`);

    // 4. Cek apakah remote 'origin' sudah diset
    const remotes = runCommand('git remote');
    if (remotes && remotes.includes('origin')) {
      const currentBranch = runCommand('git rev-parse --abbrev-ref HEAD') || 'main';
      console.log(`  🚀 Melakukan push ke origin/${currentBranch}...`);
      
      try {
        const pushResult = execSync(`git push origin ${currentBranch}`, {
          cwd: PROJECT_DIR,
          stdio: 'pipe',
          encoding: 'utf8'
        });
        console.log(`  ✅ Berhasil push ke GitHub / Remote: origin/${currentBranch}!`);
      } catch (pushErr) {
        console.error(`  ⚠️ Gagal push ke remote (cek koneksi/hak akses origin):`, pushErr.message || pushErr);
      }
    } else {
      console.log(`  ℹ️ Perubahan telah di-commit ke Git lokal.`);
      console.log(`  💡 Untuk auto-push ke GitHub, tambahkan remote repository:`);
      console.log(`     git remote add origin https://github.com/USERNAME/REPO.git`);
    }

  } catch (err) {
    console.error(`  ❌ Terjadi kesalahan saat auto sync:`, err.message);
  } finally {
    isSyncing = false;
  }
}

function scheduleSync(filePath) {
  // Abaikan file internal git, node_modules, dist, temporary, dan log
  const normalized = filePath.replace(/\\/g, '/');
  if (
    normalized.includes('.git') ||
    normalized.includes('node_modules') ||
    normalized.includes('dist') ||
    normalized.endsWith('.log') ||
    normalized.endsWith('.tmp')
  ) {
    return;
  }

  if (timeoutId) {
    clearTimeout(timeoutId);
  }

  timeoutId = setTimeout(() => {
    syncGit();
  }, DEBOUNCE_MS);
}

console.log('========================================================');
console.log('       SI VOSKA - AUTO GIT COMMIT & PUSH DAEMON        ');
console.log('========================================================');
console.log(`📁 Memantau direktori: ${PROJECT_DIR}`);
console.log(`⏱️  Debounce timer: ${DEBOUNCE_MS / 1000} detik`);
console.log(`👀 Status: AKTIF memantau perubahan file...\n`);

// Pantau folder penting
const watchDirs = ['src', 'server', 'public', 'index.html', 'package.json', 'README.md'];

watchDirs.forEach(item => {
  const targetPath = path.join(PROJECT_DIR, item);
  if (!fs.existsSync(targetPath)) return;

  const stat = fs.statSync(targetPath);
  if (stat.isDirectory()) {
    fs.watch(targetPath, { recursive: true }, (eventType, filename) => {
      if (filename) scheduleSync(path.join(item, filename));
    });
  } else {
    fs.watch(targetPath, (eventType) => {
      scheduleSync(item);
    });
  }
});

// Jalankan sync pertama jika ada sisa perubahan
syncGit();
