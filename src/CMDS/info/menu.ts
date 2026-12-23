import { getDevice } from '@whiskeysockets/baileys';
import fs from 'fs';
import fetch from 'node-fetch';
import axios from 'axios';
import moment from 'moment-timezone';
import { commands } from '../../core/system/comandos.ts';

export default {
  command: ['allmenu', 'help', 'menu'],
  category: 'info',
  run: async ({ sock, m, args, command, text, prefix }) => {
    try {
      const now = new Date();
      const colombianTime = new Date(
        now.toLocaleString('en-US', { timeZone: 'America/Havana' })
      );
      const tiempo = colombianTime
        .toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
        .replace(/,/g, '');
      const tiempo2 = moment.tz('America/Havana').format('hh:mm A');
      const jam = moment.tz('America/Havana').locale('id').format('HH:mm:ss')
const ucapan = jam < '05:00:00' ? 'Buen día' : jam < '11:00:00' ? 'Buen día' : jam < '15:00:00' ? 'Buenas tardes' : jam < '18:00:00' ? 'Buenas tardes' : jam < '19:00:00' ? 'Buenas tardes' : jam < '23:59:00' ? 'Buenas noches' : 'Buenas noches';

      const botId = sock?.user?.id.split(':')[0] + '@s.whatsapp.net' || '';
      const botSettings = await getSettings(botId);
      const botname  = botSettings.namebot  || '';
      const botname2 = botSettings.namebot2 || '';
      const banner   = '/home/kamikaze/Megumin-Bot-MD/banner.png';
      const owner    = botSettings.owner    || '';
      const link     = botSettings.link     || '';
      const canalId   = botSettings.id      || '';
      const canalName = botSettings.nameid  || '';

      const isOficialBot = botId === global.sock.user.id.split(':')[0] + '@s.whatsapp.net';

      const botType = isOficialBot
        ? 'Owner'
        : 'Sub Bot';

      const userr  = await getUser();
      const users  = Object.keys(userr).length || 0;
      const time   = sock.uptime ? formatearMs(Date.now() - sock.uptime) : 'Desconocido';
      const device = getDevice(m.key.id);
      const own    = await getUser(owner);

      const categoriesSet = new Set<string>();
      commands.forEach(cmd => {
        if (cmd.category) categoriesSet.add(cmd.category.toLowerCase());
      });
      const uniqueCategories = Array.from(categoriesSet).sort();

      const sections = [{
        title: 'Տᥱᥣᥱᥴᥴі᥆ᥒᥲ ᥙᥒᥲ ᑕᥲ𝗍ᥱg᥆rі́ᥲ',
        rows: uniqueCategories.map(cat => ({
          header: `ᑕᥲ𝗍ᥱg᥆rі́ᥲ: ${cat.toUpperCase()}`,
          title: `ᐯᥱr ᥴ᥆mᥲᥒძ᥆s ძᥱ ${cat}`,
          description: `ᗰᥙᥱs𝗍rᥲ ᥣᥲ ᥣіs𝗍ᥲ ძᥱ ${cat}`,
          id: `${prefix}menn2 ${cat}`,
        })),
      }];
let menu = `${ucapan} *${m.pushName ? m.pushName : 'Sin nombre'}*\n`
        menu += `Fecha: ${tiempo}\n\n`
        menu += `*Categorías:* Descargas, Grupo, Info, Sticker\n\n`
        menu += `*VENTAS*\n• Ventas de números\n• Ventas de seguidores\n_Precios: consultar, varían según el momento._\n\n`
        menu += `*Owner:* Zazá\n*Contacto:* wa.me/584226465668\n\n`

        const buttonMessage: any = {
        caption: menu,
        footer: 'Zazabot',
        buttons: [{ text: 'Ver categorías', sections }],
        contextInfo: { mentionedJid: [m.sender] },
      };

      if (banner.endsWith('.mp4') || banner.endsWith('.gif') || banner.endsWith('.webm')) {
        buttonMessage.video = { url: banner };
        buttonMessage.gifPlayback = true;
      } else {
        buttonMessage.image = fs.readFileSync(banner);
      }

      await sock.sendMessage(m.chat, buttonMessage, { quoted: m });

    } catch (e: any) {
      await m.reply(e?.message || String(e));
    }
  },
};

function formatearMs(ms: number): string {
  const segundos = Math.floor(ms / 1000);
  const minutos  = Math.floor(segundos / 60);
  const horas    = Math.floor(minutos / 60);
  const dias     = Math.floor(horas / 24);
  return [
    dias && `${dias}d`,
    `${horas % 24}h`,
    `${minutos % 60}m`,
    `${segundos % 60}s`,
  ].filter(Boolean).join(' ');
}