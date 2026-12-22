// Geometria da Prévia 1 (vista de cima do Mata da Praia) para o passeio de drone.
// Medido em 16/12/2026 sobre assets/renders/Prévia 1.jpg (1536 × 2752). Coordenadas normalizadas na P1:
// x de 0 a 1 da esquerda para a direita e y de 0 a 1 de cima para baixo, com 4 casas.
//
// A P1 é uma vista de cima praticamente ortogonal (tipo satélite): as quadras são paralelas, as ruas têm a mesma
// largura no alto e embaixo e a ilha da rotatória é redonda (27 px de raio nos dois sentidos). Por isso dá para
// girar a imagem (rumo) sem deformar nada.
// O mar não aparece na P1. A estrada asfaltada de acesso entra pela borda de baixo (x ≈ 0,62), sobe para a direita
// e encosta na rotatória (no canto de baixo, à direita); dali segue de terra até a borda direita (y ≈ 0,75).
// Contornos traçados na própria P1 (máscaras de cor e textura + medidas em recortes ampliados), não no mapa humanizado.

export const P1 = { largura: 1536, altura: 2752 }

export const AREAS = {
  // Guarita, prédio de apoio e rotatória. Na P1 aparece um só prédio, a sudoeste da rotatória, com uma cobertura clara
  // voltada para a pista de entrada; qual parte é a guarita com pergolado e qual é o prédio de apoio [A CONFIRMAR].
  // O contorno pega o anel da rotatória (borda de fora), o braço sul até a estrada de acesso e o prédio.
  portaria: {
    nome: 'Portaria',
    contornos: [
      [[0.7157, 0.8718], [0.7272, 0.8654], [0.7428, 0.8631], [0.7584, 0.8654], [0.7699, 0.8718], [0.7741, 0.8805], [0.7699, 0.8892], [0.7584, 0.8956], [0.7520, 0.9040], [0.7490, 0.9150], [0.7370, 0.9210], [0.7240, 0.9130], [0.7211, 0.9094], [0.7085, 0.9106], [0.7011, 0.8987], [0.7019, 0.8962], [0.7068, 0.8905], [0.7116, 0.8805]],
    ],
    centro: [0.7370, 0.8892],
    ancora: [0.7115, 0.9035], // no telhado do prédio da portaria
  },
  // Avenida dos ipês: o trecho asfaltado, do fim da rua de terra (cruzamento com a rua de cima da mata) até a rotatória.
  // É uma reta a 16,8° da vertical. Os ipês (rosa e brancos) ficam do lado leste do asfalto, encostados nele.
  // A ciclovia citada nos documentos não aparece como faixa separada na P1 (só o asfalto, os meios-fios e as calçadas).
  avenida: {
    nome: 'Avenida dos ipês',
    eixo: [[0.4484, 0.3720], [0.4906, 0.4500], [0.5446, 0.5500], [0.5987, 0.6500], [0.6527, 0.7500], [0.7052, 0.8400], [0.7145, 0.8620]], // meio do asfalto
    largura: 0.0176, // só o asfalto (27 px); com os ipês e as calçadas, a faixa do contorno tem 53 px (0,0345)
    contornos: [
      [[0.4387, 0.3720], [0.4808, 0.4500], [0.5240, 0.5300], [0.5673, 0.6100], [0.6105, 0.6900], [0.6537, 0.7700], [0.7035, 0.8620], [0.7380, 0.8620], [0.6882, 0.7700], [0.6450, 0.6900], [0.6018, 0.6100], [0.5585, 0.5300], [0.5153, 0.4500], [0.4732, 0.3720]],
    ],
    centro: [0.5809, 0.6171],
    ancora: [0.6257, 0.7000], // no asfalto, no meio do trecho que a parada mostra (a caixa da câmera)
  },
  // Lotes: um contorno por bloco de quadras (as ruas de dentro do bloco ficam dentro do contorno). Os blocos são
  // separados pela avenida, pela rua de cima da mata, pela rua diagonal R2 (abaixo da mata), pela rua que sai da
  // avenida para leste, pelo canal, pela mata e pelos lagos. A borda de fora segue a última rua ou o fundo dos lotes.
  lotes: {
    nome: 'Lotes',
    contornos: [
      // leste da avenida, da rua que sai para leste até a última rua antes da portaria
      [[0.6411, 0.3369], [0.6569, 0.3368], [0.6598, 0.3385], [0.6979, 0.4302], [0.7502, 0.4242], [0.8253, 0.4120], [0.8351, 0.4125], [0.8695, 0.4820], [0.9040, 0.5434], [0.9091, 0.5464], [0.9259, 0.5479], [0.9294, 0.5518], [0.9294, 0.5576], [0.9245, 0.5621], [0.9248, 0.5820], [0.9546, 0.6340], [0.9654, 0.6370], [0.9655, 0.6584], [0.9685, 0.6648], [0.9727, 0.6689], [1.0000, 0.6711], [0.9998, 0.7448], [0.9507, 0.7879], [0.9043, 0.8150], [0.8395, 0.8261], [0.7969, 0.8267], [0.7934, 0.8284], [0.7801, 0.8286], [0.7770, 0.8312], [0.7472, 0.8360], [0.7440, 0.8422], [0.7324, 0.8441], [0.7266, 0.8438], [0.7243, 0.8403], [0.4701, 0.3692], [0.4725, 0.3651]],
      // faixa oeste: da rua de cima da mata até o fundo, com a rua da esquerda (R3) e a coluna de lotes a oeste dela
      [[0.2322, 0.4067], [0.2395, 0.4074], [0.2400, 0.4296], [0.2609, 0.4354], [0.2520, 0.4405], [0.2522, 0.4599], [0.2826, 0.4629], [0.2467, 0.4781], [0.2454, 0.4993], [0.2719, 0.5332], [0.3060, 0.6108], [0.2987, 0.6112], [0.2668, 0.5589], [0.2570, 0.5608], [0.4000, 0.8207], [0.4303, 0.8935], [0.1276, 0.9419], [0.1277, 0.9336], [0.1563, 0.9303], [0.1569, 0.9102], [0.1237, 0.8459], [0.1038, 0.8429], [0.1032, 0.8381], [0.1136, 0.8221], [0.1237, 0.8256], [0.1717, 0.8226], [0.1816, 0.7860], [0.1608, 0.6632], [0.1380, 0.6374], [0.1341, 0.5382], [0.1217, 0.5091], [0.1296, 0.4786], [0.1185, 0.4626], [0.1308, 0.4451], [0.1314, 0.4222]],
      // entre a mata e a avenida, e ao sul da mata até o fundo (a rua diagonal R2 é o limite com a faixa oeste)
      [[0.4308, 0.3729], [0.4384, 0.3738], [0.6986, 0.8557], [0.6973, 0.8590], [0.6862, 0.8597], [0.6828, 0.8540], [0.6462, 0.8541], [0.4460, 0.8899], [0.4403, 0.8891], [0.4130, 0.8251], [0.3092, 0.6301], [0.3156, 0.6273], [0.3258, 0.6328], [0.3466, 0.6859], [0.3680, 0.6910], [0.4524, 0.6845], [0.4573, 0.6797], [0.4789, 0.6786], [0.4966, 0.6652], [0.4967, 0.6458], [0.4814, 0.6401], [0.4791, 0.6174], [0.4688, 0.6086], [0.4654, 0.5804], [0.4529, 0.5688], [0.4446, 0.5186], [0.4283, 0.5160], [0.4213, 0.5108], [0.4165, 0.4819], [0.4078, 0.4777], [0.3949, 0.4369], [0.3781, 0.4347], [0.3719, 0.4236], [0.3575, 0.4196], [0.3586, 0.3929], [0.3457, 0.3910], [0.3474, 0.3876]],
      // noroeste: entre a faixa de árvores do córrego e o canal, com a rua principal e as colunas dos dois lados dela
      [[0.2908, 0.0750], [0.3023, 0.0766], [0.3144, 0.0916], [0.4020, 0.2567], [0.4196, 0.2574], [0.4212, 0.2664], [0.4315, 0.2689], [0.4499, 0.3539], [0.4352, 0.3632], [0.3470, 0.3783], [0.3406, 0.3775], [0.3402, 0.3570], [0.3242, 0.3514], [0.3339, 0.3430], [0.3337, 0.3232], [0.2915, 0.3195], [0.2845, 0.2991], [0.2568, 0.2985], [0.2475, 0.2939], [0.2565, 0.2863], [0.2563, 0.2672], [0.2480, 0.2609], [0.2493, 0.2366], [0.2187, 0.2330], [0.2214, 0.2028], [0.2090, 0.1980], [0.2105, 0.1934], [0.2200, 0.1922], [0.2197, 0.1721], [0.1855, 0.1679], [0.1881, 0.1396], [0.1745, 0.1352], [0.1764, 0.1294], [0.2243, 0.1187], [0.2368, 0.1024], [0.2800, 0.0960], [0.2835, 0.0776]],
      // nordeste: a leste do canal, até a curva do canal (com a coluna de lotes da margem)
      [[0.5356, 0.0670], [0.5462, 0.0698], [0.5392, 0.0966], [0.5766, 0.1026], [0.5908, 0.1285], [0.5875, 0.1387], [0.6030, 0.1537], [0.6025, 0.1754], [0.6220, 0.1877], [0.6302, 0.2057], [0.6227, 0.2368], [0.6377, 0.2378], [0.6435, 0.2531], [0.6744, 0.2533], [0.6797, 0.2609], [0.6979, 0.2544], [0.6976, 0.2647], [0.6757, 0.2765], [0.5567, 0.2838], [0.5456, 0.2998], [0.5188, 0.2860], [0.5105, 0.2612], [0.4851, 0.2601], [0.4010, 0.0930], [0.4222, 0.0896], [0.4275, 0.0711]],
      // noroeste da esquerda: da rua de cima da mata até o alto, com a coluna a oeste da R3
      [[0.1339, 0.1647], [0.1483, 0.1654], [0.1496, 0.1736], [0.1406, 0.1777], [0.1407, 0.1965], [0.1548, 0.1989], [0.1607, 0.2130], [0.1703, 0.2149], [0.1746, 0.2405], [0.1859, 0.2454], [0.1868, 0.2664], [0.1944, 0.2720], [0.1982, 0.2895], [0.2166, 0.2955], [0.2111, 0.3284], [0.2190, 0.3323], [0.2453, 0.3864], [0.2540, 0.3877], [0.2572, 0.3928], [0.1289, 0.4132], [0.1249, 0.3925], [0.1068, 0.3819], [0.1146, 0.3172], [0.1009, 0.2329], [0.0716, 0.1781], [0.0812, 0.1689]],
      // faixa a leste do braço do canal que desce
      [[0.7576, 0.2377], [0.7745, 0.2385], [0.7802, 0.2426], [0.7871, 0.2576], [0.7853, 0.2681], [0.8004, 0.2796], [0.8166, 0.3073], [0.8272, 0.3345], [0.8466, 0.3643], [0.8472, 0.3711], [0.8428, 0.3748], [0.8307, 0.3757], [0.8208, 0.3737], [0.8096, 0.3439], [0.8001, 0.3408], [0.7967, 0.3359], [0.7833, 0.3343], [0.7743, 0.3298], [0.7549, 0.2981], [0.7519, 0.2831], [0.7461, 0.2809], [0.7392, 0.2731], [0.7387, 0.2567], [0.7084, 0.2554], [0.7093, 0.2483], [0.7130, 0.2461]],
    ],
    centro: [0.5031, 0.5467], // média dos blocos pela área (cai no bloco entre a mata e a avenida)
    ancora: [0.7496, 0.5924], // no meio do bloco leste, o maior
  },
  // Lagos: o canal sinuoso (com a ponte), o lago do alto à esquerda e o lago do canto de baixo à esquerda.
  // O canal começa onde termina a corredeira (a água branca no alto, que ficou de fora) e vai até o fim do braço que desce.
  // O lago de baixo inclui o canalzinho (com a passarela) e o laguinho com plantas aquáticas logo abaixo dele.
  // A ordem dos contornos é a mesma das partes.
  lagos: {
    nome: 'Lagos',
    contornos: [
      // canal
      [[0.3872, 0.1287], [0.4033, 0.1416], [0.4047, 0.1553], [0.4214, 0.1738], [0.4220, 0.1900], [0.4410, 0.2022], [0.4553, 0.2466], [0.4627, 0.2512], [0.4581, 0.2592], [0.4699, 0.2639], [0.4755, 0.2836], [0.4933, 0.2995], [0.5015, 0.3178], [0.5404, 0.3190], [0.5641, 0.3152], [0.5991, 0.3028], [0.6522, 0.2910], [0.6908, 0.2871], [0.7154, 0.2893], [0.7304, 0.3009], [0.7399, 0.3167], [0.7465, 0.3581], [0.7668, 0.3827], [0.7626, 0.3973], [0.7507, 0.3964], [0.7383, 0.3910], [0.7328, 0.3577], [0.6914, 0.3085], [0.5868, 0.3242], [0.5579, 0.3274], [0.5407, 0.3258], [0.5132, 0.3337], [0.5023, 0.3341], [0.4842, 0.3290], [0.4568, 0.2890], [0.4507, 0.2630], [0.4215, 0.2066], [0.3994, 0.1841], [0.3997, 0.1642], [0.3839, 0.1324]],
      // lago do alto
      [[0.1066, 0.0982], [0.1300, 0.0982], [0.1355, 0.1021], [0.1454, 0.1023], [0.1474, 0.1034], [0.1468, 0.1118], [0.1380, 0.1225], [0.1482, 0.1309], [0.1487, 0.1376], [0.1535, 0.1440], [0.1490, 0.1475], [0.1435, 0.1477], [0.1263, 0.1439], [0.1085, 0.1458], [0.0956, 0.1370], [0.0940, 0.1306], [0.1011, 0.1262], [0.1020, 0.1222], [0.0978, 0.1180], [0.0903, 0.1152], [0.0961, 0.1118], [0.0976, 0.1068]],
      // lago de baixo
      [[0.0994, 0.6636], [0.1149, 0.6637], [0.1320, 0.6705], [0.1191, 0.6781], [0.1165, 0.6820], [0.1191, 0.7039], [0.1243, 0.7112], [0.1181, 0.7171], [0.1178, 0.7249], [0.1243, 0.7336], [0.1394, 0.7449], [0.1432, 0.7751], [0.1406, 0.7936], [0.1474, 0.8044], [0.1484, 0.8118], [0.1415, 0.8184], [0.1280, 0.8229], [0.1233, 0.8211], [0.1224, 0.8150], [0.1161, 0.8137], [0.0990, 0.8423], [0.1002, 0.8456], [0.1164, 0.8558], [0.1397, 0.8995], [0.1513, 0.9137], [0.1524, 0.9256], [0.1452, 0.9308], [0.1389, 0.9287], [0.1279, 0.9072], [0.1078, 0.8846], [0.0924, 0.8539], [0.0942, 0.8367], [0.1071, 0.8214], [0.1097, 0.8127], [0.1042, 0.7947], [0.1048, 0.7707], [0.0942, 0.7566], [0.0924, 0.7406], [0.0957, 0.6919], [0.0918, 0.6708]],
    ],
    partes: {
      canal: { centro: [0.5032, 0.3275], ancora: [0.6000, 0.3120] }, // centro: no meio do comprimento do canal; âncora: no trecho largo, depois da curva
      alto: { centro: [0.1222, 0.1229], ancora: [0.1222, 0.1229] },
      baixo: { centro: [0.1175, 0.7830], ancora: [0.1120, 0.7650] },
    },
    centro: [0.5032, 0.3275], // os três ficam longe um do outro (a média cairia na mata), então o centro é o do canal
    ancora: [0.6000, 0.3120],
  },
  // Mata: a faixa de mata do meio (com o córrego) e a faixa de árvores de cima, que acompanha o córrego desde o lago do
  // alto até a rua de cima da mata. As matas de fora do loteamento (à esquerda, no alto e à direita) ficaram de fora.
  mata: {
    nome: 'Mata nativa',
    contornos: [
      // faixa do meio
      [[0.3320, 0.3890], [0.3407, 0.3898], [0.3474, 0.3952], [0.3497, 0.4095], [0.3647, 0.4345], [0.3749, 0.4430], [0.3916, 0.4497], [0.4012, 0.4610], [0.4030, 0.4844], [0.4216, 0.5140], [0.4356, 0.5279], [0.4532, 0.5733], [0.4655, 0.5875], [0.4692, 0.6016], [0.4619, 0.6168], [0.4876, 0.6675], [0.4771, 0.6784], [0.4588, 0.6783], [0.4414, 0.6824], [0.3730, 0.6890], [0.3564, 0.6845], [0.3453, 0.6765], [0.3424, 0.6613], [0.3194, 0.6175], [0.3085, 0.6065], [0.3040, 0.5861], [0.2868, 0.5663], [0.2728, 0.5316], [0.2573, 0.5108], [0.2689, 0.4956], [0.2599, 0.4739], [0.2668, 0.4698], [0.2855, 0.4671], [0.2897, 0.4622], [0.2610, 0.4143], [0.2599, 0.4045], [0.2679, 0.4003], [0.2961, 0.3975]],
      // faixa de cima, ao longo do córrego
      [[0.1347, 0.1520], [0.1693, 0.1519], [0.1757, 0.1545], [0.2008, 0.1961], [0.1988, 0.2095], [0.2236, 0.2419], [0.2321, 0.2640], [0.2457, 0.2771], [0.2461, 0.2951], [0.2563, 0.2999], [0.2698, 0.3251], [0.2829, 0.3262], [0.2956, 0.3223], [0.3040, 0.3249], [0.3181, 0.3508], [0.3271, 0.3599], [0.3320, 0.3765], [0.3300, 0.3800], [0.3199, 0.3839], [0.2975, 0.3859], [0.2895, 0.3920], [0.2633, 0.3923], [0.2562, 0.3882], [0.2452, 0.3643], [0.2374, 0.3570], [0.2282, 0.3345], [0.2187, 0.3231], [0.2155, 0.3060], [0.2204, 0.2956], [0.2106, 0.2905], [0.2041, 0.2655], [0.1916, 0.2528], [0.1894, 0.2461], [0.1800, 0.2389], [0.1669, 0.2001], [0.1553, 0.1866], [0.1481, 0.1586], [0.1431, 0.1552], [0.1347, 0.1541]],
    ],
    centro: [0.3359, 0.4920],
    ancora: [0.4000, 0.5200], // nas copas da faixa do meio
    corrego: [[0.1520, 0.1500], [0.1600, 0.1610], [0.1680, 0.1720], [0.1790, 0.1910], [0.1860, 0.2100], [0.1920, 0.2300], [0.2000, 0.2400], [0.2150, 0.2490], [0.2260, 0.2610], [0.2300, 0.2750], [0.2340, 0.2930], [0.2370, 0.3110], [0.2430, 0.3230], [0.2520, 0.3320], [0.2600, 0.3430], [0.2660, 0.3560], [0.2710, 0.3690], [0.2800, 0.3800], [0.2890, 0.3900], [0.2960, 0.4000], [0.3020, 0.4110], [0.3090, 0.4200], [0.3150, 0.4300], [0.3200, 0.4430], [0.3260, 0.4560], [0.3340, 0.4680], [0.3420, 0.4800], [0.3460, 0.4910], [0.3440, 0.5030], [0.3400, 0.5150], [0.3360, 0.5270], [0.3350, 0.5400], [0.3420, 0.5510], [0.3490, 0.5650], [0.3480, 0.5800], [0.3470, 0.6000], [0.3530, 0.6190], [0.3600, 0.6360], [0.3660, 0.6560], [0.3700, 0.6760], [0.3720, 0.6900]], // do lago do alto até a rua de baixo da mata
  },
}

// caixa = região que precisa caber na tela; rumo = graus para girar a imagem de modo que a direção do voo aponte para cima
// (0 = sem girar; positivo = horário). 16,8° deixa a avenida em pé. Na mata o drone já fez a volta e desce o córrego,
// por isso o rumo é 188,3 (o mesmo que -171,7).
export const CAMERA = {
  alto: { caixa: [0.0500, 0.0500, 1.0000, 0.9650], rumo: 0 }, // o condomínio inteiro, com a portaria (abertura e fim)
  portaria: { caixa: [0.6550, 0.8350, 0.8300, 0.9450], rumo: 16.8 }, // rotatória, prédio da portaria e o fim da avenida
  avenida: { caixa: [0.5300, 0.5900, 0.7500, 0.8500], rumo: 16.8 }, // a metade de baixo da avenida, com os ipês
  lotes: { caixa: [0.3600, 0.4000, 0.9400, 0.7200], rumo: 16.8 }, // as quadras dos dois lados da avenida
  // Os lagos: o lago do alto e o canal até a âncora (a ponta leste do canal e o lago de baixo ficam fora). A caixa justa e a
  // câmera menos inclinada fazem o lago do alto caber também no tablet deitado (1024x768 e 1133x744).
  lagos: { caixa: [0.0800, 0.0900, 0.6400, 0.3900], rumo: 15.5, inclinacao: 6 },
  // A faixa de mata do meio, com o córrego. Rumo 8,3 (era 188,3, com o sul em cima): a mesma caixa vista do outro lado,
  // perto do rumo dos lagos (15,5). Com 188,3, nas telas em que os lagos e a mata não caem os dois no rumo de 90° (o
  // celular, o tablet em pé, o notebook), o voo dos lagos para a mata girava quase meia volta (pedido do Samuel, 21/12).
  mata: { caixa: [0.2200, 0.3600, 0.5300, 0.7200], rumo: 8.3 },
}

// O caminho do drone: sai da rotatória, sobe a avenida, segue pelo canal (passa pela ponte), vira à esquerda pelo norte,
// contorna o lago do alto e desce pelo córrego, atravessando a mata até a rua de baixo dela. Depois disso a câmera sobe
// (CAMERA.alto) e sai pela portaria, como no plano do passeio.
// Sem uso desde 21/12 (noite): os voos pela rota foram reprovados pelo Samuel e voltou o voo direto (passeio.js).
export const ROTA = [[0.7428, 0.8805], [0.7145, 0.8620], [0.6797, 0.8000], [0.6257, 0.7000], [0.5716, 0.6000], [0.5176, 0.5000], [0.4744, 0.4200], [0.4463, 0.3680], [0.4630, 0.3100], [0.4550, 0.2620], [0.4370, 0.2300], [0.4170, 0.1900], [0.3970, 0.1500], [0.3830, 0.1220], [0.3300, 0.1080], [0.2700, 0.1020], [0.2100, 0.1060], [0.1600, 0.1120], [0.1250, 0.1200], [0.1080, 0.1350], [0.1160, 0.1530], [0.1400, 0.1630], [0.1650, 0.1750], [0.1820, 0.1980], [0.1920, 0.2280], [0.2120, 0.2480], [0.2290, 0.2700], [0.2360, 0.3050], [0.2550, 0.3350], [0.2710, 0.3670], [0.2920, 0.3950], [0.3100, 0.4250], [0.3280, 0.4580], [0.3430, 0.4900], [0.3390, 0.5300], [0.3480, 0.5700], [0.3490, 0.6100], [0.3620, 0.6450], [0.3720, 0.6900]]

// O mapa humanizado (6000 × 10666) é o mesmo projeto, mas não bate com a P1: o enquadramento é outro e o desenho
// também (o mapa não tem a rotatória, tem um lago comprido onde a P1 tem corredeira e canal estreito, desloca o lago de
// baixo e o laguinho, tem um triângulo laranja onde a P1 tem grama e uma rua a mais na ponta norte). A melhor afim com
// 8 pontos de controle (cruzamentos de ruas) ainda erra até 48 px (3% da largura): x' = 1,0259x + 0,0016y - 0,0004 e
// y' = -0,0151x + 1,0409y + 0,0197. Serve só para uma referência grosseira, não para contornos.
export const MAPA_PARA_P1 = null
