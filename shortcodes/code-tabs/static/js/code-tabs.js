/* Code Tabs: a code window with a tab per language; the code types itself on view or when a tab is picked.
   The code is in the page twice (for the eye, for screen readers and the copy button); this script colours the
   visible copy and types it. Without it the first tab shows in plain colours. */
(function () {
	'use strict';
	var cfg = window.upwCtbCfg || {};
	var reduce = cfg.reducedMotion !== false && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	/* ---------- colours: a small tokenizer, one pass of one regex a language family ---------- */
	var KW = {
		js: 'import export from as default const let var function return if else for while do switch case break continue new class extends super this async await try catch finally throw typeof instanceof in of null undefined true false yield delete void',
		ts: 'import export from as default const let var function return if else for while do switch case break continue new class extends super this async await try catch finally throw typeof instanceof in of null undefined true false yield interface type enum implements public private protected readonly abstract declare namespace keyof',
		python: 'import from as def return if elif else for while in not and or is None True False class with try except finally raise lambda yield pass break continue global nonlocal async await self del assert',
		go: 'package import func return if else for range switch case default break continue go defer chan map struct interface type var const nil true false select fallthrough goto',
		ruby: 'require def end return if elsif else unless while until for in do class module self nil true false begin rescue ensure raise yield then and or not puts attr_accessor',
		php: 'function return if else elseif foreach for while as new class public private protected static use namespace echo null true false array fn match throw try catch finally extends implements const',
		java: 'import package public private protected static final class interface extends implements return if else for while new void int long double boolean String null true false try catch finally throw throws this super var',
		csharp: 'using namespace public private protected static readonly class interface return if else for foreach in while new void int long double bool string var null true false async await try catch finally throw this base',
		rust: 'use mod pub fn let mut return if else for in while loop match struct enum impl trait self Self crate const static true false Some None Ok Err async await move ref where as',
		swift: 'import func let var return if else guard for in while switch case default struct class enum protocol extension self nil true false try catch throw async await',
		kotlin: 'import package fun val var return if else for in while when class object interface data null true false this try catch finally throw suspend',
		sql: 'select from where and or not insert into values update set delete create table index join left right inner outer on group by order having limit as distinct count sum avg min max null is in like between primary key references default',
		bash: 'if then else fi for in do done while case esac function export sudo cd echo',
		json: 'true false null',
		yaml: 'true false null yes no on off'
	};
	var C_LIKE = { js: 1, ts: 1, go: 1, java: 1, csharp: 1, rust: 1, swift: 1, kotlin: 1, php: 1 };
	var HASH = { python: 1, ruby: 1, bash: 1, yaml: 1, php: 1 };
	var set = function (list) { var o = {}; (list || '').split(' ').forEach(function (w) { if (w) { o[w] = 1; } }); return o; };
	var kwCache = {};

	function tokens(code, lang) {
		if (lang === 'plain') { return [['', code]]; }
		if (lang === 'html') { return scan(code, /(<!--[\s\S]*?-->)|("[^"\n]*"|'[^'\n]*')|(<\/?[A-Za-z][\w:-]*|\/?>)|(\s[A-Za-z_:][\w:.-]*)(?==)/g, function (m) {
			return m[1] ? 'c' : m[2] ? 's' : m[3] ? 'k' : 'f';
		}); }
		if (lang === 'css') { return scan(code, /(\/\*[\s\S]*?\*\/)|("[^"\n]*"|'[^'\n]*')|(@[\w-]+)|(#[0-9a-fA-F]{3,8}\b|-?\d*\.?\d+(?:px|rem|em|%|vh|vw|s|ms|deg|fr)?\b)|([\w-]+)(?=\s*:[^:{]*[;}\n])/g, function (m) {
			return m[1] ? 'c' : m[2] ? 's' : m[3] ? 'k' : m[4] ? 'n' : 'f';
		}); }
		if (lang === 'json') { return scan(code, /("(?:[^"\\\n]|\\.)*")(\s*:)?|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|\b(true|false|null)\b/g, function (m) {
			return m[1] ? (m[2] ? 'f' : 's') : m[3] ? 'n' : 'k';
		}, true); }
		if (lang === 'yaml') { return scan(code, /(#.*)|("[^"\n]*"|'[^'\n]*')|^(\s*-?\s*)([\w.-]+)(?=\s*:)|\b(\d+(?:\.\d+)?)\b|\b(true|false|null|yes|no)\b/gm, function (m) {
			return m[1] ? 'c' : m[2] ? 's' : m[4] ? 'f' : m[5] ? 'n' : 'k';
		}); }
		var kw = kwCache[lang] || (kwCache[lang] = set(KW[lang]));
		var com = [];
		if (C_LIKE[lang]) { com.push('\\/\\/.*', '\\/\\*[\\s\\S]*?\\*\\/'); }
		if (HASH[lang]) { com.push('#(?!\\[).*'); }
		if (lang === 'sql') { com.push('--.*'); }
		var strs = lang === 'python' ? '"""[\\s\\S]*?"""|\'\'\'[\\s\\S]*?\'\'\'|"(?:[^"\\\\\\n]|\\\\.)*"|\'(?:[^\'\\\\\\n]|\\\\.)*\''
			: '`[^`]*`|"(?:[^"\\\\\\n]|\\\\.)*"|\'(?:[^\'\\\\\\n]|\\\\.)*\'';
		if (lang === 'rust') { strs = '"(?:[^"\\\\\\n]|\\\\.)*"'; }
		var bash = lang === 'bash';
		var re = new RegExp(
			'(' + (com.length ? com.join('|') : '(?!)') + ')' +             // 1 comment
			'|(' + strs + ')' +                                             // 2 string
			'|(' + (bash ? '^\\s*\\$(?= )|' : '') + '\\b\\d[\\d_]*(?:\\.\\d+)?(?:[eE][+-]?\\d+)?\\b)' + // 3 number (or a shell prompt)
			'|(' + (bash ? '(?:^|(?<=\\s))--?[A-Za-z][\\w-]*' : '(?!)') + ')' + // 4 shell flag
			'|([A-Za-z_$][\\w$]*)(?=\\s*\\()' +                               // 5 call
			'|([A-Za-z_$@][\\w$]*)',                                        // 6 word
			'gm' + (lang === 'sql' ? 'i' : ''));
		var firstWord = bash ? {} : null;
		return scan(code, re, function (m, idx, src) {
			if (m[1]) { return 'c'; }
			if (m[2]) { return 's'; }
			if (m[3]) { return m[3].charAt(m[3].length - 1) === '$' ? 'p' : 'n'; }
			if (m[4]) { return 't'; }
			var w = m[5] || m[6], k = lang === 'sql' ? w.toLowerCase() : w;
			if (kw[k]) { return 'k'; }
			if (m[5]) { return 'f'; }
			if (bash) {
				// the command: the first word of a line (after a prompt)
				var before = src.slice(src.lastIndexOf('\n', idx - 1) + 1, idx);
				if (/^\s*(\$\s+)?$/.test(before)) { return 'f'; }
				return '';
			}
			if (lang !== 'sql' && /^[A-Z][a-z0-9]/.test(w)) { return 't'; }
			if (w.charAt(0) === '@') { return 't'; }
			return '';
		});
	}

	// Splits src by re into [class, text] pieces; uncovered text is plain.
	function scan(src, re, kind, groupTail) {
		var out = [], last = 0, m;
		re.lastIndex = 0;
		while ((m = re.exec(src))) {
			if (!m[0]) { re.lastIndex++; continue; }
			var start = m.index, text = m[0], cls = kind(m, m.index, src);
			// a json key keeps its colon plain
			if (groupTail && m[1] && m[2]) { text = m[1]; }
			// a yaml key: the indent / dash before it is plain
			if (m.length > 4 && re.source.indexOf('^(\\s*-?\\s*)') > -1 && m[3] !== undefined && m[4]) { start += m[3].length; text = m[4]; }
			// an html attribute: the leading space is plain
			if (cls === 'f' && /^\s/.test(text)) { start += 1; text = text.slice(1); }
			if (start > last) { out.push(['', src.slice(last, start)]); }
			out.push([cls, text]);
			last = start + text.length;
			if (re.lastIndex < last) { re.lastIndex = last; }
		}
		if (last < src.length) { out.push(['', src.slice(last)]); }
		return out;
	}

	var esc = function (s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };

	// The first n characters as lines of coloured spans.
	function html(toks, n, caret) {
		var lines = [], cur = '', used = 0;
		for (var i = 0; i < toks.length && used < n; i++) {
			var cls = toks[i][0], text = toks[i][1].slice(0, n - used), parts = text.split('\n');
			used += text.length;
			for (var j = 0; j < parts.length; j++) {
				if (j > 0) { lines.push(cur); cur = ''; }
				if (parts[j]) { cur += cls ? '<span class="tk-' + cls + '">' + esc(parts[j]) + '</span>' : esc(parts[j]); }
			}
		}
		if (caret) { cur += '<span class="sc-ctb__caret"></span>'; }
		lines.push(cur);
		return lines.map(function (l) { return '<span class="sc-ctb__ln">' + l + '\n</span>'; }).join('');
	}

	/* ---------- one window ---------- */
	function Tabs(root) {
		var self = this;
		this.root = root;
		root.upwCodeTabs = this;
		try { this.d = JSON.parse(root.getAttribute('data-ctb')) || {}; } catch (e) { this.d = {}; }
		this.typing = reduce ? 'off' : (this.d.typing || 'view');
		this.cycle = !!this.d.cycle && !reduce;
		this.tabs = [].slice.call(root.querySelectorAll('.sc-ctb__tab'));
		this.panels = [].slice.call(root.querySelectorAll('.sc-ctb__panel'));
		this.file = root.querySelector('.sc-ctb__file');
		this.live = root.querySelector('.sc-ctb__live');
		this.copyBtn = root.querySelector('.sc-ctb__copy');
		this.cur = 0;
		this.raf = 0;
		this.timer = 0;
		this.seen = false;
		this.visible = false;
		this.user = false;
		this.panels.forEach(function (p) {
			var src = p.querySelector('.sc-ctb__sr code');
			p.upwCode = src ? src.textContent : '';
			p.upwToks = tokens(p.upwCode, p.getAttribute('data-lang') || 'plain');
			p.upwOut = p.querySelector('.sc-ctb__code code');
		});
		root.classList.add('is-js');

		// Everything shown in colour first; the panel about to type is emptied when it starts.
		this.panels.forEach(function (p, i) { self.full(p, i === 0 && self.d.caret); });
		if (this.typing === 'view') { this.show(0, 0); }

		this.tabs.forEach(function (t, i) {
			t.addEventListener('click', function () { self.user = true; self.stopCycle(); self.select(i, true); });
			t.addEventListener('keydown', function (e) {
				var k = e.key, n = self.tabs.length, to = -1;
				if (k === 'ArrowRight') { to = (i + 1) % n; } else if (k === 'ArrowLeft') { to = (i - 1 + n) % n; } else if (k === 'Home') { to = 0; } else if (k === 'End') { to = n - 1; }
				if (to < 0) { return; }
				e.preventDefault();
				self.user = true; self.stopCycle();
				self.select(to, true);
				self.tabs[to].focus();
			});
		});
		if (this.copyBtn) {
			this.copyBtn.hidden = false;
			this.copyBtn.addEventListener('click', function () { self.copy(); });
		}
		// The cycle rests while a visitor reads it.
		root.addEventListener('pointerenter', function () { self.hover = true; });
		root.addEventListener('pointerleave', function () { self.hover = false; });
		root.addEventListener('focusin', function () { self.hover = true; });
		root.addEventListener('focusout', function () { self.hover = false; });

		if ('IntersectionObserver' in window) {
			new IntersectionObserver(function (es) {
				self.visible = es[0].isIntersecting;
				if (self.visible && !self.seen) {
					self.seen = true;
					if (self.typing === 'view') { self.type(0); } else { self.next(); }
				} else if (self.visible && self.waiting) {
					self.next();
				}
			}, { threshold: 0.35 }).observe(root);
		} else {
			this.visible = true;
			this.seen = true;
			if (this.typing === 'view') { this.type(0); }
		}
	}

	Tabs.prototype.full = function (p, caret) {
		p.upwOut.innerHTML = html(p.upwToks, p.upwCode.length, caret);
	};
	Tabs.prototype.show = function (i, n) {
		var p = this.panels[i];
		p.upwOut.innerHTML = html(p.upwToks, n, true);
		// On a narrow screen long lines scroll sideways: keep the caret in view while it types.
		var body = this.body || (this.body = this.root.querySelector('.sc-ctb__body')), c = p.upwOut.querySelector('.sc-ctb__caret');
		if (body && c && body.scrollWidth > body.clientWidth) {
			body.scrollLeft = Math.max(0, c.offsetLeft + c.offsetWidth + 24 - body.clientWidth);
		}
		if (!this.d.caret && c && n >= p.upwCode.length) { c.parentNode.removeChild(c); }
	};

	Tabs.prototype.select = function (i, typeIt) {
		var self = this;
		if (i === this.cur && !typeIt) { return; }
		var prev = this.panels[this.cur];
		if (prev && i !== this.cur) { this.full(prev, false); }
		this.cur = i;
		this.tabs.forEach(function (t, k) {
			t.classList.toggle('is-on', k === i);
			t.setAttribute('aria-selected', k === i ? 'true' : 'false');
			t.tabIndex = k === i ? 0 : -1;
		});
		this.panels.forEach(function (p, k) { p.hidden = k !== i; p.classList.toggle('is-on', k === i); });
		if (this.file) { this.file.textContent = this.panels[i].getAttribute('data-file') || ''; }
		if (this.copyBtn) { this.copyBtn.classList.remove('is-copied'); }
		if (typeIt && this.typing !== 'off') { this.type(i); } else { this.full(this.panels[i], !!this.d.caret); self.next(); }
	};

	Tabs.prototype.type = function (i) {
		var self = this, p = this.panels[i], total = p.upwCode.length, speed = Math.max(10, this.d.speed || 90), t0 = 0, last = -1;
		cancelAnimationFrame(this.raf);
		clearTimeout(this.timer);
		this.root.classList.add('is-typing');
		var step = function (t) {
			if (!t0) { t0 = t; }
			var n = Math.min(total, Math.floor((t - t0) / 1000 * speed));
			if (n !== last) { last = n; self.show(i, n); }
			if (n < total) { self.raf = requestAnimationFrame(step); return; }
			self.root.classList.remove('is-typing');
			if (!self.d.caret) { self.full(p, false); }
			self.next();
		};
		this.raf = requestAnimationFrame(step);
	};

	// With the cycle: hold, then the next tab (paused while off screen or read).
	Tabs.prototype.next = function () {
		var self = this;
		clearTimeout(this.timer);
		this.waiting = false;
		if (!this.cycle || this.user || this.tabs.length < 2) { return; }
		if (!this.visible) { this.waiting = true; return; }
		this.timer = setTimeout(function () {
			if (self.user) { return; }
			if (self.hover || !self.visible) { self.next(); return; }
			self.select((self.cur + 1) % self.tabs.length, true);
		}, (this.d.hold || 3) * 1000);
	};
	Tabs.prototype.stopCycle = function () { clearTimeout(this.timer); this.cycle = false; };

	Tabs.prototype.copy = function () {
		var self = this, text = this.panels[this.cur].upwCode, done = function () {
			var b = self.copyBtn, label = b.querySelector('span'), was = label ? label.textContent : '';
			b.classList.add('is-copied');
			if (label) { label.textContent = self.d.copied || 'Copied'; }
			if (self.live) { self.live.textContent = self.d.copied || 'Copied'; }
			clearTimeout(self.copyT);
			self.copyT = setTimeout(function () {
				b.classList.remove('is-copied');
				if (label) { label.textContent = was; }
				if (self.live) { self.live.textContent = ''; }
			}, 1600);
		};
		if (navigator.clipboard && window.isSecureContext) {
			navigator.clipboard.writeText(text).then(done, function () { self.copyOld(text) && done(); });
		} else if (this.copyOld(text)) {
			done();
		}
	};
	Tabs.prototype.copyOld = function (text) {
		var ta = document.createElement('textarea'), ok = false;
		ta.value = text;
		ta.setAttribute('readonly', '');
		ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
		document.body.appendChild(ta);
		ta.select();
		try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
		document.body.removeChild(ta);
		return ok;
	};

	function boot() {
		[].forEach.call(document.querySelectorAll('.sc-ctb[data-ctb]'), function (el) { if (!el.upwCodeTabs) { new Tabs(el); } });
	}
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }
	window.UPWCodeTabs = { boot: boot, tokens: tokens };
}());
