/*
 * qr.js — Gerador de QR Code em JavaScript puro, sem dependências.
 *
 * Uso:
 *   <script src="qr.js"></script>
 *   <script>
 *     document.getElementById('qr').innerHTML =
 *       qrSvg('https://exemplo.com/alguma-coisa', 256);
 *   </script>
 *
 * qrSvg(text, size)
 *   text : string a codificar (modo Byte, UTF-8)
 *   size : largura/altura do SVG em px (padrão: 256)
 *   retorna: string com o SVG completo (fundo branco, módulos pretos,
 *            zona de silêncio de 4 módulos incluída)
 *
 * Correção de erro nível M, versões 1 a 10 escolhidas automaticamente
 * (a menor que couber). Capacidade máxima: 213 bytes em UTF-8
 * (versão 10-M). Texto vazio ou maior que o máximo lança Error.
 *
 * A máscara (0–7) é escolhida pela menor penalidade, conforme as
 * quatro regras de avaliação da especificação do QR Code.
 */
(function (global) {
  'use strict';

  // ------------------------------------------------------------------
  // Tabelas (nível de correção M, versões 1–10)
  // ------------------------------------------------------------------
  // Por versão: [codewords totais, codewords de EC por bloco,
  //              [[nº de blocos, codewords de dados por bloco], ...grupos]]
  var EC_TABLE_M = [
    null,
    [26, 10, [[1, 16]]],            // V1
    [44, 16, [[1, 28]]],            // V2
    [70, 26, [[1, 44]]],            // V3
    [100, 18, [[2, 32]]],           // V4
    [134, 24, [[2, 43]]],           // V5
    [172, 16, [[4, 27]]],           // V6
    [196, 18, [[4, 31]]],           // V7
    [242, 22, [[2, 38], [2, 39]]],  // V8
    [292, 22, [[3, 36], [2, 37]]],  // V9
    [346, 26, [[4, 43], [1, 44]]]   // V10
  ];

  // Centros dos padrões de alinhamento por versão.
  var ALIGNMENT_CENTERS = [
    null,
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50]
  ];

  // Bits de resto (remainder bits) por versão.
  var REMAINDER_BITS = [0, 0, 7, 7, 7, 7, 7, 0, 0, 0, 0];

  var MAX_VERSION = 10;

  function dataCodewords(version) {
    var groups = EC_TABLE_M[version][2], total = 0;
    for (var i = 0; i < groups.length; i++) total += groups[i][0] * groups[i][1];
    return total;
  }

  // ------------------------------------------------------------------
  // UTF-8 (manual, para não depender de TextEncoder)
  // ------------------------------------------------------------------
  function utf8Bytes(str) {
    var bytes = [];
    for (var i = 0; i < str.length; i++) {
      var cp = str.codePointAt(i);
      if (cp > 0xffff) i++; // par surrogate consumido
      if (cp < 0x80) {
        bytes.push(cp);
      } else if (cp < 0x800) {
        bytes.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
      } else if (cp < 0x10000) {
        bytes.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
      } else {
        bytes.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f),
                   0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
      }
    }
    return bytes;
  }

  // ------------------------------------------------------------------
  // Galois Field GF(256), polinômio primitivo 0x11d
  // ------------------------------------------------------------------
  var GF_EXP = new Array(512), GF_LOG = new Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (var j = 255; j < 512; j++) GF_EXP[j] = GF_EXP[j - 255];
  })();

  function gfMul(a, b) {
    return (a === 0 || b === 0) ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  // Polinômio gerador de Reed–Solomon de grau `degree`.
  function rsGenerator(degree) {
    var poly = [1];
    for (var i = 0; i < degree; i++) {
      var next = new Array(poly.length + 1).fill(0);
      for (var j = 0; j < poly.length; j++) {
        next[j] ^= gfMul(poly[j], GF_EXP[i]); // × α^i
        next[j + 1] ^= poly[j];               // × x
      }
      poly = next;
    }
    return poly; // coeficientes do menor para o maior grau; poly[degree] = 1
  }

  // Codewords de correção de erro de um bloco de dados.
  function rsErrorCorrection(data, ecLength) {
    var gen = rsGenerator(ecLength);
    var rem = new Array(ecLength).fill(0);
    for (var i = 0; i < data.length; i++) {
      var factor = data[i] ^ rem.shift();
      rem.push(0);
      if (factor !== 0) {
        for (var j = 0; j < ecLength; j++) {
          rem[j] ^= gfMul(gen[ecLength - 1 - j], factor);
        }
      }
    }
    return rem;
  }

  // ------------------------------------------------------------------
  // Fluxo de bits -> codewords de dados (com preenchimento)
  // ------------------------------------------------------------------
  function buildDataCodewords(bytes, version) {
    var capacityBits = dataCodewords(version) * 8;
    var bits = [];
    function push(value, length) {
      for (var i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
    }
    push(0x4, 4);                              // modo Byte: 0100
    push(bytes.length, version >= 10 ? 16 : 8); // contador de caracteres
    for (var i = 0; i < bytes.length; i++) push(bytes[i], 8);

    // Terminador (até 4 zeros) e alinhamento para byte.
    var terminator = Math.min(4, capacityBits - bits.length);
    for (var t = 0; t < terminator; t++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    var codewords = [];
    for (var b = 0; b < bits.length; b += 8) {
      var cw = 0;
      for (var k = 0; k < 8; k++) cw = (cw << 1) | bits[b + k];
      codewords.push(cw);
    }
    // Bytes de preenchimento alternados 0xEC, 0x11.
    var pad = [0xec, 0x11], p = 0;
    while (codewords.length < dataCodewords(version)) {
      codewords.push(pad[p++ % 2]);
    }
    return codewords;
  }

  // Divide em blocos, calcula a EC de cada um e intercala tudo.
  function interleaveWithEc(dataCw, version) {
    var ecPerBlock = EC_TABLE_M[version][1];
    var groups = EC_TABLE_M[version][2];
    var blocks = [], offset = 0, maxData = 0;
    for (var g = 0; g < groups.length; g++) {
      for (var n = 0; n < groups[g][0]; n++) {
        var len = groups[g][1];
        var data = dataCw.slice(offset, offset + len);
        offset += len;
        blocks.push({ data: data, ec: rsErrorCorrection(data, ecPerBlock) });
        if (len > maxData) maxData = len;
      }
    }
    var result = [];
    for (var i = 0; i < maxData; i++) {
      for (var b = 0; b < blocks.length; b++) {
        if (i < blocks[b].data.length) result.push(blocks[b].data[i]);
      }
    }
    for (var e = 0; e < ecPerBlock; e++) {
      for (var b2 = 0; b2 < blocks.length; b2++) result.push(blocks[b2].ec[e]);
    }
    return result;
  }

  // ------------------------------------------------------------------
  // Matriz de módulos
  // ------------------------------------------------------------------
  function buildMatrix(version, finalCodewords) {
    var size = version * 4 + 17;
    var modules = [], isFunction = [];
    for (var y = 0; y < size; y++) {
      modules.push(new Array(size).fill(false));
      isFunction.push(new Array(size).fill(false));
    }
    function setFn(x, y, dark) {
      if (x >= 0 && x < size && y >= 0 && y < size) {
        modules[y][x] = !!dark;
        isFunction[y][x] = true;
      }
    }

    // Padrões de temporização (timing).
    for (var i = 0; i < size; i++) {
      setFn(i, 6, i % 2 === 0);
      setFn(6, i, i % 2 === 0);
    }

    // Padrões de localização (finder) + separadores.
    function finder(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) {
        for (var dx = -4; dx <= 4; dx++) {
          var dist = Math.max(Math.abs(dx), Math.abs(dy));
          setFn(cx + dx, cy + dy, dist !== 2 && dist !== 4);
        }
      }
    }
    finder(3, 3);
    finder(size - 4, 3);
    finder(3, size - 4);

    // Padrões de alinhamento (exceto onde sobrepõem os finders).
    var centers = ALIGNMENT_CENTERS[version];
    for (var a = 0; a < centers.length; a++) {
      for (var b = 0; b < centers.length; b++) {
        var skip = (a === 0 && b === 0) ||
                   (a === 0 && b === centers.length - 1) ||
                   (a === centers.length - 1 && b === 0);
        if (skip) continue;
        for (var dy2 = -2; dy2 <= 2; dy2++) {
          for (var dx2 = -2; dx2 <= 2; dx2++) {
            setFn(centers[b] + dx2, centers[a] + dy2,
                  Math.max(Math.abs(dx2), Math.abs(dy2)) !== 1);
          }
        }
      }
    }

    // Reserva as áreas de informação de formato (preenchidas depois)
    // e o módulo escuro fixo.
    drawFormatBits(modules, isFunction, size, 0);
    setFn(8, size - 8, true); // dark module

    // Informação de versão (versões >= 7): BCH(18,6), gerador 0x1f25.
    if (version >= 7) {
      var rem = version;
      for (var v = 0; v < 12; v++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      var versionBits = (version << 12) | (rem & 0xfff);
      for (var bit = 0; bit < 18; bit++) {
        var dark = ((versionBits >>> bit) & 1) !== 0;
        setFn(size - 11 + (bit % 3), Math.floor(bit / 3), dark);
        setFn(Math.floor(bit / 3), size - 11 + (bit % 3), dark);
      }
    }

    // Posiciona os bits de dados em zigue-zague, de baixo para cima,
    // em pares de colunas da direita para a esquerda (pulando a coluna 6).
    var totalBits = finalCodewords.length * 8 + REMAINDER_BITS[version];
    var bitIndex = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        for (var j = 0; j < 2; j++) {
          var x = right - j;
          var upward = ((right + 1) & 2) === 0;
          var y = upward ? size - 1 - vert : vert;
          if (!isFunction[y][x]) {
            var bit = 0;
            if (bitIndex < finalCodewords.length * 8) {
              bit = (finalCodewords[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1;
            }
            modules[y][x] = bit === 1;
            bitIndex++;
          }
        }
      }
    }
    if (bitIndex !== totalBits) {
      throw new Error('qr.js: erro interno de posicionamento (' +
                      bitIndex + ' != ' + totalBits + ')');
    }
    return { modules: modules, isFunction: isFunction, size: size };
  }

  // Informação de formato: nível M = 00, BCH(15,5) gerador 0x537,
  // máscara XOR 0x5412.
  function drawFormatBits(modules, isFunction, size, mask) {
    var data = mask; // (ecBits << 3) | mask, com ecBits de M = 0b00
    var rem = data;
    for (var i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    var bits = ((data << 10) | (rem & 0x3ff)) ^ 0x5412;
    function set(x, y, dark) {
      modules[y][x] = !!dark;
      if (isFunction) isFunction[y][x] = true;
    }
    function bit(i) { return ((bits >>> i) & 1) !== 0; }
    // Primeira cópia (em volta do finder superior esquerdo).
    for (var a = 0; a <= 5; a++) set(8, a, bit(a));
    set(8, 7, bit(6));
    set(8, 8, bit(7));
    set(7, 8, bit(8));
    for (var b = 9; b < 15; b++) set(14 - b, 8, bit(b));
    // Segunda cópia (dividida entre os outros dois finders).
    for (var c = 0; c < 8; c++) set(size - 1 - c, 8, bit(c));
    for (var d = 8; d < 15; d++) set(8, size - 15 + d, bit(d));
    set(8, size - 8, true); // dark module
  }

  // ------------------------------------------------------------------
  // Máscaras e penalidades
  // ------------------------------------------------------------------
  function maskBit(mask, x, y) {
    switch (mask) {
      case 0: return (x + y) % 2 === 0;
      case 1: return y % 2 === 0;
      case 2: return x % 3 === 0;
      case 3: return (x + y) % 3 === 0;
      case 4: return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0;
      case 5: return ((x * y) % 2) + ((x * y) % 3) === 0;
      case 6: return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
      case 7: return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
    }
    return false;
  }

  function applyMask(matrix, mask) {
    var size = matrix.size;
    var out = matrix.modules.map(function (row) { return row.slice(); });
    for (var y = 0; y < size; y++) {
      for (var x = 0; x < size; x++) {
        if (!matrix.isFunction[y][x] && maskBit(mask, x, y)) out[y][x] = !out[y][x];
      }
    }
    drawFormatBits(out, null, size, mask);
    return out;
  }

  function penaltyScore(m) {
    var size = m.length, score = 0, x, y, run, dark;

    // Regra 1: sequências de 5+ módulos iguais em linhas e colunas.
    function runsPenalty(line) {
      var s = 0, len = 1;
      for (var i = 1; i <= line.length; i++) {
        if (i < line.length && line[i] === line[i - 1]) {
          len++;
        } else {
          if (len >= 5) s += 3 + (len - 5);
          len = 1;
        }
      }
      return s;
    }
    for (y = 0; y < size; y++) score += runsPenalty(m[y]);
    for (x = 0; x < size; x++) {
      var col = [];
      for (y = 0; y < size; y++) col.push(m[y][x]);
      score += runsPenalty(col);
    }

    // Regra 2: blocos 2x2 de módulos iguais.
    for (y = 0; y < size - 1; y++) {
      for (x = 0; x < size - 1; x++) {
        if (m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] &&
            m[y][x] === m[y + 1][x + 1]) score += 3;
      }
    }

    // Regra 3: padrão tipo finder (1011101) com 4 módulos claros
    // antes ou depois, em linhas e colunas.
    function finderLike(line) {
      var s = 0, str = line.map(function (v) { return v ? '1' : '0'; }).join('');
      var patterns = ['00001011101', '10111010000'];
      for (var p = 0; p < patterns.length; p++) {
        var idx = str.indexOf(patterns[p]);
        while (idx !== -1) {
          s += 40;
          idx = str.indexOf(patterns[p], idx + 1);
        }
      }
      return s;
    }
    for (y = 0; y < size; y++) score += finderLike(m[y]);
    for (x = 0; x < size; x++) {
      var col2 = [];
      for (y = 0; y < size; y++) col2.push(m[y][x]);
      score += finderLike(col2);
    }

    // Regra 4: proporção de módulos escuros afastada de 50%.
    dark = 0;
    for (y = 0; y < size; y++) {
      for (x = 0; x < size; x++) if (m[y][x]) dark++;
    }
    var total = size * size;
    var k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
    if (k > 0) score += k * 10;

    return score;
  }

  // ------------------------------------------------------------------
  // Codificação completa -> matriz final (boolean[][], true = escuro)
  // ------------------------------------------------------------------
  function encodeToMatrix(text) {
    var bytes = utf8Bytes(text);
    var version = 0;
    for (var v = 1; v <= MAX_VERSION; v++) {
      var needed = 4 + (v >= 10 ? 16 : 8) + bytes.length * 8;
      if (needed <= dataCodewords(v) * 8) { version = v; break; }
    }
    if (version === 0) {
      throw new Error('qr.js: texto longo demais (' + bytes.length +
        ' bytes em UTF-8; máximo 213 bytes na versão 10, correção M)');
    }
    var dataCw = buildDataCodewords(bytes, version);
    var finalCw = interleaveWithEc(dataCw, version);
    var matrix = buildMatrix(version, finalCw);

    var best = null, bestScore = Infinity;
    for (var mask = 0; mask < 8; mask++) {
      var candidate = applyMask(matrix, mask);
      var score = penaltyScore(candidate);
      if (score < bestScore) { bestScore = score; best = candidate; }
    }
    return { modules: best, version: version, size: matrix.size };
  }

  // ------------------------------------------------------------------
  // API pública
  // ------------------------------------------------------------------
  function qrSvg(text, size) {
    var str = (text === null || text === undefined) ? '' : String(text);
    if (str.length === 0) throw new Error('qr.js: texto vazio');
    var px = (typeof size === 'number' && isFinite(size) && size > 0)
      ? Math.round(size) : 256;
    var qr = encodeToMatrix(str);
    var quiet = 4;
    var dim = qr.size + quiet * 2;

    // Um único <path>, mesclando módulos escuros consecutivos por linha.
    var d = '';
    for (var y = 0; y < qr.size; y++) {
      var x = 0;
      while (x < qr.size) {
        if (!qr.modules[y][x]) { x++; continue; }
        var start = x;
        while (x < qr.size && qr.modules[y][x]) x++;
        var len = x - start;
        d += 'M' + (start + quiet) + ' ' + (y + quiet) +
             'h' + len + 'v1h' + (-len) + 'z';
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + px +
      '" height="' + px + '" viewBox="0 0 ' + dim + ' ' + dim +
      '" shape-rendering="crispEdges" role="img" aria-label="QR Code">' +
      '<rect width="' + dim + '" height="' + dim + '" fill="#fff"/>' +
      '<path d="' + d + '" fill="#000"/></svg>';
  }

  // Informações úteis para quem chama (não obrigatórias).
  qrSvg.maxBytes = 213;      // versão 10-M, modo Byte
  qrSvg.maxVersion = MAX_VERSION;
  qrSvg.errorCorrection = 'M';

  global.qrSvg = qrSvg;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = qrSvg;
  }
})(typeof window !== 'undefined' ? window : globalThis);
