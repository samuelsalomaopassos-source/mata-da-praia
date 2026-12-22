// A imagem do "Onde fica": um quadro do VT de drone (assets/videos/VT-MATA DA PRAIA.mp4, 4K), em 6:50,40: o rio
// junto da areia, os coqueiros, a faixa de restinga, a praia, o mar e o céu, de dia. Esse trecho do VT não aparece em
// nenhum outro lugar do site (o passeio termina na orla, em 6:49,51). Entrou em 21/12/2026 (noite), no lugar do quadro
// noturno do drone da praia (drone-bruto-praia-noite, 1:24), que o Samuel achou "horrível, qualidade péssima": era
// vídeo noturno de 8 bits, com ruído e a redução de ruído do próprio drone, e ainda aparecia ampliado na tela.
//
// Por que 6:50,40: em 6:50,0 ainda há a fusão com a tomada anterior, e a partir de 6:50,8 o telhado preto de uma
// barraca entra pela borda da direita. Os recortes deixam de fora a marca "GRUPO GUARATIBA" gravada no canto de cima, à
// direita (x de 3216 a 3660, y de 120 a 288 no 4K) e a ponta da barraca na borda da direita.
//   deitada (16:9): x de 0 a 3148, y de 0 a 1770: o horizonte e o céu ficam; sai o pé dos coqueiros e o lado direito
//                   da praia. O texto do computador fica à esquerda, sobre os coqueiros e as casas (escuros).
//   em pé (9:16):   x de 1100 a 2316, a altura toda: os coqueiros na borda da esquerda, o rio no meio, a restinga e a
//                   areia, e o mar com o céu no alto. O texto do celular fica embaixo, sobre os coqueiros e o rio.
// O VT é HD sem as marcas de cor (BT.709, faixa de TV): só se marca, como em videos.mjs, e o WebP sai com as mesmas
// cores. Um toque de nitidez depois da redução (o VT é comprimido e fica um pouco macio).
//
// Saída em public/img/fotos/: onde-praia-dia-16x9-{1024,1440,1920,2560}.webp e onde-praia-dia-9x16-{720,1080,1216}.webp.
// Se trocar o quadro ou os recortes, medir de novo o FOCO de src/modulos/onde.js e subir o ?v= do index.html.
// Uso (na pasta site/): node ferramentas/onde.mjs. Precisa só do ffmpeg (FFMPEG, se não estiver no PATH).
import { spawnSync } from 'node:child_process';
import { statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join } from 'node:path';

const aqui = dirname(fileURLToPath(import.meta.url));
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const VT = process.env.VT || resolve(aqui, '../../assets/videos/VT-MATA DA PRAIA.mp4');
const destino = resolve(aqui, '../public/img/fotos');
const TEMPO = 410.4; // 6:50,40
const COR = 'setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709';
const QUALIDADE = 78; // 84 dava 500 KB no de 2560 sem diferença visível (comparado lado a lado em 100%)

const SAIDAS = [
  { nome: 'onde-praia-dia-16x9', recorte: '3148:1770:0:0', larguras: [1024, 1440, 1920, 2560] },
  { nome: 'onde-praia-dia-9x16', recorte: '1216:2160:1100:0', larguras: [720, 1080, 1216] },
];

function ffmpeg(args) {
  const r = spawnSync(FFMPEG, ['-hide_banner', '-v', 'error', '-y', ...args], { stdio: 'inherit' });
  if (r.error || r.status !== 0) throw new Error(`o ffmpeg falhou (${r.error?.message || r.status})`);
}

for (const s of SAIDAS) {
  for (const w of s.larguras) {
    const arq = join(destino, `${s.nome}-${w}.webp`);
    // Busca exata (decodifica a partir do quadro-chave anterior, sem a aceleração da placa de vídeo, que errava o quadro).
    ffmpeg(['-hwaccel', 'none', '-ss', String(TEMPO), '-i', VT, '-frames:v', '1',
      '-vf', `${COR},crop=${s.recorte},scale=${w}:-2:flags=lanczos,unsharp=5:5:0.35:5:5:0,format=yuv420p`,
      '-c:v', 'libwebp', '-quality', String(QUALIDADE), '-compression_level', '6', '-preset', 'photo', arq]);
    console.log(`${s.nome}-${w}.webp  ${Math.round(statSync(arq).size / 1024)} KB`);
  }
}
