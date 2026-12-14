// Renders the campaign videos with Remotion, copies each to every platform folder, then checks them with the FFmpeg
// and FFprobe that ship with Remotion: size, frame rate, codecs, duration, true peak (clipping) and black frames.
// Usage: node source/render-all.mjs [A B C D A-BM B-BM C-BM D-BM T1 … T50 ...] [--check]   (none: all; --check: only check existing exports)
import { execFileSync, spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const bin = `${root}node_modules/@remotion/compositor-win32-x64-msvc/`
// Remotion's own ffmpeg is a slim build; the checks use the full one from ffmpeg-static (blackdetect, ebur128).
const FULL_FFMPEG = `${root}node_modules/ffmpeg-static/ffmpeg.exe`
const VIDEOS = {
  A: { id: 'A-MainTrailer', file: 'eduventure-A-main-trailer', seconds: [35, 45] },
  B: { id: 'B-Learning', file: 'eduventure-B-learning', seconds: [20, 30] },
  C: { id: 'C-RPG', file: 'eduventure-C-rpg', seconds: [20, 30] },
  D: { id: 'D-Community', file: 'eduventure-D-community', seconds: [15, 25] },
  // Bahasa Melayu versions (Malay captions + Malay voice-over)
  'A-BM': { id: 'A-MainTrailer-BM', file: 'eduventure-A-main-trailer-BM', seconds: [35, 45] },
  'B-BM': { id: 'B-Learning-BM', file: 'eduventure-B-learning-BM', seconds: [20, 30] },
  'C-BM': { id: 'C-RPG-BM', file: 'eduventure-C-rpg-BM', seconds: [20, 30] },
  'D-BM': { id: 'D-Community-BM', file: 'eduventure-D-community-BM', seconds: [15, 25] },
  // TikTok series (Dec 2026), Malay; 25 to 30 s each
  T1: { id: 'T1-Reveal', file: 'eduventure-tiktok-1-pengembaraan-bermula', seconds: [25, 30] },
  T2: { id: 'T2-Learning', file: 'eduventure-tiktok-2-belajar-jadi-pengembaraan', seconds: [25, 30] },
  T3: { id: 'T3-Friends', file: 'eduventure-tiktok-3-main-bersama-kawan', seconds: [25, 30] },
  T4: { id: 'T4-Start', file: 'eduventure-tiktok-4-mulakan-sekarang', seconds: [25, 30] },
  // Videos 5–10 (the second brief), Malay voice-over, text and music; lengths from that brief
  T5: { id: 'T5-World', file: 'eduventure-tiktok-5-dunia-yang-hidup', seconds: [20, 30] },
  T6: { id: 'T6-Island', file: 'eduventure-tiktok-6-bina-pulau-anda', seconds: [25, 35] },
  T7: { id: 'T7-Anywhere', file: 'eduventure-tiktok-7-main-di-mana-mana', seconds: [20, 30] },
  T8: { id: 'T8-Subjects', file: 'eduventure-tiktok-8-setiap-subjek', seconds: [25, 35] },
  T9: { id: 'T9-Progress', file: 'eduventure-tiktok-9-pemula-ke-legenda', seconds: [25, 35] },
  T10: { id: 'T10-Behind', file: 'eduventure-tiktok-10-di-sebalik-eduventure', seconds: [30, 40] },
  // Videos 11–20 (the third brief), Malay voice-over, text and music; 25 to 40 s each (the brief's range)
  T11: { id: 'T11-Quest', file: 'eduventure-tiktok-11-pengembaraan-bermula', seconds: [25, 40] },
  T12: { id: 'T12-Together', file: 'eduventure-tiktok-12-lebih-kuat-bersama', seconds: [25, 40] },
  T13: { id: 'T13-Duel', file: 'eduventure-tiktok-13-uji-ilmu-anda', seconds: [25, 40] },
  T14: { id: 'T14-Identity', file: 'eduventure-tiktok-14-cipta-identiti-anda', seconds: [25, 40] },
  T15: { id: 'T15-Rewards', file: 'eduventure-tiktok-15-ilmu-membawa-ganjaran', seconds: [25, 40] },
  T16: { id: 'T16-Horizon', file: 'eduventure-tiktok-16-di-sebalik-ufuk', seconds: [25, 40] },
  T17: { id: 'T17-Classroom', file: 'eduventure-tiktok-17-bilik-darjah-telah-berubah', seconds: [25, 40] },
  T18: { id: 'T18-Daily', file: 'eduventure-tiktok-18-satu-misi-sehari', seconds: [25, 40] },
  T19: { id: 'T19-Community', file: 'eduventure-tiktok-19-komuniti-pengembara', seconds: [25, 40] },
  T20: { id: 'T20-Flagship', file: 'eduventure-tiktok-20-pengembaraan-melangkaui-bilik-darjah', seconds: [25, 40] },
  T21: { id: 'T21-Discover', file: 'eduventure-tiktok-21-apa-yang-akan-anda-temui', seconds: [30, 35] },
  T22: { id: 'T22-30Seconds', file: 'eduventure-tiktok-22-30-saat-dalam-eduventure', seconds: [29.9, 30.1] },
  T23: { id: 'T23-Challenge', file: 'eduventure-tiktok-23-boleh-anda-jawab', seconds: [25, 30.1] },
  T24: { id: 'T24-Day', file: 'eduventure-tiktok-24-sehari-dalam-eduventure', seconds: [35, 40] },
  T25: { id: 'T25-MoreThan', file: 'eduventure-tiktok-25-lebih-daripada-permainan', seconds: [35, 40] },
  T26: { id: 'T26-Idea', file: 'eduventure-tiktok-26-dari-idea-ke-mmorpg', seconds: [35, 40] },
  T27: { id: 'T27-TwoWays', file: 'eduventure-tiktok-27-satu-dunia-dua-cara', seconds: [30, 35] },
  T28: { id: 'T28-Myth', file: 'eduventure-tiktok-28-mitos-lawan-realiti', seconds: [30, 35] },
  T29: { id: 'T29-FirstMinutes', file: 'eduventure-tiktok-29-5-minit-pertama', seconds: [35, 40] },
  T30: { id: 'T30-Official', file: 'eduventure-tiktok-30-video-rasmi', seconds: [39.9, 40.1] },
  T31: { id: 'T31-Choose', file: 'eduventure-tiktok-31-pilih-pengembaraan-anda', seconds: [35, 40] },
  T32: { id: 'T32-FiveThings', file: 'eduventure-tiktok-32-5-perkara-untuk-pengembara-baharu', seconds: [40, 45] },
  T33: { id: 'T33-Alive', file: 'eduventure-tiktok-33-dunia-yang-hidup', seconds: [30, 35] },
  T34: { id: 'T34-Island', file: 'eduventure-tiktok-34-dari-pulau-kosong', seconds: [35, 40] },
  T35: { id: 'T35-Subjects', file: 'eduventure-tiktok-35-subjek-paling-hebat', seconds: [35, 40] },
  T36: { id: 'T36-Friends', file: 'eduventure-tiktok-36-bawa-kawan-anda', seconds: [35, 40] },
  T37: { id: 'T37-Details', file: 'eduventure-tiktok-37-butiran-yang-terlepas', seconds: [35, 40] },
  T38: { id: 'T38-Showdown', file: 'eduventure-tiktok-38-pertarungan-ilmu', seconds: [35, 45] },
  T39: { id: 'T39-Community', file: 'eduventure-tiktok-39-jemputan-komuniti', seconds: [35, 40] },
  T40: { id: 'T40-NewEra', file: 'eduventure-tiktok-40-era-baharu', seconds: [40, 45.1] },
  T41: { id: 'T41-World', file: 'eduventure-tiktok-41-dunia-sedang-menanti', seconds: [44, 46] },
  T42: { id: 'T42-Subjects', file: 'eduventure-tiktok-42-satu-permainan-pelbagai-subjek', seconds: [39, 41] },
  T43: { id: 'T43-Enter', file: 'eduventure-tiktok-43-masuk-eduventure', seconds: [49, 51] },
  T44: { id: 'T44-LevelUp', file: 'eduventure-tiktok-44-tingkatkan-ilmu-anda', seconds: [34, 36] },
  T45: { id: 'T45-PlayToLearn', file: 'eduventure-tiktok-45-belajar-sambil-bermain', seconds: [39, 41] },
  T46: { id: 'T46-Identity', file: 'eduventure-tiktok-46-bina-pengembaraan-anda', seconds: [39, 41] },
  T47: { id: 'T47-ThreeReasons', file: 'eduventure-tiktok-47-3-sebab-mencuba-eduventure', seconds: [34, 36] },
  T48: { id: 'T48-Future', file: 'eduventure-tiktok-48-masa-depan-eduventure', seconds: [49, 51] },
  T49: { id: 'T49-Quiz', file: 'eduventure-tiktok-49-boleh-anda-jawab-soalan-ini', seconds: [29, 31] },
  T50: { id: 'T50-BrandFilm', file: 'eduventure-tiktok-50-filem-rasmi-jenama', seconds: [59, 61] },
}
const PLATFORMS = ['tiktok', 'instagram', 'youtube-shorts', 'threads']
const args = process.argv.slice(2)
const checkOnly = args.includes('--check')
const letters = args.filter((a) => a in VIDEOS)
const wanted = letters.length ? letters : Object.keys(VIDEOS)

const report = []
for (const key of wanted) {
  const v = VIDEOS[key]
  const out = `${root}exports/tiktok/${v.file}.mp4`
  if (checkOnly) {
    report.push(check(key, v, out))
    continue
  }
  console.log(`\n=== Rendering ${v.id} → ${out}`)
  const r = spawnSync('npx', ['remotion', 'render', v.id, out, '--codec=h264', '--audio-codec=aac', '--crf=17', '--pixel-format=yuv420p', '--audio-bitrate=192k', '--color-space=bt709'], { cwd: root, stdio: 'inherit', shell: true })
  if (r.status !== 0) throw new Error(`render failed: ${v.id}`)
  for (const p of PLATFORMS.slice(1)) {
    mkdirSync(`${root}exports/${p}`, { recursive: true })
    copyFileSync(out, `${root}exports/${p}/${v.file}.mp4`)
  }
  report.push(check(key, v, out))
}

function check(key, v, file) {
  const probe = JSON.parse(execFileSync(`${bin}ffprobe.exe`, ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file]).toString())
  const video = probe.streams.find((s) => s.codec_type === 'video')
  const audio = probe.streams.find((s) => s.codec_type === 'audio')
  const duration = Number(probe.format.duration)
  const [num, den] = video.r_frame_rate.split('/').map(Number)
  // Loudness and true peak (EBU R128), silences (music missing or run out) and black frames, in one pass of the full ffmpeg.
  const log = spawnSync(FULL_FFMPEG, ['-hide_banner', '-i', file, '-filter_complex', '[0:a]silencedetect=n=-50dB:d=1,ebur128=peak=true[a];[0:v]blackdetect=d=0.1:pix_th=0.06[v]', '-map', '[a]', '-map', '[v]', '-f', 'null', '-'], { encoding: 'utf8' }).stderr
  const summary = log.slice(log.lastIndexOf('Summary:'))
  const loud = { input_i: Number(/I:\s+(-?[\d.]+) LUFS/.exec(summary)?.[1]), input_tp: Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(summary)?.[1]) }
  const black = [...log.matchAll(/black_start:([\d.]+)/g)].map((m) => ({ t: Number(m[1]) }))
  // The last 2 s may fade to silence; anywhere else a 1 s silence means no music under the gaps.
  const silent = [...log.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1])).filter((t) => t < duration - 2)
  const checks = {
    'resolution 1080 × 1920': video.width === 1080 && video.height === 1920,
    'frame rate 30': num / den === 30,
    'H.264 video': video.codec_name === 'h264',
    'yuv420p (standard range)': video.pix_fmt === 'yuv420p',
    'AAC audio': audio?.codec_name === 'aac',
    [`duration ${v.seconds[0]}–${v.seconds[1]} s`]: duration >= v.seconds[0] && duration <= v.seconds[1],
    'no clipping (true peak ≤ −0.5 dBTP)': Number(loud.input_tp) <= -0.5,
    'no black frames': black.length === 0,
    'no silence ≥ 1 s': silent.length === 0,
  }
  const failed = Object.entries(checks).filter(([, ok]) => !ok).map(([k]) => k)
  const line = { video: key, file, duration: duration.toFixed(2), loudnessLUFS: loud.input_i, truePeak: loud.input_tp, black: black.map((b) => b.t), silent, sizeMB: (Number(probe.format.size) / 1e6).toFixed(1), failed }
  console.log(failed.length ? `✗ ${v.id}: ${failed.join(', ')}` : `✓ ${v.id}: all checks pass`, JSON.stringify(line))
  return line
}

writeFileSync(`${root}exports/check-report.json`, JSON.stringify(report, null, 2))
if (report.some((r) => r.failed.length)) process.exitCode = 1
