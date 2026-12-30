// Fabrication des fichiers Word (journal, passage long, fiche navette)

// Fichier Word minimal, fabriqué dans la page
const fabriqueZip = F_ => {
  const T = new TextEncoder(),
    crc = b => {
      let c = -1;
      for (const x of b) {
        c ^= x;
        for (let k = 8; k--;) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
      }
      return ~c >>> 0;
    },
    n = (v, l) =>
      Array.from(
        {
          length: l
        },
        (_, i) => (v >>> (8 * i)) & 255
      ),
    P_ = [],
    C_ = [];
  let o = 0,
    cl = 0;
  for (const [k, t] of F_) {
    const N = T.encode(k),
      B = T.encode(t),
      h = [
        ...n(20, 2),
        ...n(2048, 2),
        ...n(0, 2),
        ...n(0, 2),
        ...n(33, 2),
        ...n(crc(B), 4),
        ...n(B.length, 4),
        ...n(B.length, 4),
        ...n(N.length, 2),
        ...n(0, 2)
      ],
      L = new Uint8Array([80, 75, 3, 4, ...h, ...N]),
      D_ = new Uint8Array([80, 75, 1, 2, ...n(20, 2), ...h, ...n(0, 2), ...n(0, 2), ...n(0, 2), ...n(0, 4), ...n(o, 4), ...N]);
    P_.push(L, B);
    C_.push(D_);
    o += L.length + B.length;
    cl += D_.length;
  }
  return new Blob(
    [
      ...P_,
      ...C_,
      new Uint8Array([80, 75, 5, 6, 0, 0, 0, 0, ...n(F_.length, 2), ...n(F_.length, 2), ...n(cl, 4), ...n(o, 4), 0, 0])
    ],
    {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    }
  );
};

// Document Word d'un passage long du journal
const wordPassage = (e, p) => {
  const X = t =>
      t
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;'),
    R = (t, z, c, g) =>
      `<w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>${g ? '<w:b/>' : ''}<w:color w:val="${c}"/><w:sz w:val="${z}"/></w:rPr>${t
        .split('\n')
        .map(l => `<w:t xml:space="preserve">${X(l)}</w:t>`)
        .join('<w:br/>')}</w:r>`,
    Q = (t, z = 22, c = '15202D', g) =>
      `<w:p><w:pPr><w:spacing w:after="140" w:line="264" w:lineRule="auto"/></w:pPr>${R(t, z, c, g)}</w:p>`,
    W = 'http://schemas.openxmlformats.org/',
    O = `xmlns="${W}package/2006/`,
    H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  return fabriqueZip([
    [
      '[Content_Types].xml',
      `${H}<Types ${O}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`
    ],
    [
      '_rels/.rels',
      `${H}<Relationships ${O}relationships"><Relationship Id="rId1" Type="${W}officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`
    ],
    [
      'word/document.xml',
      `${H}<w:document xmlns:w="${W}wordprocessingml/2006/main"><w:body>${Q(p.t, 32, '262048')}${Q([e.nom, p.d && dateLongue(p.d), p.k].filter(Boolean).join(', '), 20, '4A5563')}${p.p ? Q('Présents : ' + p.p, 20, '4A5563') : ''}${p.r
        .trim()
        .split(/\n\s*\n/)
        .map(t => Q(t.trim()))
        .join(
          ''
        )}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1250" w:right="1250" w:bottom="1250" w:left="1250" w:header="700" w:footer="700" w:gutter="0"/></w:sectPr></w:body></w:document>`
    ]
  ]);
};

// Document Word d'une fiche navette envoyée
const wordNavette = (objet, mot, pv) => {
  const X = t =>
      t
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;'),
    R = (t, z = 19, c = '15202D', g) =>
      `<w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>${g ? '<w:b/>' : ''}<w:color w:val="${c}"/><w:sz w:val="${z}"/></w:rPr>${t
        .split('\n')
        .map(l => `<w:t xml:space="preserve">${X(l)}</w:t>`)
        .join('<w:br/>')}</w:r>`,
    Q = (x, a = 60) => `<w:p><w:pPr><w:spacing w:before="0" w:after="${a}"/></w:pPr>${x}</w:p>`;
  // un nœud de la fiche : suites de texte, gras gardé, retours à la ligne gardés, hexagones retirés
  const suite = n => {
      let o = '';
      const go = (q, g) => {
        if (q.nodeType == 3) {
          const t = q.data.replace(/[\s\u00a0]+/g, ' ');
          if (t) o += R(t, q.parentElement.style.fontSize == '14pt' ? 28 : 19, '15202D', g);
          return;
        }
        if (q.nodeType != 1 || q.matches('.z,svg,.nc')) return;
        if (q.tagName == 'BR') {
          o += '<w:r><w:br/></w:r>';
          return;
        }
        for (const c of q.childNodes) go(c, g || q.tagName == 'B');
        if (['P', 'DIV'].includes(q.tagName) && q.nextSibling) o += '<w:r><w:br/></w:r>';
      };
      go(n, false);
      return o;
    },
    bd = c =>
      ['top', 'left', 'bottom', 'right', 'insideH']
        .map(k => `<w:${k} w:val="single" w:sz="4" w:space="0" w:color="${k == 'insideH' ? 'DFE5EC' : c}"/>`)
        .join(''),
    lignes = t => [...t.querySelectorAll('tr')].filter(q => q.closest('table') == t),
    bloc = b => {
      const c = (b.style.getPropertyValue('--c') || '#3B4868').trim().replace('#', '').toUpperCase(),
        t = b.querySelector('table');
      if (!t) return '';
      const L = lignes(t)
        .filter(q => !q.matches('.vd'))
        .map(q => [...q.cells])
        .filter(q => q.some(x => x.innerText.trim()));
      if (!L.length) return '';
      const W = 9900,
        [w1, w2] = b.matches('.hd0') ? [5700, 4200] : [2600, 7300],
        cel = (x, w, sp, f) =>
          `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${sp > 1 ? `<w:gridSpan w:val="${sp}"/>` : ''}${f ? `<w:shd w:val="clear" w:color="auto" w:fill="${f}"/>` : ''}</w:tcPr>${x}</w:tc>`,
        corps = x => {
          const z = [...x.querySelectorAll('table')].find(q => q.parentElement.closest('table') == x.closest('table'));
          return z
            ? lignes(z)
                .map(q =>
                  Q(
                    [...q.cells]
                      .filter(k => k.innerText.trim())
                      .map(k => {
                        const t = k.innerText.replace(/\s+/g, ' ').trim();
                        return R(t, 19, '15202D', !t.startsWith('✓') && !!k.querySelector('b'));
                      })
                      .join(R('   ·   ', 19, '5D6977'))
                  )
                )
                .join('')
            : Q(suite(x));
        };
      return `<w:tbl><w:tblPr><w:tblW w:w="${W}" w:type="dxa"/><w:tblBorders>${bd(c)}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="50" w:type="dxa"/><w:left w:w="140" w:type="dxa"/><w:bottom w:w="20" w:type="dxa"/><w:right w:w="140" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="${w1}"/><w:gridCol w:w="${w2}"/></w:tblGrid>${L.map(
        (q, i) => {
          const h = q[0].querySelector('[data-h]') && !i;
          return `<w:tr><w:trPr><w:cantSplit/></w:trPr>${q.length == 2 ? cel(corps(q[0]), w1, 1) + cel(corps(q[1]), w2, 1) : cel(h && !q[0].querySelector('table') && q.length == 1 ? Q(R(q[0].innerText.replace(/\s+/g, ' ').trim(), 21, c, true)) : q.map(corps).join(''), W, 2, h ? 'F4F6F9' : '')}</w:tr>`;
        }
      ).join('')}</w:tbl><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="140" w:lineRule="exact"/></w:pPr></w:p>`;
    };
  const W = 'http://schemas.openxmlformats.org/',
    O = `xmlns="${W}package/2006/`,
    H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    hd = pv.querySelector('.hd0');
  return fabriqueZip([
    [
      '[Content_Types].xml',
      `${H}<Types ${O}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`
    ],
    [
      '_rels/.rels',
      `${H}<Relationships ${O}relationships"><Relationship Id="rId1" Type="${W}officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`
    ],
    [
      'word/document.xml',
      `${H}<w:document xmlns:w="${W}wordprocessingml/2006/main"><w:body>${Q(R('Objet : ' + objet, 20, '4A5563'), 120)}${
        mot.trim()
          ? mot
              .trim()
              .split(/\n\s*\n/)
              .map(t => Q(R(t.trim(), 22), 140))
              .join('') + Q('', 60)
          : ''
      }${[...pv.querySelectorAll('.hd0,.bl')]
        .filter(b => !b.matches('.vd') && !b.parentElement.closest('.bl'))
        .map(bloc)
        .join(
          ''
        )}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1000" w:right="1000" w:bottom="1000" w:left="1000" w:header="600" w:footer="600" w:gutter="0"/></w:sectPr></w:body></w:document>`
    ]
  ]);
};

// Document Word du journal entier
const wordJournal = (e, f) => {
  const X = t =>
      String(t)
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;'),
    Q = (t, z = 21, c = '15202D', o = {}) =>
      `<w:p><w:pPr>${o.k ? '<w:keepNext/>' : ''}<w:spacing w:before="${o.b || 0}" w:after="${o.a ?? 100}"/>${o.r ? '<w:jc w:val="right"/>' : ''}</w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>${o.i ? '<w:i/>' : ''}<w:color w:val="${c}"/><w:sz w:val="${z}"/></w:rPr>${String(
        t
      )
        .split('\n')
        .map(l => `<w:t xml:space="preserve">${X(l)}</w:t>`)
        .join('<w:br/>')}</w:r></w:p>`,
    W = 'http://schemas.openxmlformats.org/',
    O = `xmlns="${W}package/2006/`,
    H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    G = '4A5563';
  const corps = f.sv
    .slice()
    .reverse()
    .map(
      p =>
        Q(p.d ? dateLongue(p.d) : 'Sans date', 26, '262048', {
          b: 300,
          a: 20,
          k: 1
        }) +
        Q([p.k, p.t].filter(Boolean).join(' : '), 20, G, {
          a: p.p || p.h ? 0 : 80,
          k: 1
        }) +
        (p.p || p.h
          ? Q([p.p && 'Présents : ' + p.p, p.h && 'Durée : ' + dureeTexte(p.h)].filter(Boolean).join(', '), 20, G, {
              a: 80
            })
          : '') +
        (p.r
          ? p.r
              .trim()
              .split(/\n\s*\n/)
              .map(t => Q(t.trim()))
              .join('')
          : '') +
        (p.a
          ? Q(signature(p), 19, G, {
              r: 1,
              i: 1
            })
          : '')
    )
    .join('');
  return fabriqueZip([
    [
      '[Content_Types].xml',
      `${H}<Types ${O}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`
    ],
    [
      '_rels/.rels',
      `${H}<Relationships ${O}relationships"><Relationship Id="rId1" Type="${W}officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`
    ],
    [
      'word/document.xml',
      `${H}<w:document xmlns:w="${W}wordprocessingml/2006/main"><w:body>${Q("Journal de l'accompagnement", 36, '262048', {
        a: 20
      })}${Q([e.nom, e.commune].filter(Boolean).join(', '), 24, '15202D', {
        a: 20
      })}${Q(
        "Réservé à la FEMAS. Copie de l'appli du " +
          dateCourte(aujourdhui) +
          ' : une modification faite ici serait remplacée au prochain passage.',
        18,
        G,
        {
          a: 160
        }
      )}${corps}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1250" w:right="1250" w:bottom="1250" w:left="1250" w:header="700" w:footer="700" w:gutter="0"/></w:sectPr></w:body></w:document>`
    ]
  ]);
};
