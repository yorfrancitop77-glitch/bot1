import fetch from 'node-fetch';
import {
  prepareWAMessageMedia
} from '@whiskeysockets/baileys';
import fs from 'fs';
import axios from 'axios';
import moment from 'moment-timezone';
import { commands } from '../../core/system/comandos.ts';

export default {
  command: ['menn2'],
  category: 'info',
  run: async ({ sock, m, text, args, prefix }) => {
    try {
      const cmdsList = commands;

      const now = new Date();
      const colombianTime = new Date(now.toLocaleString('en-US', { timeZone: 'America/Havana' }));
      const tiempo = colombianTime.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).replace(/,/g, '');

      const tiempo2 = moment.tz('America/Havana').format('hh:mm A');
      const plugins = commands.length;

      const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
      const botSettings = await getSettings(botId);
      const botname  = botSettings.namebot  || '';
      const botname2 = botSettings.namebot2 || '';
      const banner   = botSettings.banner   || '';
      const owner    = botSettings.owner    || '';
      const canalId   = botSettings.id     || '';
      const canalName = botSettings.nameid || '';
      const link     = botSettings.link    || '';

      const userr      = await getUser();
      const totalUsers = Object.keys(userr).length || 0;

      let desar = 'Oculto';
      if (owner && !isNaN(Number(owner.replace(/@s\.whatsapp\.net$/, '')))) {
        const userData = await getUser(owner);
        desar = userData?.genre || 'Oculto';
      }

      const jam     = moment.tz('America/Havana').locale('id').format('HH:mm:ss');
      const ucapan  = jam < '05:00:00' ? 'Buen día'
        : jam < '11:00:00' ? 'Buen día'
        : jam < '15:00:00' ? 'Buenas tardes'
        : jam < '18:00:00' ? 'Buenas tardes'
        : jam < '19:00:00' ? 'Buenas tardes'
        : jam < '23:59:00' ? 'Buenas noches'
        : 'Buenas noches';

      let menu = `${ucapan} *${m.pushName || 'Sin nombre'}*\n`;
      menu += `Fecha: ${tiempo}, ${tiempo2}\n`;

      const categoryArg = args[0]?.toLowerCase();
      const categories: Record<string, any[]> = {};

      for (const command of cmdsList) {
        const category = command.category || 'otros';
        if (!categories[category]) categories[category] = [];
        categories[category].push(command);
      }

      if (categoryArg && !categories[categoryArg]) {
        return m.reply(
          `「✎」La categoría *${categoryArg}* no fue encontrada.\n\nCategorías disponibles:\n${Object.keys(categories).map(c => `「${c}」`).join('\n')}`
        );
      }

      for (const [category, cmds] of Object.entries(categories)) {
        if (categoryArg && category.toLowerCase() !== categoryArg) continue;
        const catName = category.charAt(0).toUpperCase() + category.slice(1);
        menu += `\n*${catName}*\n`;
        cmds.forEach(cmd => {
          const aliases = cmd.alias
            .map(a => `${prefix}${a.split(/[\/#!+.\-]+/).pop().toLowerCase()}`)
            .join(' › ');
          menu += `\n${aliases} ${cmd.uso ? `+ ${cmd.uso}` : ''}\n`;
          menu += `> ${cmd.desc}\n`;
        });
      }

      await sock.sendMessage(m.chat, { text: menu.trim() }, { quoted: m });

    } catch (e: any) {
      await m.reply(e?.message || String(e));
    }
  },
};