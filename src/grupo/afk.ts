import { loadAfk, saveAfk } from '../../core/afkdb.ts'

export default {
  command: ['afk'],
  category: 'grupo',
  run: async ({ sock, m, args }) => {
    const reason = args.join(' ').trim() || 'Sin razón'
    const d = loadAfk()
    d[m.sender] = { reason, since: Date.now() }
    saveAfk(d)
    await sock.reply(m.chat, '✦ @' + m.sender.split('@')[0] + ' ahora está AFK: ' + reason, m, { mentions: [m.sender] })
  }
}
