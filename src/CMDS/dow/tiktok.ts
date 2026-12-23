import fetch from 'node-fetch';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';

const SEGUNDOS_POR_FOTO = 3;

async function bajar(url: string, destino: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`No pude bajar: ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(destino, buf);
}

function correrFfmpeg(args: string[]) {
  return new Promise<void>((ok, fail) => {
    execFile('ffmpeg', args, (err, _out, stderr) => {
      if (err) {
        console.error('[ffmpeg error]', String(stderr).slice(-1500));
        fail(err);
      } else ok();
    });
  });
}

const FILTRO = 'scale=720:1280:force_original_aspect_ratio=decrease,pad=720:1280:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuv420p';

export default {
  command: ['tiktok', 'tt'],
  category: 'downloader',
  run: async ({ client, m, args }: any) => {

    if (!args.length || !args[0].includes('tiktok.com')) {
      return m.reply(`✎ Por favor, ingresa un enlace válido de TikTok.\n\nEjemplo: *!tiktok* https://vt.tiktok.com/...`);
    }

    const url = args[0];
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tt-'));

    try {
      const apiUrl = `https://www.tikwm.com/api/?url=${encodeURIComponent(url)}&hd=1`;
      const res = await fetch(apiUrl);
      if (!res.ok) throw new Error(`Error en el servidor: ${res.status}`);

      const json: any = await res.json();
      if (json.code !== 0 || !json.data) {
        return m.reply('⚠ No se pudo obtener el contenido. Verifica que el enlace sea público.');
      }

      const d = json.data;
      const caption = `*Tiktok Download*\n\n*Usuario:* ${d.author?.unique_id || 'Desconocido'}\n*Descripción:* ${d.title || 'Sin descripción'}`.trim();
      // Caso 1: slideshow de fotos con música
      if (Array.isArray(d.images) && d.images.length > 0) {
        const audio = path.join(tmp, 'audio.mp3');
        await bajar(d.music, audio);

        const clips: string[] = [];
        for (let i = 0; i < d.images.length; i++) {
          const foto = path.join(tmp, `img${i}.jpg`);
          const clip = path.join(tmp, `clip${i}.mp4`);
          await bajar(d.images[i], foto);
          await correrFfmpeg([
            '-y', '-loop', '1', '-framerate', '30', '-i', foto,
            '-t', String(SEGUNDOS_POR_FOTO),
                             '-vf', FILTRO,
                             '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p',
                             clip
          ]);
          clips.push(clip);
        }

        const lista = path.join(tmp, 'lista.txt');
        fs.writeFileSync(lista, clips.map(c => `file '${c}'`).join('\n'));
        const mudo = path.join(tmp, 'mudo.mp4');
        await correrFfmpeg([
          '-y', '-f', 'concat', '-safe', '0', '-i', lista,
          '-c', 'copy', mudo
        ]);

        const salida = path.join(tmp, 'final.mp4');
        await correrFfmpeg([
          '-y', '-stream_loop', '-1', '-i', mudo, '-i', audio,

          '-map', '0:v:0', '-map', '1:a:0',
          '-c:v', 'copy', '-c:a', 'aac',
          '-shortest', '-movflags', '+faststart',
          salida
        ]);

        await client.sendMessage(m.chat, {
          video: fs.readFileSync(salida),
                                 mimetype: 'video/mp4',
                                 caption
        }, { quoted: m });
        return;
      }

      // Caso 2: video normal
      const videoUrl = d.hdplay || d.play;
      if (videoUrl) {
        await client.sendMessage(m.chat, {
          video: { url: videoUrl },
          caption
        }, { quoted: m });
      } else {
        await m.reply('⚠ No se encontró un enlace de descarga de video.');
      }

    } catch (e) {
      console.error(e);
      await m.reply('⚠ El servicio de descarga no está disponible en este momento.');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
};
