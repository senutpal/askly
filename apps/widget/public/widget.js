(function () {
	"use strict";
	const C = [
			"askly:open",
			"askly:close",
			"askly:toggle",
			"askly:position",
			"askly:page",
		],
		z = ["bottom-right", "bottom-left"],
		L = (n) => typeof n == "string" && z.includes(n),
		F = (n, e, o, t, s) => ({
			v: 1,
			type: n,
			...(t ? { pageUrl: t } : {}),
			...(s ? { pageTitle: s } : {}),
		}),
		Y = (n) => {
			if (typeof n != "object" || n === null) return !1;
			const {
				v: e,
				type: o,
				challengeToken: t,
				position: s,
				pageUrl: r,
				pageTitle: c,
			} = n;
			return (
				e === 1 &&
				typeof o == "string" &&
				C.includes(o) &&
				(t === void 0 || typeof t == "string") &&
				(s === void 0 || L(s)) &&
				(r === void 0 || typeof r == "string") &&
				(c === void 0 || typeof c == "string")
			);
		},
		m = {
			WIDGET_URL: "https://askly-widget.vercel.app",
			DEFAULT_POSITION: "bottom-right",
		},
		_ = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="white" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
</svg>`,
		H = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <line x1="18" y1="6" x2="6" y2="18"></line>
  <line x1="6" y1="6" x2="18" y2="18"></line>
</svg>`,
		K = "AsklyWidget",
		g = "__asklyWidgetInstance",
		j = "askly-widget-button",
		V = "askly-widget-container",
		w = "data-organization-id",
		q = "data-position",
		Z = () => window,
		X = () => {
			const n = document.currentScript;
			return n?.getAttribute(w)
				? n
				: (Array.from(document.querySelectorAll(`script[${w}]`))[0] ?? null);
		},
		J = () => ({ pageUrl: window.location.href, pageTitle: document.title }),
		O = () => new URL(m.WIDGET_URL).origin,
		Q = (n) => {
			if (!n) throw new Error("Askly Widget: organization id is required");
			const e = new URLSearchParams();
			return (
				e.append("organizationId", n),
				e.append("hostOrigin", window.location.origin),
				`${m.WIDGET_URL}?${e.toString()}`
			);
		},
		R = (n, e, o, t) => {
			if (!(!e || !n?.contentWindow))
				try {
					const s = F(o, void 0, void 0, t?.pageUrl, t?.pageTitle);
					n.contentWindow.postMessage(s, O());
				} catch {
					return;
				}
		},
		tt = (n, e) => {
			R(n, e, "askly:page", J());
		},
		et = 2147483647,
		nt = 2147483646,
		ot = "env(safe-area-inset-top, 0px)",
		E = "env(safe-area-inset-bottom, 0px)",
		b = "env(safe-area-inset-left, 0px)",
		A = "env(safe-area-inset-right, 0px)",
		p = "20px",
		it = `calc(${p} + ${E})`,
		st = `calc(90px + ${E})`,
		$ = (n) =>
			n === "bottom-right"
				? `right: calc(${p} + ${A}); left: auto;`
				: `left: calc(${p} + ${b}); right: auto;`,
		f = (n, e) => {
			const o = e === "bottom-right";
			for (const t of n)
				t &&
					((t.style.right = o ? `calc(${p} + ${A})` : "auto"),
					(t.style.left = o ? "auto" : `calc(${p} + ${b})`));
		},
		at = (n) => `
      position: fixed;
      ${$(n)}
      bottom: ${it};
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: #3b82f6;
      color: white;
      border: none;
      cursor: pointer;
      z-index: ${et};
      isolation: isolate;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 24px rgba(59, 130, 246, 0.35);
      transition: all 0.2s ease;
    `,
		rt = (n) => `
      position: fixed;
      ${$(n)}
      bottom: ${st};
      width: 400px;
      height: 600px;
      max-width: calc(100vw - 40px - ${b} - ${A});
      max-height: calc(100vh - 110px);
      max-height: calc(100dvh - 110px - ${ot} - ${E});
      z-index: ${nt};
      isolation: isolate;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 4px 24px rgba(0, 0, 0, 0.15);
      display: none;
      opacity: 0;
      transform: translateY(10px);
      transition: all 0.3s ease;
    `,
		lt = (n) => {
			const e = window.history,
				o = e.pushState,
				t = e.replaceState,
				s = function (...a) {
					const d = o.apply(this, a);
					return n(), d;
				},
				r = function (...a) {
					const d = t.apply(this, a);
					return n(), d;
				};
			return (
				(e.pushState = s),
				(e.replaceState = r),
				() => {
					e.pushState === s && (e.pushState = o),
						e.replaceState === r && (e.replaceState = t);
				}
			);
		};
	(() => {
		const n = Z();
		if (n[g]) return;
		let e = null,
			o = null,
			t = null,
			s = !1,
			r = !1,
			c = !1,
			a = null,
			d = null,
			l = m.DEFAULT_POSITION,
			T = !1,
			h = null,
			y = null;
		const N = () => {
				t && (t.style.transform = "scale(1.05)");
			},
			M = () => {
				t && (t.style.transform = "scale(1)");
			},
			v = X();
		if (v) {
			d = v.getAttribute(w);
			const i = v.getAttribute(q);
			L(i) && ((l = i), (T = !0));
		}
		if (!d) {
			console.error("Askly Widget: data-organization-id attribute is required");
			return;
		}
		function W(i) {
			R(e, r, i);
		}
		function u() {
			tt(e, r);
		}
		function D() {
			document.readyState === "loading"
				? ((h = S),
					document.addEventListener("DOMContentLoaded", S, { once: !0 }))
				: S();
		}
		function S() {
			c ||
				((c = !0),
				(t = document.createElement("button")),
				(t.id = j),
				(t.type = "button"),
				t.setAttribute("aria-label", "Open Askly support chat"),
				t.setAttribute("aria-expanded", "false"),
				(t.innerHTML = _),
				(t.style.cssText = at(l)),
				t.addEventListener("click", k),
				t.addEventListener("mouseenter", N),
				t.addEventListener("mouseleave", M),
				(o = document.createElement("div")),
				(o.id = V),
				(o.style.cssText = rt(l)),
				(e = document.createElement("iframe")),
				(e.title = "Askly support chat"),
				(e.loading = "eager"),
				e.setAttribute(
					"sandbox",
					"allow-scripts allow-forms allow-same-origin allow-popups",
				),
				(e.style.cssText = "width: 100%; height: 100%; border: none;"),
				(e.allow = "microphone; clipboard-read; clipboard-write"),
				e.addEventListener("load", P),
				o.appendChild(e),
				f([t, o], l),
				document.body.appendChild(t),
				document.body.appendChild(o),
				window.addEventListener("message", U),
				window.addEventListener("popstate", u),
				window.addEventListener("hashchange", u),
				(y = lt(u)),
				f([t, o], l),
				(e.src = Q(d)));
		}
		function P() {
			(r = !0), f([t, o], l), u();
		}
		function U(i) {
			let B;
			try {
				B = O();
			} catch (ft) {
				console.error("Askly Widget: Invalid WIDGET_URL configuration", ft);
				return;
			}
			const ut = i.origin === window.location.origin && i.source === window,
				pt = i.origin === B && e !== null && i.source === e.contentWindow;
			if (!(!ut && !pt) && Y(i.data))
				switch (i.data.type) {
					case "askly:open":
						x();
						break;
					case "askly:close":
						I();
						break;
					case "askly:toggle":
						k();
						break;
					case "askly:position":
						!T && i.data.position && ((l = i.data.position), f([t, o], l));
						break;
				}
		}
		function k() {
			s ? I() : x();
		}
		function x() {
			o &&
				t &&
				(f([t, o], l),
				(s = !0),
				a && (clearTimeout(a), (a = null)),
				(o.style.display = "block"),
				(a = setTimeout(() => {
					o && ((o.style.opacity = "1"), (o.style.transform = "translateY(0)"));
				}, 10)),
				(t.innerHTML = H),
				t.setAttribute("aria-label", "Close Askly support chat"),
				t.setAttribute("aria-expanded", "true"),
				W("askly:open"));
		}
		function I() {
			o &&
				t &&
				((s = !1),
				a && (clearTimeout(a), (a = null)),
				(o.style.opacity = "0"),
				(o.style.transform = "translateY(10px)"),
				(a = setTimeout(() => {
					o && (o.style.display = "none");
				}, 300)),
				(t.innerHTML = _),
				(t.style.background = "#3b82f6"),
				t.setAttribute("aria-label", "Open Askly support chat"),
				t.setAttribute("aria-expanded", "false"),
				W("askly:close"));
		}
		function G() {
			window.removeEventListener("message", U),
				window.removeEventListener("popstate", u),
				window.removeEventListener("hashchange", u),
				y && (y(), (y = null)),
				h && (document.removeEventListener("DOMContentLoaded", h), (h = null)),
				a && (clearTimeout(a), (a = null)),
				e && (e.removeEventListener("load", P), e.remove(), (e = null)),
				o && (o.remove(), (o = null)),
				t &&
					(t.removeEventListener("click", k),
					t.removeEventListener("mouseenter", N),
					t.removeEventListener("mouseleave", M),
					t.remove(),
					(t = null)),
				(r = !1),
				(s = !1),
				(c = !1),
				(n[g] = !1);
		}
		function ct(i) {
			G(),
				i.organizationId && (d = i.organizationId),
				i.position && ((l = i.position), (T = !0)),
				(n[g] = !0),
				D();
		}
		const dt = { init: ct, show: x, hide: I, destroy: G };
		(n[K] = dt), (n[g] = !0), D();
	})();
})();
