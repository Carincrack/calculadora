/* ═══════════════════════════════════════════════════════════════
   NeoCalc — script.js
   Modules: Calculator Engine | Unit Converter | History | Settings | UI
   ═══════════════════════════════════════════════════════════════ */

'use strict';

// ─────────────────────────────────────────────────────────────────
// 1. STATE
// ─────────────────────────────────────────────────────────────────
const state = {
  calc: {
    current:    '0',
    prev:       '',
    operator:   null,
    expression: '',
    memory:     0,
    hasMemory:  false,
    justCalc:   false,
    angleDeg:   false,
    decPlaces:  'auto',
  },
  conv: {
    category: 'length',
    fromUnit: null,
    toUnit:   null,
  },
  settings: {
    sound:   true,
    haptic:  true,
    theme:   'dark',
  },
  history: [], // [{expr, result, ts}]
};

// ─────────────────────────────────────────────────────────────────
// 2. DOM REFERENCES
// ─────────────────────────────────────────────────────────────────
const $ = id => document.getElementById(id);
const $$ = sel => document.querySelectorAll(sel);

const dom = {
  displayMain:  $('displayMain'),
  displayExpr:  $('displayExpr'),
  memTag:       $('memTag'),
  angleMode:    $('angleMode'),
  angleModeBtn: $('angleModeBtn'),
  sciPanel:     $('sciPanel'),
  historyList:  $('historyList'),
  histCount:    $('histCount'),
  themeToggle:  $('themeToggle'),
  settingsThemeToggle: $('settingsThemeToggle'),
  soundToggle:  $('soundToggle'),
  hapticToggle: $('hapticToggle'),
  sidebarToggle: $('sidebarToggle'),
  sidebar:      document.querySelector('.sidebar'),
  viewLabel:    $('viewLabel'),
  modeStrip:    document.querySelector('.mode-strip'),
  modeIndicator: document.querySelector('.mode-indicator'),
  convFrom:     $('convFrom'),
  convTo:       $('convTo'),
  convFromUnit: $('convFromUnit'),
  convToUnit:   $('convToUnit'),
  convSwap:     $('convSwap'),
  convTitle:    $('convTitle'),
  convFormula:  $('convFormula'),
  convTable:    $('convTable'),
  clearHistory: $('clearHistory'),
};

// ─────────────────────────────────────────────────────────────────
// 3. UNIT CONVERTER DATA
// ─────────────────────────────────────────────────────────────────
const UNITS = {
  length: {
    title: 'Length Converter',
    units: [
      { id: 'm',   label: 'Meter',      toBase: 1 },
      { id: 'km',  label: 'Kilometer',  toBase: 1000 },
      { id: 'cm',  label: 'Centimeter', toBase: .01 },
      { id: 'mm',  label: 'Millimeter', toBase: .001 },
      { id: 'in',  label: 'Inch',       toBase: .0254 },
      { id: 'ft',  label: 'Foot',       toBase: .3048 },
      { id: 'yd',  label: 'Yard',       toBase: .9144 },
      { id: 'mi',  label: 'Mile',       toBase: 1609.344 },
      { id: 'nmi', label: 'Nautical Mi',toBase: 1852 },
    ]
  },
  weight: {
    title: 'Weight Converter',
    units: [
      { id: 'kg',  label: 'Kilogram',  toBase: 1 },
      { id: 'g',   label: 'Gram',      toBase: .001 },
      { id: 'mg',  label: 'Milligram', toBase: 1e-6 },
      { id: 'lb',  label: 'Pound',     toBase: .453592 },
      { id: 'oz',  label: 'Ounce',     toBase: .0283495 },
      { id: 't',   label: 'Metric Ton',toBase: 1000 },
      { id: 'st',  label: 'Stone',     toBase: 6.35029 },
    ]
  },
  temperature: {
    title: 'Temperature Converter',
    units: [
      { id: 'C', label: '°Celsius' },
      { id: 'F', label: '°Fahrenheit' },
      { id: 'K', label: 'Kelvin' },
    ],
    convert: (val, from, to) => {
      // Convert to Celsius first
      let c;
      if (from === 'C') c = val;
      else if (from === 'F') c = (val - 32) * 5/9;
      else c = val - 273.15;
      // Then from Celsius to target
      if (to === 'C') return c;
      if (to === 'F') return c * 9/5 + 32;
      return c + 273.15;
    }
  },
  speed: {
    title: 'Speed Converter',
    units: [
      { id: 'ms',   label: 'm/s',   toBase: 1 },
      { id: 'kmh',  label: 'km/h',  toBase: 1/3.6 },
      { id: 'mph',  label: 'mph',   toBase: .44704 },
      { id: 'kn',   label: 'Knot',  toBase: .514444 },
      { id: 'mach', label: 'Mach',  toBase: 343 },
      { id: 'fts',  label: 'ft/s',  toBase: .3048 },
    ]
  },
  storage: {
    title: 'Storage Converter',
    units: [
      { id: 'B',   label: 'Byte',      toBase: 1 },
      { id: 'KB',  label: 'Kilobyte',  toBase: 1024 },
      { id: 'MB',  label: 'Megabyte',  toBase: 1024**2 },
      { id: 'GB',  label: 'Gigabyte',  toBase: 1024**3 },
      { id: 'TB',  label: 'Terabyte',  toBase: 1024**4 },
      { id: 'PB',  label: 'Petabyte',  toBase: 1024**5 },
    ]
  },
  time: {
    title: 'Time Converter',
    units: [
      { id: 'ms',  label: 'Millisecond', toBase: .001 },
      { id: 's',   label: 'Second',      toBase: 1 },
      { id: 'min', label: 'Minute',      toBase: 60 },
      { id: 'h',   label: 'Hour',        toBase: 3600 },
      { id: 'd',   label: 'Day',         toBase: 86400 },
      { id: 'wk',  label: 'Week',        toBase: 604800 },
      { id: 'mo',  label: 'Month (avg)', toBase: 2629800 },
      { id: 'yr',  label: 'Year',        toBase: 31557600 },
    ]
  },
  energy: {
    title: 'Energy Converter',
    units: [
      { id: 'J',    label: 'Joule',    toBase: 1 },
      { id: 'kJ',   label: 'Kilojoule',toBase: 1000 },
      { id: 'cal',  label: 'Calorie',  toBase: 4.184 },
      { id: 'kcal', label: 'Kilocalorie', toBase: 4184 },
      { id: 'Wh',   label: 'Watt-hour',toBase: 3600 },
      { id: 'kWh',  label: 'kWh',      toBase: 3.6e6 },
      { id: 'eV',   label: 'Electronvolt', toBase: 1.602e-19 },
      { id: 'BTU',  label: 'BTU',      toBase: 1055.06 },
    ]
  }
};

// ─────────────────────────────────────────────────────────────────
// 4. AUDIO ENGINE (subtle click sounds)
// ─────────────────────────────────────────────────────────────────
const AudioEngine = (() => {
  let ctx = null;
  const init = () => {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  };

  const playClick = (freq = 800, dur = 0.04, vol = 0.06) => {
    if (!state.settings.sound) return;
    try {
      init();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * .5, ctx.currentTime + dur);
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + dur);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + dur);
    } catch(e) {}
  };

  return {
    num:    () => playClick(900, 0.035, 0.05),
    op:     () => playClick(1100, 0.04, 0.06),
    eq:     () => playClick(1300, 0.08, 0.07),
    clear:  () => playClick(600, 0.06, 0.05),
    error:  () => playClick(300, 0.15, 0.06),
  };
})();

// ─────────────────────────────────────────────────────────────────
// 5. CALCULATOR ENGINE
// ─────────────────────────────────────────────────────────────────
const Calc = {

  updateDisplay(animate = false) {
    const { current, expression } = state.calc;
    dom.displayMain.textContent = this.formatNumber(current);
    dom.displayExpr.textContent = expression || '\u00a0';
    dom.memTag.style.opacity = state.calc.hasMemory ? '1' : '0';
    dom.angleMode.textContent = state.calc.angleDeg ? 'DEG' : 'RAD';
    if (dom.angleModeBtn) dom.angleModeBtn.textContent = state.calc.angleDeg ? 'DEG' : 'RAD';

    if (animate) {
      dom.displayMain.classList.remove('pop');
      void dom.displayMain.offsetWidth; // reflow
      dom.displayMain.classList.add('pop');
    }
  },

  formatNumber(val) {
    if (val === 'Error') return 'Error';
    const n = parseFloat(val);
    if (isNaN(n)) return val;

    // Handle very large / small numbers
    if (Math.abs(n) > 1e15 || (Math.abs(n) < 1e-8 && n !== 0)) {
      return n.toExponential(4);
    }

    const { decPlaces } = state.calc;
    if (decPlaces === 'auto') {
      // Smart formatting: no trailing zeros
      const formatted = parseFloat(n.toPrecision(10)).toString();
      return formatted;
    }
    return n.toFixed(parseInt(decPlaces));
  },

  inputDigit(d) {
    if (state.calc.justCalc) {
      state.calc.current = d;
      state.calc.expression = '';
      state.calc.justCalc = false;
    } else {
      if (state.calc.current === '0' && d !== '.') {
        state.calc.current = d;
      } else if (d === '.' && state.calc.current.includes('.')) {
        return;
      } else {
        if (state.calc.current.length < 18) {
          state.calc.current += d;
        }
      }
    }
    AudioEngine.num();
    this.updateDisplay();
  },

  inputOperator(op) {
    const cur = parseFloat(state.calc.current);
    if (state.calc.operator && !state.calc.justCalc) {
      // Chain operations
      const result = this.compute(parseFloat(state.calc.prev), cur, state.calc.operator);
      state.calc.current = String(result);
      state.calc.prev = String(result);
      state.calc.expression = `${this.formatNumber(String(result))} ${op}`;
    } else {
      state.calc.prev = state.calc.current;
      state.calc.expression = `${this.formatNumber(state.calc.current)} ${op}`;
    }
    state.calc.operator = op;
    state.calc.justCalc = false;
    AudioEngine.op();
    this.updateDisplay();
  },

  compute(a, b, op) {
    switch(op) {
      case '+':  return a + b;
      case '−':  return a - b;
      case '×':  return a * b;
      case '÷':  return b === 0 ? 'Error' : a / b;
      default:   return b;
    }
  },

  equals() {
    if (!state.calc.operator) return;
    const a = parseFloat(state.calc.prev);
    const b = parseFloat(state.calc.current);
    const expr = `${state.calc.expression} ${this.formatNumber(state.calc.current)}`;
    const result = this.compute(a, b, state.calc.operator);

    // Add to history
    if (result !== 'Error') {
      this.addHistory(expr + ' =', String(result));
    }

    state.calc.expression = expr + ' =';
    state.calc.current = result === 'Error' ? 'Error' : String(result);
    state.calc.operator = null;
    state.calc.justCalc = true;
    AudioEngine.eq();
    this.updateDisplay(true);
  },

  clear() {
    state.calc.current = '0';
    state.calc.prev = '';
    state.calc.operator = null;
    state.calc.expression = '';
    state.calc.justCalc = false;
    AudioEngine.clear();
    this.updateDisplay();
  },

  toggleSign() {
    if (state.calc.current !== '0' && state.calc.current !== 'Error') {
      state.calc.current = state.calc.current.startsWith('-')
        ? state.calc.current.slice(1)
        : '-' + state.calc.current;
      this.updateDisplay();
    }
  },

  percent() {
    const n = parseFloat(state.calc.current);
    if (state.calc.prev && state.calc.operator) {
      state.calc.current = String((parseFloat(state.calc.prev) * n) / 100);
    } else {
      state.calc.current = String(n / 100);
    }
    this.updateDisplay();
  },

  // ── Scientific Functions ──────────────────────────────────────
  sci(action) {
    const n = parseFloat(state.calc.current);
    const toRad = x => state.calc.angleDeg ? x * Math.PI / 180 : x;
    let result;

    switch(action) {
      case 'sin':       result = Math.sin(toRad(n)); break;
      case 'cos':       result = Math.cos(toRad(n)); break;
      case 'tan':       result = Math.tan(toRad(n)); break;
      case 'log':       result = n > 0 ? Math.log10(n) : 'Error'; break;
      case 'ln':        result = n > 0 ? Math.log(n)   : 'Error'; break;
      case 'pi':        result = Math.PI; break;
      case 'e':         result = Math.E;  break;
      case 'pow2':      result = n * n;   break;
      case 'sqrt':      result = n >= 0 ? Math.sqrt(n) : 'Error'; break;
      case 'cbrt':      result = Math.cbrt(n); break;
      case 'inv':       result = n !== 0 ? 1 / n : 'Error'; break;
      case 'abs':       result = Math.abs(n); break;
      case 'factorial': result = this.factorial(Math.round(n)); break;
      case 'powN':
        // Set up x^n operation
        state.calc.prev = state.calc.current;
        state.calc.operator = '^';
        state.calc.expression = `${this.formatNumber(state.calc.current)} ^`;
        state.calc.justCalc = false;
        this.updateDisplay();
        return;
      default: return;
    }

    if (result === 'Error') {
      state.calc.current = 'Error';
      AudioEngine.error();
    } else {
      const expr = `${action}(${this.formatNumber(state.calc.current)})`;
      state.calc.expression = expr + ' =';
      state.calc.current = String(parseFloat(result.toPrecision(10)));
    }
    state.calc.justCalc = true;
    AudioEngine.eq();
    this.updateDisplay(true);
  },

  factorial(n) {
    if (n < 0 || n > 170) return 'Error';
    if (n === 0 || n === 1) return 1;
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  },

  // ── Memory ───────────────────────────────────────────────────
  memory(action) {
    const n = parseFloat(state.calc.current);
    switch(action) {
      case 'mc':
        state.calc.memory = 0;
        state.calc.hasMemory = false;
        break;
      case 'mr':
        if (state.calc.hasMemory) {
          state.calc.current = String(state.calc.memory);
          state.calc.justCalc = false;
        }
        break;
      case 'm-plus':
        state.calc.memory += n;
        state.calc.hasMemory = true;
        break;
      case 'm-minus':
        state.calc.memory -= n;
        state.calc.hasMemory = (state.calc.memory !== 0);
        break;
    }
    AudioEngine.op();
    this.updateDisplay();
  },

  toggleAngle() {
    state.calc.angleDeg = !state.calc.angleDeg;
    this.updateDisplay();
  },

  // ── History ──────────────────────────────────────────────────
  addHistory(expr, result) {
    state.history.unshift({ expr, result, ts: Date.now() });
    if (state.history.length > 50) state.history.pop();
    HistoryView.render();
  },
};

// Override compute to handle ^ operator
const _origCompute = Calc.compute.bind(Calc);
Calc.compute = function(a, b, op) {
  if (op === '^') return Math.pow(a, b);
  return _origCompute(a, b, op);
};

// ─────────────────────────────────────────────────────────────────
// 6. UNIT CONVERTER ENGINE
// ─────────────────────────────────────────────────────────────────
const Converter = {

  load(cat) {
    state.conv.category = cat;
    const data = UNITS[cat];
    dom.convTitle.textContent = data.title;

    // Populate selects
    const opts = data.units;
    [dom.convFromUnit, dom.convToUnit].forEach((sel, i) => {
      sel.innerHTML = opts.map(u =>
        `<option value="${u.id}">${u.label}</option>`
      ).join('');
      sel.value = opts[i === 0 ? 0 : Math.min(1, opts.length-1)].id;
    });

    state.conv.fromUnit = dom.convFromUnit.value;
    state.conv.toUnit   = dom.convToUnit.value;

    dom.convFrom.value = '1';
    this.convert();
    this.renderTable();
  },

  convert() {
    const val  = parseFloat(dom.convFrom.value);
    const from = dom.convFromUnit.value;
    const to   = dom.convToUnit.value;
    const cat  = state.conv.category;
    const data = UNITS[cat];

    if (isNaN(val)) { dom.convTo.value = ''; dom.convFormula.textContent = ''; return; }

    let result;
    if (data.convert) {
      // Custom converter (temperature)
      result = data.convert(val, from, to);
    } else {
      const fromU = data.units.find(u => u.id === from);
      const toU   = data.units.find(u => u.id === to);
      result = (val * fromU.toBase) / toU.toBase;
    }

    // Format result
    const formatted = Math.abs(result) < 1e-6 && result !== 0
      ? result.toExponential(4)
      : parseFloat(result.toPrecision(8)).toString();

    dom.convTo.value = formatted;
    dom.convFormula.textContent = `${val} ${from} = ${formatted} ${to}`;
  },

  swap() {
    const fromVal = dom.convFromUnit.value;
    const toVal   = dom.convToUnit.value;
    dom.convFromUnit.value = toVal;
    dom.convToUnit.value   = fromVal;
    dom.convFrom.value     = dom.convTo.value || '1';
    this.convert();
    this.renderTable();

    // Spin animation
    dom.convSwap.style.transform = 'rotate(180deg)';
    setTimeout(() => dom.convSwap.style.transform = '', 300);
  },

  renderTable() {
    const val  = parseFloat(dom.convFrom.value) || 1;
    const from = dom.convFromUnit.value;
    const cat  = state.conv.category;
    const data = UNITS[cat];

    const rows = data.units
      .filter(u => u.id !== from)
      .slice(0, 8)
      .map(u => {
        let result;
        if (data.convert) {
          result = data.convert(val, from, u.id);
        } else {
          const fromU = data.units.find(x => x.id === from);
          result = (val * fromU.toBase) / u.toBase;
        }
        const fmtResult = Math.abs(result) < 1e-4 && result !== 0
          ? result.toExponential(3)
          : parseFloat(result.toPrecision(6)).toString();

        return `<div class="conv-table-row" data-unit="${u.id}" title="Click to convert">
          <span class="from-unit">${u.label}</span>
          <span class="to-val">${fmtResult}</span>
        </div>`;
      });

    dom.convTable.innerHTML = rows.join('');

    // Click to use as target unit
    dom.convTable.querySelectorAll('.conv-table-row').forEach(row => {
      row.addEventListener('click', () => {
        dom.convToUnit.value = row.dataset.unit;
        this.convert();
        this.renderTable();
      });
    });
  }
};

// ─────────────────────────────────────────────────────────────────
// 7. HISTORY VIEW
// ─────────────────────────────────────────────────────────────────
const HistoryView = {
  render() {
    const list = state.history;
    dom.histCount.textContent = `${list.length} entr${list.length === 1 ? 'y' : 'ies'}`;

    if (list.length === 0) {
      dom.historyList.innerHTML = `
        <div class="history-empty">
          <i data-lucide="clock"></i>
          <p>No history yet.<br/>Start calculating!</p>
        </div>`;
      lucide.createIcons();
      return;
    }

    dom.historyList.innerHTML = list.map((item, i) => `
      <div class="history-item" data-index="${i}" style="animation-delay:${i * 30}ms">
        <div style="flex:1;min-width:0">
          <div class="hist-expr">${escHtml(item.expr)}</div>
          <div class="hist-result">${escHtml(item.result)}</div>
        </div>
        <button class="hist-use-btn" title="Use result" data-val="${escHtml(item.result)}">
          <i data-lucide="corner-down-left"></i>
        </button>
      </div>
    `).join('');

    lucide.createIcons();

    // Click: use result in calculator
    dom.historyList.querySelectorAll('.hist-use-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        state.calc.current = btn.dataset.val;
        state.calc.justCalc = false;
        Calc.updateDisplay();
        switchView('calculator');
        AudioEngine.num();
      });
    });
  }
};

// ─────────────────────────────────────────────────────────────────
// 8. VIEW ROUTER
// ─────────────────────────────────────────────────────────────────
const viewLabels = {
  calculator: 'Calculator',
  converter:  'Unit Converter',
  history:    'History',
  settings:   'Settings',
};

function switchView(name) {
  $$('.view').forEach(v => v.classList.remove('active'));
  $$('.nav-item').forEach(n => n.classList.remove('active'));

  const view = document.getElementById(`view-${name}`);
  const nav  = document.querySelector(`.nav-item[data-view="${name}"]`);
  if (view) view.classList.add('active');
  if (nav)  nav.classList.add('active');
  dom.viewLabel.textContent = viewLabels[name] || name;

  // If switching to converter, init if needed
  if (name === 'converter' && !dom.convFromUnit.options.length) {
    Converter.load('length');
  }

  // If switching to history, re-render
  if (name === 'history') HistoryView.render();

  // Close mobile sidebar
  if (window.innerWidth <= 640) closeMobileSidebar();
}

// ─────────────────────────────────────────────────────────────────
// 9. THEME
// ─────────────────────────────────────────────────────────────────
function setTheme(theme) {
  state.settings.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  // Sync both toggles
  const isDark = theme === 'dark';
  if (dom.settingsThemeToggle) {
    dom.settingsThemeToggle.classList.toggle('active', !isDark);
  }
}

function toggleTheme() {
  setTheme(state.settings.theme === 'dark' ? 'light' : 'dark');
  AudioEngine.op();
}

// ─────────────────────────────────────────────────────────────────
// 10. MOBILE SIDEBAR
// ─────────────────────────────────────────────────────────────────
let overlay = null;

function openMobileSidebar() {
  dom.sidebar.classList.add('mobile-open');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.className = 'mobile-overlay';
    document.body.appendChild(overlay);
    overlay.addEventListener('click', closeMobileSidebar);
  }
  requestAnimationFrame(() => overlay.classList.add('active'));
}

function closeMobileSidebar() {
  dom.sidebar.classList.remove('mobile-open');
  if (overlay) overlay.classList.remove('active');
}

// ─────────────────────────────────────────────────────────────────
// 11. RIPPLE EFFECT
// ─────────────────────────────────────────────────────────────────
function createRipple(btn, e) {
  if (!state.settings.haptic) return;
  const rect   = btn.getBoundingClientRect();
  const size   = Math.max(rect.width, rect.height);
  const x = (e.clientX || rect.left + rect.width / 2) - rect.left - size / 2;
  const y = (e.clientY || rect.top + rect.height / 2) - rect.top - size / 2;
  const ripple = document.createElement('span');
  ripple.className = 'ripple';
  ripple.style.cssText = `width:${size}px;height:${size}px;left:${x}px;top:${y}px`;
  btn.appendChild(ripple);
  ripple.addEventListener('animationend', () => ripple.remove());
}

// ─────────────────────────────────────────────────────────────────
// 12. MODE TOGGLE (Basic / Scientific)
// ─────────────────────────────────────────────────────────────────
function setMode(mode) {
  $$('.mode-btn').forEach(b => b.classList.remove('active'));
  const btn = document.querySelector(`.mode-btn[data-mode="${mode}"]`);
  if (btn) btn.classList.add('active');

  dom.modeStrip.dataset.mode = mode;

  if (mode === 'scientific') {
    dom.sciPanel.classList.add('visible');
  } else {
    dom.sciPanel.classList.remove('visible');
  }

  // Move indicator
  if (dom.modeIndicator) {
    dom.modeIndicator.style.transform =
      mode === 'scientific' ? 'translateX(100%)' : 'translateX(0)';
  }
}

// ─────────────────────────────────────────────────────────────────
// 13. EVENT DELEGATION — Calculator Buttons
// ─────────────────────────────────────────────────────────────────
function handleCalcAction(action, btn, e) {
  createRipple(btn, e);

  // Digits & dot
  if (/^[0-9.]$/.test(action)) { Calc.inputDigit(action); return; }

  // Operators
  if (['+', '−', '×', '÷'].includes(action)) { Calc.inputOperator(action); return; }

  // Equals
  if (action === '=') { Calc.equals(); return; }

  // Utility
  if (action === 'clear')   { Calc.clear();       return; }
  if (action === 'sign')    { Calc.toggleSign();   return; }
  if (action === 'percent') { Calc.percent();      return; }

  // Memory
  if (['mc','mr','m-plus','m-minus'].includes(action)) { Calc.memory(action); return; }

  // Angle toggle
  if (action === 'angleToggle') { Calc.toggleAngle(); return; }

  // Scientific
  Calc.sci(action);
}

// ─────────────────────────────────────────────────────────────────
// 14. KEYBOARD SUPPORT
// ─────────────────────────────────────────────────────────────────
const keyMap = {
  '0':'0','1':'1','2':'2','3':'3','4':'4',
  '5':'5','6':'6','7':'7','8':'8','9':'9',
  '.':'.', ',':'.',
  '+':'+', '-':'−', '*':'×', '/':'÷',
  'Enter':'=', '=':'=',
  'Backspace': 'backspace',
  'Escape': 'clear',
  '%': 'percent',
};

document.addEventListener('keydown', e => {
  // Only handle when calculator is active
  const activeView = document.querySelector('.view.active');
  if (!activeView || activeView.id !== 'view-calculator') return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;

  const action = keyMap[e.key];
  if (!action) return;
  e.preventDefault();

  if (action === 'backspace') {
    // Delete last digit
    if (state.calc.current.length > 1 && state.calc.current !== 'Error') {
      state.calc.current = state.calc.current.slice(0, -1);
    } else {
      state.calc.current = '0';
    }
    Calc.updateDisplay();
    return;
  }

  // Simulate button press highlight
  const btnEl = document.querySelector(`.btn[data-action="${action}"]`);
  if (btnEl) {
    btnEl.classList.add('pressed');
    setTimeout(() => btnEl.classList.remove('pressed'), 100);
    handleCalcAction(action, btnEl, {});
  }
});

// ─────────────────────────────────────────────────────────────────
// 15. SETTINGS TOGGLES
// ─────────────────────────────────────────────────────────────────
function initSettings() {
  // Sound toggle
  dom.soundToggle?.addEventListener('click', function() {
    this.classList.toggle('active');
    state.settings.sound = this.classList.contains('active');
  });

  // Haptic toggle
  dom.hapticToggle?.addEventListener('click', function() {
    this.classList.toggle('active');
    state.settings.haptic = this.classList.contains('active');
  });

  // Theme toggle (settings page)
  dom.settingsThemeToggle?.addEventListener('click', function() {
    toggleTheme();
  });

  // Angle segmented control
  $$('[data-angle]').forEach(btn => {
    btn.addEventListener('click', function() {
      $$('[data-angle]').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      state.calc.angleDeg = this.dataset.angle === 'DEG';
      Calc.updateDisplay();
      AudioEngine.op();
    });
  });

  // Decimal places segmented control
  $$('[data-dp]').forEach(btn => {
    btn.addEventListener('click', function() {
      $$('[data-dp]').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      state.calc.decPlaces = this.dataset.dp;
      Calc.updateDisplay();
      AudioEngine.op();
    });
  });
}

// ─────────────────────────────────────────────────────────────────
// 16. UTILITY
// ─────────────────────────────────────────────────────────────────
function escHtml(str) {
  return String(str)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ─────────────────────────────────────────────────────────────────
// 17. INIT — Wire up all events
// ─────────────────────────────────────────────────────────────────
function init() {

  // ── Calculator button events ──────────────────────────────────
  document.querySelector('.keys-grid')?.addEventListener('click', e => {
    const btn = e.target.closest('.btn');
    if (!btn) return;
    handleCalcAction(btn.dataset.action, btn, e);
  });

  document.querySelector('.mem-row')?.addEventListener('click', e => {
    const btn = e.target.closest('.btn');
    if (!btn) return;
    handleCalcAction(btn.dataset.action, btn, e);
  });

  document.querySelector('.sci-grid')?.addEventListener('click', e => {
    const btn = e.target.closest('.btn');
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === 'angleToggle' || btn.id === 'angleModeBtn') {
      Calc.toggleAngle();
      createRipple(btn, e);
    } else {
      handleCalcAction(action, btn, e);
    }
  });

  // Angle mode button (display footer)
  dom.angleModeBtn?.addEventListener('click', function(e) {
    Calc.toggleAngle();
    createRipple(this, e);
  });

  // ── Mode toggle ───────────────────────────────────────────────
  $$('.mode-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      setMode(this.dataset.mode);
      AudioEngine.op();
    });
  });

  // ── Navigation ────────────────────────────────────────────────
  $$('.nav-item').forEach(btn => {
    btn.addEventListener('click', function() {
      switchView(this.dataset.view);
    });
  });

  // ── Theme toggle (header) ─────────────────────────────────────
  dom.themeToggle?.addEventListener('click', toggleTheme);

  // ── Mobile sidebar ────────────────────────────────────────────
  dom.sidebarToggle?.addEventListener('click', () => {
    if (dom.sidebar.classList.contains('mobile-open')) {
      closeMobileSidebar();
    } else {
      openMobileSidebar();
    }
  });

  // ── Converter events ──────────────────────────────────────────
  $$('.cat-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      $$('.cat-btn').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      Converter.load(this.dataset.cat);
      lucide.createIcons(); // re-init icons after possible DOM update
      AudioEngine.op();
    });
  });

  dom.convFrom?.addEventListener('input', () => {
    Converter.convert();
    Converter.renderTable();
  });

  dom.convFromUnit?.addEventListener('change', () => {
    Converter.convert();
    Converter.renderTable();
  });

  dom.convToUnit?.addEventListener('change', () => {
    Converter.convert();
    Converter.renderTable();
  });

  dom.convSwap?.addEventListener('click', () => {
    Converter.swap();
    AudioEngine.op();
  });

  // ── History clear ─────────────────────────────────────────────
  dom.clearHistory?.addEventListener('click', () => {
    state.history = [];
    HistoryView.render();
    AudioEngine.clear();
  });

  // ── Settings ──────────────────────────────────────────────────
  initSettings();

  // ── Initial render ────────────────────────────────────────────
  Calc.updateDisplay();

  // Pre-load Converter data in background
  setTimeout(() => Converter.load('length'), 100);

  // Re-run lucide icon creation after dynamic content loads
  setTimeout(() => lucide.createIcons(), 200);
}

// ─────────────────────────────────────────────────────────────────
// 18. BOOTSTRAP
// ─────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  init();

  // Staggered entrance animation for calculator buttons
  const btns = $$('.btn');
  btns.forEach((btn, i) => {
    btn.style.opacity = '0';
    btn.style.transform = 'translateY(8px) scale(.95)';
    setTimeout(() => {
      btn.style.transition = `opacity 300ms ease, transform 300ms cubic-bezier(0.34,1.56,0.64,1)`;
      btn.style.opacity = '1';
      btn.style.transform = 'translateY(0) scale(1)';
      // Clear inline styles after animation completes
      setTimeout(() => {
        btn.style.transition = '';
        btn.style.opacity = '';
        btn.style.transform = '';
      }, 400);
    }, 60 + i * 18);
  });
});