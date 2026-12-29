// Canada GST/HST Calculator — Chrome extension popup.
// Rates as of December 2026 (same rules file as canadagstcalculator.ca). Update here if a rate changes.
var GST = 5;
var PROV = [
  ['AB', 'Alberta', 0, ''],
  ['BC', 'British Columbia', 7, 'PST'],
  ['MB', 'Manitoba', 7, 'RST'],
  ['NB', 'New Brunswick', 15, 'HST'],
  ['NL', 'Newfoundland and Labrador', 15, 'HST'],
  ['NT', 'Northwest Territories', 0, ''],
  ['NS', 'Nova Scotia', 14, 'HST'],
  ['NU', 'Nunavut', 0, ''],
  ['ON', 'Ontario', 13, 'HST'],
  ['PE', 'Prince Edward Island', 15, 'HST'],
  ['QC', 'Quebec', 9.975, 'QST'],
  ['SK', 'Saskatchewan', 6, 'PST'],
  ['YT', 'Yukon', 0, '']
];
var money = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' });
var $ = function (id) { return document.getElementById(id); };
var mode = 'add';

function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function num(v) { var x = parseFloat(String(v || '').replace(/[^0-9.]/g, '')); return isFinite(x) ? x : 0; }
function cents(n) { return Math.round(n * 100 + 1e-7); }

// Returns lines in cents. Each tax is worked out on the price before tax and rounded separately, like a receipt.
function calc(code, amount, m) {
  var p = PROV.filter(function (r) { return r[0] === code; })[0];
  var hst = p[3] === 'HST', provRate = hst ? 0 : p[2];
  var totalRate = hst ? p[2] : GST + provRate;
  var base = m === 'add' ? cents(amount) : cents(amount / (1 + totalRate / 100));
  var lines = [['Before tax', base]];
  var taxes = 0;
  if (hst) { var h = cents(base / 100 * p[2] / 100); lines.push(['HST ' + p[2] + '%', h]); taxes = h; }
  else {
    var g = cents(base / 100 * GST / 100); lines.push(['GST 5%', g]); taxes = g;
    if (provRate) { var q = cents(base / 100 * provRate / 100); lines.push([p[3] + ' ' + provRate + '%', q]); taxes += q; }
  }
  var total = m === 'add' ? base + taxes : cents(amount);
  if (m === 'remove') { var diff = total - base - taxes; if (diff !== 0) lines[0][1] += diff; } // keep the lines adding up to the total
  lines.push(['Total (' + totalRate + '%)', total]);
  return lines;
}

function draw() {
  var out = $('out'), amt = num($('amt').value);
  out.textContent = '';
  $('copy').hidden = true;
  if (!amt) return;
  var lines = calc($('prov').value, amt, mode);
  lines.forEach(function (l, i) {
    var r = document.createElement('div'); r.className = 'row' + (i === lines.length - 1 ? ' total' : '');
    var a = document.createElement('span'); a.textContent = l[0];
    var b = document.createElement('span'); b.className = 'num'; b.textContent = money.format(l[1] / 100);
    r.appendChild(a); r.appendChild(b); out.appendChild(r);
  });
  var copy = $('copy');
  copy.hidden = false;
  copy.textContent = mode === 'add' ? 'Copy total' : 'Copy price before tax';
  copy.dataset.value = ((mode === 'add' ? lines[lines.length - 1][1] : lines[0][1]) / 100).toFixed(2);
}

function setMode(m) {
  mode = m; store('mode', m);
  $('mAdd').classList.toggle('on', m === 'add');
  $('mRem').classList.toggle('on', m === 'remove');
  $('amtLabel').textContent = m === 'add' ? 'Price before tax' : 'Total including tax';
  draw();
}

PROV.forEach(function (p) {
  var o = document.createElement('option'); o.value = p[0]; o.textContent = p[1]; $('prov').appendChild(o);
});
$('prov').value = load('prov') || 'ON';
$('prov').addEventListener('change', function () { store('prov', this.value); draw(); });
$('amt').addEventListener('input', draw);
$('mAdd').addEventListener('click', function () { setMode('add'); });
$('mRem').addEventListener('click', function () { setMode('remove'); });
$('copy').addEventListener('click', function () {
  var b = this, v = b.dataset.value, old = b.textContent;
  navigator.clipboard.writeText(v).then(function () { b.textContent = 'Copied ' + v; setTimeout(function () { b.textContent = old; }, 1200); });
});
setMode(load('mode') === 'remove' ? 'remove' : 'add');
$('amt').focus();
