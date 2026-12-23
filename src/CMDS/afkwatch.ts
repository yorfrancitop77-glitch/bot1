import { loadAfk, saveAfk } from '../core/afkdb.ts'

export async function before(m: any, { sock, client }: any) {
  const _sock = sock || client
  if (!m.isGroup || !m.text || m.isBot) return
  const d = loadAfk()
  if (d[m.sender] && !/^[.#!/]afk/i.test(m.text)) {
    const mins = Math.floor((Date.now() - d[m.sender].since) / 60000)
    delete d[m.sender]; saveAfk(d)
    await _sock.sendMessage(m.chat, { text: '✦ @' + m.sender.split('@')[0] + ' ya no está AFK. Estuvo ausente ' + mins + ' min.', mentions: [m.sender] })
  }
  const targets = [...(m.mentionedJid || []), m.quoted?.sender].filter(Boolean)
  for (const t of new Set(targets)) {
    if (d[t]) {
      const mins = Math.floor((Date.now() - d[t].since) / 60000)
      await _sock.sendMessage(m.chat, { text: '✦ @' + t.split('@')[0] + ' está AFK hace ' + mins + ' min. Razón: ' + d[t].reason, mentions: [t] })
    }
  }
}
