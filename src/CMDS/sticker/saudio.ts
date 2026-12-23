import crypto from 'crypto'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { execFileSync } from 'child_process'
import { prepareWAMessageMedia } from '@whiskeysockets/baileys'

const T = () => path.join(os.tmpdir(), 'sa_' + crypto.randomBytes(5).toString('hex'))
const ff = (a: string[]) => execFileSync('ffmpeg', ['-y', ...a], { stdio: 'ignore' })

export default {
  command: ['as', 'saudio'],
  category: 'stickers',
  run: async ({ sock, m }) => {
    const q = m.quoted ? m.quoted : m
    const mime = (q.msg || q).mimetype || ''
    if (/webp|sticker/.test(mime)) { const st = (await import('./sticker.ts')).default; return st.run({ sock, m, args: [], command: 'wm' } as any) }
    if (!/video/.test(mime)) return m.reply('◆ Responde a un video o sticker con .as')
    const base = T(), v = base + '.mp4', w = base + '.webp', o = base + '.ogg'
    try {
      fs.writeFileSync(v, await q.download())
      ff(['-i', v, '-t', '10', '-vf', 'fps=10,scale=512:512:force_original_aspect_ratio=increase,crop=512:512', '-c:v', 'libwebp', '-q:v', '30', '-loop', '0', '-an', w])
      ff(['-i', v, '-t', '10', '-vn', '-c:a', 'libopus', '-b:a', '48k', '-ac', '1', '-ar', '48000', '-f', 'ogg', o])
      const prep: any = await prepareWAMessageMedia({ sticker: fs.readFileSync(w), isAnimated: true } as any, { upload: sock.waUploadToServer } as any)
      const { audioMessage } = await prepareWAMessageMedia({ audio: fs.readFileSync(o), mimetype: 'audio/ogg; codecs=opus', ptt: true } as any, { upload: sock.waUploadToServer } as any)
      audioMessage.seconds = 10
      prep.stickerMessage.isAnimated = true
      prep.stickerMessage.audioMessage = audioMessage
      await sock.relayMessage(m.chat, { __proto__: prep, audioStickerMessage: { message: prep }, messageContextInfo: { messageSecret: crypto.randomBytes(32) } }, {})
      try { fs.copyFileSync(o, "core/system/audios/" + m.chat.replace(/[^a-zA-Z0-9]/g, "_") + ".ogg") } catch {}
    } catch (e) {
      m.reply(String(e))
    } finally {
      for (const f of [v, w, o]) try { fs.unlinkSync(f) } catch {}
    }
  }
}
