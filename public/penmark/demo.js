// Penmark page: a short replay of a student writing, the way the extension shows it.
// Typing appears in bursts, a typo is fixed, and a pasted quotation arrives at once,
// underlined like pasted text in Penmark.
(() => {
  const root = document.querySelector('[data-pm-demo]');
  if (!root) return;
  const docEl = root.querySelector('[data-pm-doc]');
  const progress = root.querySelector('[data-pm-progress]');
  const marks = root.querySelector('[data-pm-marks]');
  const status = root.querySelector('[data-pm-status]');
  const typedEl = root.querySelector('[data-pm-typed]');
  const pastedEl = root.querySelector('[data-pm-pasted]');
  const deletedEl = root.querySelector('[data-pm-deleted]');
  const again = root.querySelector('[data-pm-replay]');

  const script = [
    ['type', 'Before the printing press, every book in Europe was copied by hand. '],
    ['wait', 14],
    ['type', 'A single Bible could take a scribe more than a yaer'],
    ['wait', 6],
    ['del', 4],
    ['type', 'year, so books were rare and expensive. '],
    ['wait', 22],
    ['type', 'As Elizabeth Eisenstein argued, print made it possible to '],
    ['wait', 18],
    ['paste', '“preserve” knowledge rather than slowly lose it with every copy.'],
    ['wait', 26],
    ['type', ' Errors could now be fixed in the next edition.']
  ];

  // Expand the script into single steps so the timeline knows its length.
  const steps = [];
  for (const [op, arg] of script) {
    if (op === 'type') {
      for (let i = 0; i < arg.length;) {
        const n = Math.min(arg.length - i, 1 + ((i * 7) % 3));
        steps.push({ op: 'type', s: arg.slice(i, i + n) });
        i += n;
      }
    } else if (op === 'del') {
      for (let i = 0; i < arg; i++) steps.push({ op: 'del' });
    } else if (op === 'wait') {
      for (let i = 0; i < arg; i++) steps.push({ op: 'wait' });
    } else steps.push({ op: 'paste', s: arg });
  }

  // Red ticks where pastes happen on the timeline.
  steps.forEach((st, i) => {
    if (st.op !== 'paste') return;
    const m = document.createElement('span');
    m.className = 'pm-mark';
    m.style.left = (i / steps.length * 100).toFixed(2) + '%';
    marks.appendChild(m);
  });

  let segs, pos, timer, typed, pasted, deleted, edits;

  function reset() {
    segs = []; pos = 0; typed = 0; pasted = 0; deleted = 0; edits = 0;
  }

  function apply(st) {
    if (st.op === 'type') {
      const last = segs[segs.length - 1];
      if (last && !last.pasted) last.text += st.s; else segs.push({ text: st.s, pasted: false });
      typed += st.s.length; edits++;
    } else if (st.op === 'paste') {
      segs.push({ text: st.s, pasted: true });
      pasted += st.s.length; edits++;
    } else if (st.op === 'del') {
      const last = segs[segs.length - 1];
      if (last) { last.text = last.text.slice(0, -1); if (!last.text) segs.pop(); }
      deleted++; edits++;
    }
  }

  function render(done) {
    docEl.textContent = '';
    for (const s of segs) {
      if (s.pasted) {
        const span = document.createElement('span');
        span.className = 'pm-paste';
        span.textContent = s.text;
        docEl.appendChild(span);
      } else docEl.appendChild(document.createTextNode(s.text));
    }
    if (!done) {
      const caret = document.createElement('span');
      caret.className = 'pm-caret';
      docEl.appendChild(caret);
    }
    progress.style.width = (pos / steps.length * 100).toFixed(2) + '%';
    status.textContent = `Edit ${edits}`;
    typedEl.textContent = typed;
    pastedEl.textContent = pasted;
    deletedEl.textContent = deleted;
  }

  function play() {
    clearInterval(timer);
    reset();
    render(false);
    timer = setInterval(() => {
      if (pos >= steps.length) { clearInterval(timer); render(true); return; }
      apply(steps[pos++]);
      render(false);
    }, 45);
  }

  function showFinal() {
    clearInterval(timer);
    reset();
    while (pos < steps.length) apply(steps[pos++]);
    render(true);
  }

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  again.addEventListener('click', () => (reduce.matches ? showFinal() : play()));

  showFinal();
  if (!reduce.matches && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { io.disconnect(); play(); }
    }, { threshold: 0.4 });
    io.observe(root);
  }
})();
