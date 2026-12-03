import { h, store, qrSvg, download, svg, toast } from '../lib.js';
import { icon } from '../icons.js';

const saved = store('qr', { text: '', label: '' });

export default {
  mount(root) {
    const s = saved.get();
    const text = h('textarea', { class: 'input', id: 'qt', value: s.text, placeholder: 'https://… oder beliebiger Text', style: { minHeight: '110px' } });
    const label = h('input', { class: 'input', id: 'ql', value: s.label, maxlength: 60, placeholder: 'Zum Beispiel: Padlet zur Stunde' });
    const out = h('div', { class: 'print-sheet', style: { display: 'grid', justifyItems: 'center', gap: '16px', minHeight: '520px', alignContent: 'center' } });
    let current = '';

    function draw() {
      saved.set({ text: text.value, label: label.value });
      const t = text.value.trim();
      if (!t) { current = ''; out.replaceChildren(h('div', { class: 'empty', style: { width: '100%' } }, 'Link oder Text eingeben, dann erscheint hier der Code.')); return; }
      try { current = qrSvg(t, { margin: 3 }); }
      catch { current = ''; out.replaceChildren(h('div', { class: 'empty' }, 'Der Text ist zu lang für einen QR-Code.')); return; }
      out.replaceChildren(h('div', { style: { width: 'min(420px, 100%)' } }, svg(current)),
        label.value.trim() ? h('div', { style: { fontSize: '24px', fontWeight: 600 } }, label.value.trim()) : null,
        h('div', { class: 'small muted', style: { wordBreak: 'break-all', textAlign: 'center', maxWidth: '520px' } }, t));
    }
    function png() {
      if (!current) return;
      const img = new Image();
      img.onload = () => {
        const size = 1024; const pad = label.value.trim() ? 110 : 0;
        const c = h('canvas', { width: size, height: size + pad });
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, size, size + pad);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, 0, 0, size, size);
        if (pad) { ctx.fillStyle = '#1d2320'; ctx.font = '600 52px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(label.value.trim(), size / 2, size + 62); }
        c.toBlob((b) => download('qr-code.png', b));
      };
      img.onerror = () => toast('Bild ließ sich nicht erzeugen.');
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(current);
    }
    text.oninput = draw; label.oninput = draw;

    root.append(h('div', { class: 'tool-layout' },
      h('div', { class: 'panel stack no-print' },
        h('h2', null, 'QR-Code erstellen'),
        h('div', { class: 'field' }, h('label', { for: 'qt' }, 'Link oder Text'), text),
        h('div', { class: 'field' }, h('label', { for: 'ql' }, 'Beschriftung (optional)'), label),
        h('div', { class: 'row' },
          h('button', { class: 'btn primary', onclick: png }, icon('download'), 'PNG'),
          h('button', { class: 'btn', onclick: () => current && download('qr-code.svg', current, 'image/svg+xml') }, icon('download'), 'SVG'),
          h('button', { class: 'btn', onclick: () => window.print() }, icon('print'), 'Drucken')),
        h('p', { class: 'small muted' }, 'Der Code entsteht in deinem Browser. Nichts davon geht an einen Server.')),
      out));
    draw();
  },
};
