// 測試用：把 JSON 裡的 [{name,text}] 念成 mp3 放到指定資料夾。
// 用法：node render.mjs list.json outDir
import {MsEdgeTTS, OUTPUT_FORMAT} from 'msedge-tts';
import {createWriteStream, readFileSync, mkdirSync, existsSync, statSync} from 'node:fs';
import {join} from 'node:path';
const [list, out] = process.argv.slice(2);
mkdirSync(out, {recursive: true});
let tts = null;
for (const {name, text} of JSON.parse(readFileSync(list, 'utf8'))) {
  const path = join(out, name + '.mp3');
  if (existsSync(path) && statSync(path).size > 0) continue;
  for (let tries = 0; tries < 3; tries++) {
    try {
      if (!tts) { tts = new MsEdgeTTS(); await tts.setMetadata('zh-TW-HsiaoYuNeural', OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3); }
      const {audioStream} = tts.toStream(text, {rate: '-15%'});
      await new Promise((ok, fail) => {
        const w = createWriteStream(path);
        audioStream.on('data', d => w.write(d));
        audioStream.on('close', () => w.end(ok));
        audioStream.on('error', e => w.end(() => fail(e)));
      });
      break;
    } catch (e) { try { tts.close() } catch {} tts = null; if (tries === 2) console.error('failed', name, e.message); }
  }
}
tts && tts.close();
process.exit(0);
