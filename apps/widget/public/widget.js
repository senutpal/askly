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
		R = (n) => typeof n == "string" && Y.includes(n),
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
				pageUrl: c,
				pageTitle: l,
			} = n;
			return (
				e === 1 &&
				typeof o == "string" &&
				F.includes(o) &&
				(t === void 0 || typeof t == "string") &&
				(s === void 0 || R(s)) &&
				(c === void 0 || typeof c == "string") &&
				(l === void 0 || typeof l == "string")
			);
		},
		b = {
			WIDGET_URL: "https://askly-widget.vercel.app",
			DEFAULT_POSITION: "bottom-right",
		},
		$ = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="white" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
</svg>`,
		K = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <line x1="18" y1="6" x2="6" y2="18"></line>
  <line x1="6" y1="6" x2="18" y2="18"></line>
</svg>`,
		E = "AsklyWidget",
		w = "__asklyWidgetInstance",
		V = "askly-widget-button",
		q = "askly-widget-container",
		S = "data-organization-id",
		Z = "data-position",
		X = () => window,
		J = () => {
			const n = document.currentScript;
			if (n?.getAttribute(S)) return n;
			const e = Array.from(document.querySelectorAll(`script[${S}]`)),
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
		N = () => new URL(b.WIDGET_URL).origin,
		tt = (n) => {
			if (!n) throw new Error("Askly Widget: organization id is required");
			const e = new URLSearchParams();
			return (
				e.append("organizationId", n),
				e.append("hostOrigin", window.location.origin),
				`${b.WIDGET_URL}?${e.toString()}`
			);
		},
		M = (n, e, o, t) => {
			if (!(!e || !n?.contentWindow))
				try {
					const s = j(o, void 0, void 0, t?.pageUrl, t?.pageTitle);
					n.contentWindow.postMessage(s, N());
				} catch {
					return;
				}
		},
		et = (n, e) => {
			M(n, e, "askly:page", Q());
		},
		nt = 2147483647,
		ot = 2147483646,
		it = "env(safe-area-inset-top, 0px)",
		v = "env(safe-area-inset-bottom, 0px)",
		A = "env(safe-area-inset-left, 0px)",
		T = "env(safe-area-inset-right, 0px)",
		y = "20px",
		st = `calc(${y} + ${v})`,
		rt = `calc(90px + ${v})`,
		P = (n) =>
			n === "bottom-right"
				? `right: calc(${y} + ${T}); left: auto;`
				: `left: calc(${y} + ${A}); right: auto;`,
		m = (n, e) => {
			const o = e === "bottom-right";
			for (const t of n)
				t &&
					((t.style.right = o ? `calc(${y} + ${T})` : "auto"),
					(t.style.left = o ? "auto" : `calc(${y} + ${A})`));
		},
		at = (n) => `
      position: fixed;
      ${P(n)}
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
      ${P(n)}
      bottom: ${rt};
      width: 400px;
      height: 600px;
      max-width: calc(100vw - 40px - ${A} - ${T});
      max-height: calc(100vh - 110px);
      max-height: calc(100dvh - 110px - ${it} - ${v});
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
				c = !!Object.getOwnPropertyDescriptor(e, "replaceState");
			let l = !0,
				r = document.title;
			const u = new MutationObserver(() => {
				document.title !== r && ((r = document.title), n());
			});
			document.head &&
				u.observe(document.head, {
					childList: !0,
					subtree: !0,
					characterData: !0,
				});
			const a = function (...d) {
					const g = o.apply(this, d);
					return l && n(), g;
				},
				p = function (...d) {
					const g = t.apply(this, d);
					return l && n(), g;
				};
			return (
				(e.pushState = a),
				(e.replaceState = p),
				() => {
					(l = !1),
						u.disconnect(),
						e.pushState === a &&
							(s ? (e.pushState = o) : Reflect.deleteProperty(e, "pushState")),
						e.replaceState === p &&
							(c
								? (e.replaceState = t)
								: Reflect.deleteProperty(e, "replaceState"));
				}
			);
		};
	(() => {
		const n = X();
		if (n[w]) return;
		let e = null,
			o = null,
			t = null,
			s = !1,
			c = !1,
			l = !1,
			r = null,
			u = null,
			a = b.DEFAULT_POSITION,
			p = !1,
			f = null,
			d = null;
		const g = () => {
				t && (t.style.transform = "scale(1.05)");
			},
			W = () => {
				t && (t.style.transform = "scale(1)");
			},
			k = J();
		if (k) {
			u = k.getAttribute(S);
			const i = k.getAttribute(Z);
			R(i) && ((a = i), (p = !0));
		}
		if (!u) {
			console.error("Askly Widget: data-organization-id attribute is required");
			return;
		}
		function D(i) {
			M(e, c, i);
		}
		function h() {
			et(e, c);
		}
		function U() {
			document.readyState === "loading"
				? ((f = x),
					document.addEventListener("DOMContentLoaded", x, { once: !0 }))
				: x();
		}
		function x() {
			l ||
				((l = !0),
				(t = document.createElement("button")),
				(t.id = V),
				(t.type = "button"),
				t.setAttribute("aria-label", "Open Askly support chat"),
				t.setAttribute("aria-expanded", "false"),
				(t.innerHTML = $),
				(t.style.cssText = at(a)),
				t.addEventListener("click", L),
				t.addEventListener("mouseenter", g),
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
				m([t, o], a),
				document.body.appendChild(t),
				document.body.appendChild(o),
				window.addEventListener("message", G),
				window.addEventListener("popstate", h),
				window.addEventListener("hashchange", h),
				(d = ct(h)),
				m([t, o], a),
				(e.src = tt(u)));
		}
		function B() {
			(c = !0), m([t, o], a), h();
		}
		function G(i) {
			let z;
			try {
				z = N();
			} catch (ft) {
				console.error("Askly Widget: Invalid WIDGET_URL configuration", ft);
				return;
			}
			const ut = i.origin === window.location.origin && i.source === window,
				pt = i.origin === z && e !== null && i.source === e.contentWindow;
			if (!(!ut && !pt) && H(i.data))
				switch (i.data.type) {
					case "askly:open":
						I();
						break;
					case "askly:close":
						O();
						break;
					case "askly:toggle":
						L();
						break;
					case "askly:position":
						!p && i.data.position && ((a = i.data.position), m([t, o], a));
						break;
				}
		}
		function L() {
			s ? O() : I();
		}
		function I() {
			o &&
				t &&
				(m([t, o], a),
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
		function O() {
			o &&
				t &&
				((s = !1),
				r && (clearTimeout(r), (r = null)),
				(o.style.opacity = "0"),
				(o.style.transform = "translateY(10px)"),
				(r = setTimeout(() => {
					o && (o.style.display = "none");
				}, 300)),
				(t.innerHTML = $),
				(t.style.background = "#3b82f6"),
				t.setAttribute("aria-label", "Open Askly support chat"),
				t.setAttribute("aria-expanded", "false"),
				D("askly:close"));
		}
		function C() {
			window.removeEventListener("message", G),
				window.removeEventListener("popstate", h),
				window.removeEventListener("hashchange", h),
				d && (d(), (d = null)),
				f && (document.removeEventListener("DOMContentLoaded", f), (f = null)),
				r && (clearTimeout(r), (r = null)),
				e && (e.removeEventListener("load", B), e.remove(), (e = null)),
				o && (o.remove(), (o = null)),
				t &&
					(t.removeEventListener("click", L),
					t.removeEventListener("mouseenter", g),
					t.removeEventListener("mouseleave", W),
					t.remove(),
					(t = null)),
				(c = !1),
				(s = !1),
				(l = !1),
				n[E] === _ && (n[w] = !1);
		}
		function dt(i) {
			n[E] === _ &&
				(C(),
				i.organizationId && (u = i.organizationId),
				i.position && ((a = i.position), (p = !0)),
				(n[w] = !0),
				U());
		}
		const _ = { init: dt, show: I, hide: O, destroy: C };
		(n[E] = _), (n[w] = !0), U();
	})();
})();
