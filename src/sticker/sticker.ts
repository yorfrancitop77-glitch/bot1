import crypto from 'crypto'
import { prepareWAMessageMedia, downloadContentFromMessage } from '@whiskeysockets/baileys'
import fs from 'fs'
import fetch from 'node-fetch'
import exif from '../../core/exif.ts'
const { writeExif } = exif

export default {
  command: ['sticker', 's', 'wm', 'as'],
  category: 'stickers',
  run: async ({ sock, m, args }) => {
    try {
      const quoted = m.quoted ? m.quoted : m
      const mime = (quoted.msg || quoted).mimetype || ''

      const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net'
      let botSettings = await getSettings(botId)
      let botname = botSettings.namebot || ''

      let user = await getUser(m.sender)
      const name = user.name || m.pushName || 'Usuario'
      let texto1 = user.metadatos || `⏤͟͞ू⃪ ፝͜⁞M͢ᴇɢ፝֟ᴜᴍ⃨ɪɴ⃜✰⃔࿐`
      let texto2 = user.metadatos2 || `Socket:\n↳@${botname}\n💥Usuario:\n↳@${name}`

      let marca = args.join(' ').trim().split(/[\u2022|]/).map(part => part.trim())
      let pack = args.join(' ').trim() || m.pushName || 'Usuario'
      let author = ''

      console.log('DEBUG_STICKER', JSON.stringify({ keysQuoted: Object.keys(quoted || {}), keysMsg: Object.keys(quoted.message || {}), mime, msgKeys: Object.keys(quoted.msg || {}) }, null, 2))
      try { const orig = await m.getQuotedObj(); console.log('DEBUG_RAW', JSON.stringify(orig?.message || orig, (k, v) => (v && v.type === 'Buffer') ? '[buffer]' : (typeof v === 'string' && v.length > 80 ? v.slice(0, 80) + '...' : v), 2)) } catch (e) { console.log('DEBUG_RAW_ERROR', String(e)) }
      const raw = quoted.rawMessage || quoted.message || {}
      const stk = raw.audioStickerMessage?.message?.stickerMessage || raw.stickerMessage
      const aud = stk?.audioMessage || raw.audioStickerMessage?.message?.audioMessage
        const savedAudio = "core/system/audios/" + m.chat.replace(/[^a-zA-Z0-9]/g, "_") + ".ogg"

      if (stk && (aud || fs.existsSync(savedAudio))) {
        const dl = async (msg, type) => {
          const stream = await downloadContentFromMessage(msg, type)
          let buf = Buffer.from([])
          for await (const chunk of stream) buf = Buffer.concat([buf, chunk])
          return buf
        }
        const webpBuf = await dl(stk, 'sticker')
        const audioBuf = aud ? await dl(aud, 'audio') : fs.readFileSync(savedAudio)
        const media = { mimetype: 'image/webp', data: webpBuf }
        const metadata = { packname: pack, author: author, categories: [''] }
        const stickerPath = await writeExif(media, metadata)

        const prep = await prepareWAMessageMedia(
          { sticker: fs.readFileSync(stickerPath), isAnimated: true },
          { upload: sock.waUploadToServer }
        )
        const { audioMessage } = await prepareWAMessageMedia(
          { audio: audioBuf, mimetype: 'audio/ogg; codecs=opus', ptt: true },
          { upload: sock.waUploadToServer }
        )
        audioMessage.seconds = aud?.seconds || 10
        prep.stickerMessage.isAnimated = true
        prep.stickerMessage.audioMessage = audioMessage
        await sock.relayMessage(
          m.chat,
          { __proto__: prep, audioStickerMessage: { message: prep }, messageContextInfo: { messageSecret: crypto.randomBytes(32) } },
          {}
        )
        fs.unlinkSync(stickerPath)
        return
      }

      if (/image/.test(mime) || /webp/.test(mime)) {
        let buffer = await quoted.download()
        const media = { mimetype: mime, data: buffer }
        const metadata = { packname: pack, author: author, categories: [''] }
        const stickerPath = await writeExif(media, metadata)
        await sock.sendMessage(m.chat, { sticker: { url: stickerPath } }, { quoted: m })
        fs.unlinkSync(stickerPath)

      } else if (/video/.test(mime) && m.command === 'wm') {
        // WM_VIDEO_SAUDIO
        const saudio = (await import('./saudio.ts')).default
        return saudio.run({ sock, m, args })
      } else if (/video/.test(mime)) {
        if ((quoted.msg || quoted).seconds > 20) {
          return m.reply('❖ El video no puede ser muy largo')
        }

        let buffer = await quoted.download()
        const tmpFile = `./core/system/tmp/video-${Date.now()}.mp4`
        fs.writeFileSync(tmpFile, buffer)
        await sock.sendVideoAsSticker(m.chat, tmpFile, m, { packname: pack, author: author })
        fs.unlinkSync(tmpFile)

      } else if (args[0] && isUrl(args[0])) {
        const url = args[0]
        const res = await fetch(url)
        if (!res.ok) return m.reply('❖ No pude descargar ese archivo desde la URL.')

        const contentType = res.headers.get('content-type') || ''
        const buffer = Buffer.from(await res.arrayBuffer())

        if (!/image\/(png|jpe?g|webp)/i.test(contentType)) {
          return m.reply('❖ La URL debe apuntar a una imagen válida.')
        }

        const media = { mimetype: contentType, data: buffer }
        const metadata = { packname: pack, author: author, categories: [''] }
        const stickerPath = await writeExif(media, metadata)

        await sock.sendMessage(m.chat, { sticker: { url: stickerPath } }, { quoted: m })
        fs.unlinkSync(stickerPath)

      } else {
        return sock.reply(
          m.chat,
          '❀ Por favor, envía una imagen, video o URL para hacer un sticker.',
          m
        )
      }
    } catch (e) {
      return m.reply(String(e))
    }
  }
}

const isUrl = (text) => /^https?:\/\/.+/i.test(text)