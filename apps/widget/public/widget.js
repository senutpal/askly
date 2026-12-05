(function () {
	"use strict";
	const F = [
			"askly:open",
			"askly:close",
			"askly:toggle",
			"askly:position",
			"askly:page",
		],
		Y = ["bottom-right", "bottom-left"],
		_ = (n) => typeof n == "string" && Y.includes(n),
		j = (n, e, o, t, s) => ({
			v: 1,
			type: n,
			...(t ? { pageUrl: t } : {}),
			...(s ? { pageTitle: s } : {}),
		}),
		H = (n) => {
			if (typeof n != "object" || n === null) return !1;
			const {
				v: e,
				type: o,
				challengeToken: t,
				position: s,
				pageUrl: l,
				pageTitle: c,
			} = n;
			return (
				e === 1 &&
				typeof o == "string" &&
				F.includes(o) &&
				(t === void 0 || typeof t == "string") &&
				(s === void 0 || _(s)) &&
				(l === void 0 || typeof l == "string") &&
				(c === void 0 || typeof c == "string")
			);
		},
		w = {
			WIDGET_URL: "https://askly-widget.vercel.app",
			DEFAULT_POSITION: "bottom-right",
		},
		R = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="white" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
</svg>`,
		K = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <line x1="18" y1="6" x2="6" y2="18"></line>
  <line x1="6" y1="6" x2="18" y2="18"></line>
</svg>`,
		b = "AsklyWidget",
		m = "__asklyWidgetInstance",
		V = "askly-widget-button",
		q = "askly-widget-container",
		E = "data-organization-id",
		Z = "data-position",
		X = () => window,
		J = () => {
			const n = document.currentScript;
			if (n?.getAttribute(E)) return n;
			const e = Array.from(document.querySelectorAll(`script[${E}]`)),
				o = e.filter((t) => {
					try {
						return /\/(?:widget(?:\.iife)?|embed)\.js$/.test(
							new URL(t.src).pathname,
						);
					} catch {
						return !1;
					}
				});
			return o.length === 1
				? (o[0] ?? null)
				: o.length === 0 && e.length === 1
					? (e[0] ?? null)
					: (e.length > 1 &&
							console.error("Askly Widget: ambiguous embed script"),
						null);
		},
		Q = () => ({ pageUrl: window.location.href, pageTitle: document.title }),
		$ = () => new URL(w.WIDGET_URL).origin,
		tt = (n) => {
			if (!n) throw new Error("Askly Widget: organization id is required");
			const e = new URLSearchParams();
			return (
				e.append("organizationId", n),
				e.append("hostOrigin", window.location.origin),
				`${w.WIDGET_URL}?${e.toString()}`
			);
		},
		N = (n, e, o, t) => {
			if (!(!e || !n?.contentWindow))
				try {
					const s = j(o, void 0, void 0, t?.pageUrl, t?.pageTitle);
					n.contentWindow.postMessage(s, $());
				} catch {
					return;
				}
		},
		et = (n, e) => {
			N(n, e, "askly:page", Q());
		},
		nt = 2147483647,
		ot = 2147483646,
		it = "env(safe-area-inset-top, 0px)",
		S = "env(safe-area-inset-bottom, 0px)",
		A = "env(safe-area-inset-left, 0px)",
		v = "env(safe-area-inset-right, 0px)",
		g = "20px",
		st = `calc(${g} + ${S})`,
		rt = `calc(90px + ${S})`,
		M = (n) =>
			n === "bottom-right"
				? `right: calc(${g} + ${v}); left: auto;`
				: `left: calc(${g} + ${A}); right: auto;`,
		h = (n, e) => {
			const o = e === "bottom-right";
			for (const t of n)
				t &&
					((t.style.right = o ? `calc(${g} + ${v})` : "auto"),
					(t.style.left = o ? "auto" : `calc(${g} + ${A})`));
		},
		at = (n) => `
      position: fixed;
      ${M(n)}
      bottom: ${st};
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: #3b82f6;
      color: white;
      border: none;
      cursor: pointer;
      z-index: ${nt};
      isolation: isolate;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 24px rgba(59, 130, 246, 0.35);
      transition: all 0.2s ease;
    `,
		lt = (n) => `
      position: fixed;
      ${M(n)}
      bottom: ${rt};
      width: 400px;
      height: 600px;
      max-width: calc(100vw - 40px - ${A} - ${v});
      max-height: calc(100vh - 110px);
      max-height: calc(100dvh - 110px - ${it} - ${S});
      z-index: ${ot};
      isolation: isolate;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 4px 24px rgba(0, 0, 0, 0.15);
      display: none;
      opacity: 0;
      transform: translateY(10px);
      transition: all 0.3s ease;
    `,
		ct = (n) => {
			const e = window.history,
				o = e.pushState,
				t = e.replaceState,
				s = !!Object.getOwnPropertyDescriptor(e, "pushState"),
				l = !!Object.getOwnPropertyDescriptor(e, "replaceState");
			let c = document.title;
			const r = new MutationObserver(() => {
				document.title !== c && ((c = document.title), n());
			});
			document.head &&
				r.observe(document.head, {
					childList: !0,
					subtree: !0,
					characterData: !0,
				});
			const p = function (...d) {
					const u = o.apply(this, d);
					return n(), u;
				},
				a = function (...d) {
					const u = t.apply(this, d);
					return n(), u;
				};
			return (
				(e.pushState = p),
				(e.replaceState = a),
				() => {
					r.disconnect(),
						e.pushState === p &&
							(s ? (e.pushState = o) : Reflect.deleteProperty(e, "pushState")),
						e.replaceState === a &&
							(l
								? (e.replaceState = t)
								: Reflect.deleteProperty(e, "replaceState"));
				}
			);
		};
	(() => {
		const n = X();
		if (n[m]) return;
		let e = null,
			o = null,
			t = null,
			s = !1,
			l = !1,
			c = !1,
			r = null,
			p = null,
			a = w.DEFAULT_POSITION,
			y = !1,
			d = null,
			u = null;
		const P = () => {
				t && (t.style.transform = "scale(1.05)");
			},
			W = () => {
				t && (t.style.transform = "scale(1)");
			},
			T = J();
		if (T) {
			p = T.getAttribute(E);
			const i = T.getAttribute(Z);
			_(i) && ((a = i), (y = !0));
		}
		if (!p) {
			console.error("Askly Widget: data-organization-id attribute is required");
			return;
		}
		function D(i) {
			N(e, l, i);
		}
		function f() {
			et(e, l);
		}
		function U() {
			document.readyState === "loading"
				? ((d = k),
					document.addEventListener("DOMContentLoaded", k, { once: !0 }))
				: k();
		}
		function k() {
			c ||
				((c = !0),
				(t = document.createElement("button")),
				(t.id = V),
				(t.type = "button"),
				t.setAttribute("aria-label", "Open Askly support chat"),
				t.setAttribute("aria-expanded", "false"),
				(t.innerHTML = R),
				(t.style.cssText = at(a)),
				t.addEventListener("click", x),
				t.addEventListener("mouseenter", P),
				t.addEventListener("mouseleave", W),
				(o = document.createElement("div")),
				(o.id = q),
				(o.style.cssText = lt(a)),
				(e = document.createElement("iframe")),
				(e.title = "Askly support chat"),
				(e.loading = "eager"),
				e.setAttribute(
					"sandbox",
					"allow-scripts allow-forms allow-same-origin allow-popups",
				),
				(e.style.cssText = "width: 100%; height: 100%; border: none;"),
				(e.allow = "microphone; clipboard-read; clipboard-write"),
				e.addEventListener("load", B),
				o.appendChild(e),
				h([t, o], a),
				document.body.appendChild(t),
				document.body.appendChild(o),
				window.addEventListener("message", G),
				window.addEventListener("popstate", f),
				window.addEventListener("hashchange", f),
				(u = ct(f)),
				h([t, o], a),
				(e.src = tt(p)));
		}
		function B() {
			(l = !0), h([t, o], a), f();
		}
		function G(i) {
			let z;
			try {
				z = $();
			} catch (ft) {
				console.error("Askly Widget: Invalid WIDGET_URL configuration", ft);
				return;
			}
			const ut = i.origin === window.location.origin && i.source === window,
				pt = i.origin === z && e !== null && i.source === e.contentWindow;
			if (!(!ut && !pt) && H(i.data))
				switch (i.data.type) {
					case "askly:open":
						L();
						break;
					case "askly:close":
						I();
						break;
					case "askly:toggle":
						x();
						break;
					case "askly:position":
						!y && i.data.position && ((a = i.data.position), h([t, o], a));
						break;
				}
		}
		function x() {
			s ? I() : L();
		}
		function L() {
			o &&
				t &&
				(h([t, o], a),
				(s = !0),
				r && (clearTimeout(r), (r = null)),
				(o.style.display = "block"),
				(r = setTimeout(() => {
					o && ((o.style.opacity = "1"), (o.style.transform = "translateY(0)"));
				}, 10)),
				(t.innerHTML = K),
				t.setAttribute("aria-label", "Close Askly support chat"),
				t.setAttribute("aria-expanded", "true"),
				D("askly:open"));
		}
		function I() {
			o &&
				t &&
				((s = !1),
				r && (clearTimeout(r), (r = null)),
				(o.style.opacity = "0"),
				(o.style.transform = "translateY(10px)"),
				(r = setTimeout(() => {
					o && (o.style.display = "none");
				}, 300)),
				(t.innerHTML = R),
				(t.style.background = "#3b82f6"),
				t.setAttribute("aria-label", "Open Askly support chat"),
				t.setAttribute("aria-expanded", "false"),
				D("askly:close"));
		}
		function C() {
			window.removeEventListener("message", G),
				window.removeEventListener("popstate", f),
				window.removeEventListener("hashchange", f),
				u && (u(), (u = null)),
				d && (document.removeEventListener("DOMContentLoaded", d), (d = null)),
				r && (clearTimeout(r), (r = null)),
				e && (e.removeEventListener("load", B), e.remove(), (e = null)),
				o && (o.remove(), (o = null)),
				t &&
					(t.removeEventListener("click", x),
					t.removeEventListener("mouseenter", P),
					t.removeEventListener("mouseleave", W),
					t.remove(),
					(t = null)),
				(l = !1),
				(s = !1),
				(c = !1),
				n[b] === O && (n[m] = !1);
		}
		function dt(i) {
			n[b] === O &&
				(C(),
				i.organizationId && (p = i.organizationId),
				i.position && ((a = i.position), (y = !0)),
				(n[m] = !0),
				U());
		}
		const O = { init: dt, show: L, hide: I, destroy: C };
		(n[b] = O), (n[m] = !0), U();
	})();
})();
