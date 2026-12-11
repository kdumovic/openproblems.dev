/* Version switcher — a temporary strip at the very top of every page for
   comparing site versions. To retire it: delete this file and the
   <script src="/versions.js"> line in each page.

   To add a new version: move the current root site into its own folder
   (e.g. /v2/ — pages use relative paths, so they keep working), put the new
   site at the root, and add an entry below. The entry with path "/" is the
   live site; every other entry is matched by its folder prefix. */
(function () {
  var VERSIONS = [
    { label: 'v1 · Dec 9, 2026', path: '/v1/' },
    { label: 'v2 · Dec 9, 2026', path: '/v2/' },
    { label: 'v3 · Dec 9, 2026', path: '/v3/' },
    { label: 'v4 · Dec 9, 2026', path: '/v4/' },
    { label: 'v5 · Dec 11, 2026', path: '/' }
  ];

  var here = location.pathname;
  var current = VERSIONS.filter(function (v) { return v.path !== '/' && here.indexOf(v.path) === 0; })[0]
    || VERSIONS.filter(function (v) { return v.path === '/'; })[0];

  var bar = document.createElement('div');
  bar.setAttribute('style', [
    'display:flex', 'justify-content:flex-end', 'align-items:center', 'gap:6px',
    'padding:3px 12px', 'background:transparent', 'border-bottom:1px solid rgba(128,128,128,.18)',
    "font:11px/1.4 'JetBrains Mono',ui-monospace,monospace", 'color:#8a8a8a'
  ].join(';'));

  var label = document.createElement('label');
  label.textContent = 'version';
  label.setAttribute('for', 'op-version');

  var select = document.createElement('select');
  select.id = 'op-version';
  select.setAttribute('style', [
    'background:transparent', 'color:#8a8a8a', 'border:1px solid rgba(128,128,128,.4)', 'border-radius:3px',
    'font:inherit', 'padding:1px 4px', 'cursor:pointer'
  ].join(';'));
  VERSIONS.slice().reverse().forEach(function (v) {
    var o = document.createElement('option');
    o.value = v.path;
    o.textContent = v.label + (v.path === '/' ? ' (live)' : '');
    if (v === current) o.selected = true;
    select.appendChild(o);
  });
  select.addEventListener('change', function () { location.href = select.value; });

  bar.appendChild(label);
  bar.appendChild(select);
  document.body.insertBefore(bar, document.body.firstChild);
})();
