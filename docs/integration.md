# Widget Integration

Embed the Askly chat widget on any website with a script tag or the JavaScript API.
The loader reads a small set of data attributes, renders the launcher, and exposes
`window.AsklyWidget` for programmatic control.

## Basic integration

Add the script before the closing `</body>` tag on every page where support should
appear.

```html embed-snippet
<script
  src="https://your-domain.com/widget.js"
  data-organization-id="org_xxxxxxxx"
  data-position="bottom-right"
></script>
```

| Attribute              | Required | Description                                            |
| ---------------------- | -------- | ------------------------------------------------------ |
| `src`                  | Yes      | URL to the deployed embed loader.                      |
| `data-organization-id` | Yes      | Clerk organization ID that selects the knowledge base. |
| `data-position`        | No       | `bottom-right` (default) or `bottom-left`.             |

> [!NOTE] Finding the organization ID
> Open the Askly dashboard and go to **Configurations → Integrations**. Copy the
> organization ID shown there. It must match the organization whose documents the
> widget should search.

## Programmatic control

Once the script loads, the widget exposes a global API.

```javascript widget-api
window.AsklyWidget.init({
	organizationId: "org_xxxxxxxx",
	position: "bottom-left",
});

window.AsklyWidget.show();
window.AsklyWidget.hide();
window.AsklyWidget.destroy();
```

| Method         | Description                                                                                                     |
| -------------- | --------------------------------------------------------------------------------------------------------------- |
| `init(config)` | Re-initializes the widget with a different organization or position. Omitted options keep their current values. |
| `show()`       | Opens the chat interface.                                                                                       |
| `hide()`       | Closes the chat interface and restores the launcher.                                                            |
| `destroy()`    | Removes the widget from the DOM and cleans up listeners. Call `init({})` to render it again.                    |

> [!IMPORTANT] Theming is not an init option
> Colors, logo, font, branding, default position, and proactive triggers come from
> widget settings. Change them in the dashboard, not in the JavaScript API.

## React

Load the script after the component mounts and clean it up on unmount.

```jsx App.jsx
import { useEffect } from "react";

function App() {
	useEffect(() => {
		const script = document.createElement("script");
		script.src = "https://your-domain.com/widget.js";
		script.setAttribute("data-organization-id", "org_xxxxxxxx");
		document.body.appendChild(script);

		return () => {
			document.body.removeChild(script);
			window.AsklyWidget?.destroy();
		};
	}, []);

	return <div>Your app</div>;
}
```

## Next.js

Use the `next/script` component and a lazy strategy so the widget does not block
the first paint.

```jsx app/layout.jsx
import Script from "next/script";

export default function Layout({ children }) {
	return (
		<>
			<Script
				src="https://your-domain.com/widget.js"
				data-organization-id="org_xxxxxxxx"
				strategy="lazyOnload"
			/>
			{children}
		</>
	);
}
```

> [!TIP] Core Web Vitals
> `strategy="lazyOnload"` defers the widget until the browser is idle. Use
> `afterInteractive` instead when the launcher must appear immediately.

## Vue

Mount the script in the root component and destroy the widget before unmount.

```vue App.vue
<template>
  <div id="app">
    <!-- Your app content -->
  </div>
</template>

<script>
export default {
  mounted() {
    const script = document.createElement("script");
    script.src = "https://your-domain.com/widget.js";
    script.setAttribute("data-organization-id", "org_xxxxxxxx");
    document.body.appendChild(script);
  },
  beforeUnmount() {
    window.AsklyWidget?.destroy();
  }
}
</script>
```

## Positioning

Control placement with `data-position` or the `position` option passed to `init`.

```html position-left
<script
  src="https://your-domain.com/widget.js"
  data-organization-id="org_xxxxxxxx"
  data-position="bottom-left"
></script>
```

Use bottom-right for most sites. Use bottom-left when a back-to-top button,
shopping cart, or another floating action already occupies the right corner.

## Testing the integration

1. Reload the page and confirm the launcher appears in the configured position.
2. Open the widget and check that the greeting and suggestions match the
   organization.
3. Send a question that exists in the knowledge base and confirm the answer is
   grounded.
4. Ask a question that is not covered and confirm the fallback or escalation
   behavior.
5. Open the dashboard conversations view and confirm the test interaction appears.

## Best practices

- Load the script asynchronously so it does not block the page.
- Test on a narrow mobile viewport; the launcher must not cover navigation.
- Install the widget on every page that needs support, not only the home page.
- Use the programmatic API to hide the launcher on checkout or other flows where
  it would distract.
- Monitor analytics after launch and adjust suggestions and documents.

> [!WARNING] Production URLs
> The example `https://your-domain.com/widget.js` is a placeholder. Use the embed
> URL from your own deployment and update it when the embed loader moves to a new
> domain or CDN.
