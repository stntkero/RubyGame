// 產生配音 mp3 + js/voice-map.js。已存在的檔案會跳過，只產新的台詞。
// 用法：node gen.mjs        （加 --force 全部重產）
import {MsEdgeTTS, OUTPUT_FORMAT} from 'msedge-tts';
import {createHash} from 'node:crypto';
import {createWriteStream, existsSync, mkdirSync, writeFileSync, readdirSync, unlinkSync, renameSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {allLines, PRONOUNCE, STRETCH} from './lines.mjs';

const VOICE = 'zh-TW-HsiaoYuNeural';
const PROSODY = {rate: '-15%'};
const OUT = new URL('../../assets/voice/', import.meta.url);
const MAP = new URL('../../js/voice-map.js', import.meta.url);
const force = process.argv.includes('--force');

const spoken = t => PRONOUNCE.reduce((s, [a, b]) => s.split(a).join(b), t);
// 檔名跟著實際念的字走，改了 PRONOUNCE 就會自動重產那幾句
const stretchOf = t => STRETCH.find(([pre]) => t.startsWith(pre))?.[1];
const id = t => createHash('sha1').update(VOICE + JSON.stringify(PROSODY) + spoken(t) + (stretchOf(t) ? '|y' + stretchOf(t) : '')).digest('hex').slice(0, 10);

// 拉長第一個字：找到第一段聲音後面的停頓，前段放慢（音高不變），停頓最多留 0.6 秒。
// 開頭 HEAD 秒不放慢：四聲起音會先往上一小段，一起拉長就會聽成二聲（襪 → 娃）
const HEAD = 0.09;
function stretchFirst(path, tempo) {
  const file = fileURLToPath(path), tmp = file + '.tmp.mp3';
  const log = spawnSync('ffmpeg', ['-hide_banner', '-i', file, '-af', 'silencedetect=noise=-35dB:d=0.05', '-f', 'null', '-'], {encoding: 'utf8'}).stderr;
  const marks = [...log.matchAll(/silence_(start|end): ([\d.]+)/g)].map(m => [m[1], +m[2]]);
  const start = marks.find(([k, v]) => k === 'start' && v > 0.2), end = start && marks.find(([k, v]) => k === 'end' && v > start[1]);
  if (!start || !end) throw new Error('no pause found in ' + file);
  const first = marks[0]?.[1] === 0 && marks[1] ? marks[1][1] : 0, head = first + HEAD, fade = 0.015;
  const cut = Math.max(start[1], end[1] - 0.6);
  const r = spawnSync('ffmpeg', ['-hide_banner', '-v', 'error', '-y', '-i', file, '-filter_complex',
    `[0]atrim=0:${head + fade},asetpts=PTS-STARTPTS[h];[0]atrim=${head}:${start[1]},asetpts=PTS-STARTPTS,atempo=${tempo}[a];[h][a]acrossfade=d=${fade}:c1=tri:c2=tri[w];[0]atrim=start=${cut},asetpts=PTS-STARTPTS[b];[w][b]concat=n=2:v=0:a=1`,
    '-ac', '1', '-ar', '24000', '-b:a', '48k', tmp]);
  if (r.status) throw new Error('ffmpeg failed: ' + r.stderr);
  renameSync(tmp, file);
}

mkdirSync(OUT, {recursive: true});
const lines = allLines();
const map = {};
let tts = null, made = 0;
for (const text of lines) {
  const f = id(text);
  map[text] = f;
  const path = new URL(f + '.mp3', OUT);
  if (existsSync(path) && !force) continue;
  if (!tts) { tts = new MsEdgeTTS(); await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3); }
  const {audioStream} = tts.toStream(spoken(text), PROSODY);
  await new Promise((ok, fail) => {
    const w = createWriteStream(path);
    audioStream.on('data', d => w.write(d));
    audioStream.on('close', () => w.end(ok));
    audioStream.on('error', fail);
  });
  if (stretchOf(text)) stretchFirst(path, stretchOf(text));
  made++;
  process.stdout.write('.');
}
tts && tts.close();
// 清掉不再使用的舊檔
const keep = new Set(Object.values(map).map(f => f + '.mp3'));
let removed = 0;
for (const f of readdirSync(OUT)) if (f.endsWith('.mp3') && !keep.has(f)) { unlinkSync(new URL(f, OUT)); removed++; }
writeFileSync(MAP, '// 由 tools/voice/gen.mjs 產生，請勿手改\nconst VOICE_FILES=' + JSON.stringify(map, null, 0) + ';\n');
console.log(`\n${lines.length} lines, ${made} generated, ${removed} removed`);
