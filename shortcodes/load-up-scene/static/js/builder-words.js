/**
 * Load-up Scene in the page builder: while the page has a scene, the element previews show "$0" and the scene's own
 * words instead of {total}, {things}, {load} and {last thing}. Only the previews change, never an element's values.
 */
(function (fwe, defaults) {
	'use strict';
	if (!fwe) { return; }
	var TOKEN = /(\{(?:total|last thing|things|load)\})/;

	function scene(items) {
		var found = null;
		items.each(function (m) {
			if (found) { return; }
			if (m.get('shortcode') === 'load_up_scene') { found = m.get('atts') || {}; return; }
			var kids = m.get('_items');
			if (kids && kids.each) { found = scene(kids); }
		});
		return found;
	}
	function words(a) {
		function say(k) { return String(a[k] || '').replace(/<[^>]*>/g, '').trim() || defaults[k]; }
		var sign = a.currency === undefined ? '$' : String(a.currency).replace(/<[^>]*>/g, '').trim();
		return { '{total}': a.currency_pos === 'after' ? (sign ? '0\u00a0' + sign : '0') : sign + '0', '{things}': say('text_none'), '{last thing}': say('text_last0'), '{load}': say('text_load0') };
	}
	function pass(builder) {
		var root = builder.rootItems.view && builder.rootItems.view.el, a = root && scene(builder.rootItems);
		if (!root) { return; }
		var say = a && words(a);
		Array.prototype.forEach.call(root.querySelectorAll('[data-loadup-word]'), function (s) {
			var t = s.getAttribute('data-loadup-word');
			if (say) { if (s.textContent !== say[t]) { s.textContent = say[t]; } } else { s.parentNode.replaceChild(document.createTextNode(t), s); }
		});
		if (!say) { return; }
		Array.prototype.forEach.call(root.querySelectorAll('.pb-item-type-simple'), function (item) {
			if (item.textContent.indexOf('{') < 0) { return; }
			var w = document.createTreeWalker(item, NodeFilter.SHOW_TEXT), n, todo = [];
			while ((n = w.nextNode())) { if (TOKEN.test(n.nodeValue) && !n.parentNode.closest('[data-loadup-word],script,style,textarea')) { todo.push(n); } }
			todo.forEach(function (n) {
				var f = document.createDocumentFragment();
				n.nodeValue.split(TOKEN).forEach(function (p) {
					if (!say[p]) { if (p) { f.appendChild(document.createTextNode(p)); } return; }
					var s = document.createElement('span'); s.setAttribute('data-loadup-word', p); s.textContent = say[p];
					s.style.cssText = 'display:inline-block;line-height:1.2'; // a huge price keeps clear of the line below
					f.appendChild(s);
				});
				n.parentNode.replaceChild(f, n);
			});
		});
	}
	var waiting = [];
	function soon(builder) { // once, after everything that is being drawn now
		if (waiting.indexOf(builder) >= 0) { return; }
		waiting.push(builder);
		setTimeout(function () { waiting.splice(waiting.indexOf(builder), 1); pass(builder); }, 0);
	}
	fwe.on('fw-builder:page-builder:register-items', function (builder) {
		builder.rootItems.on('builder:change add remove reset', function () { soon(builder); });
		soon(builder);
	});
	fwe.on('fw:page-builder:shortcode:item-simple:controls', function (d) { soon(d.builder); }); // a preview was drawn again
})(window.fwEvents, window.upwLoadUpWords || {});
