/** @type {import('next').NextConfig} */
const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL ?? "";
const convexOrigin = convexUrl ? new URL(convexUrl).origin : "";
const convexSocketOrigin = convexOrigin
	.replace("http:", "ws:")
	.replace("https:", "wss:");

const contentSecurityPolicy = [
	"default-src 'self'",
	"base-uri 'self'",
	"object-src 'none'",
	"form-action 'self'",
	"frame-ancestors *",
	"script-src 'self' 'unsafe-inline' 'unsafe-eval'",
	"style-src 'self' 'unsafe-inline'",
	"img-src 'self' blob: data: https:",
	"font-src 'self' data:",
	`connect-src 'self' ${convexOrigin} ${convexSocketOrigin} https://api.vapi.ai https://*.daily.co https://*.dailywebrtc.com https://*.dailywebrtc.net wss://api.vapi.ai wss://*.daily.co wss://*.dailywebrtc.com wss://*.dailywebrtc.net`,
	"worker-src 'self' blob:",
	"media-src 'self' blob: data:",
	"frame-src 'self'",
].join("; ");

const nextConfig = {
	transpilePackages: [
		"@workspace/shared",
		"@workspace/ui",
		"@workspace/backend",
	],

	experimental: {
		optimizePackageImports: [
			"@workspace/ui",
			"motion",
			"lucide-react",
			"date-fns",
		],
	},

	headers() {
		return Promise.resolve([
			{
				source: "/:path*",
				headers: [
					{ key: "X-Content-Type-Options", value: "nosniff" },
					{
						key: "Referrer-Policy",
						value: "strict-origin-when-cross-origin",
					},
					{ key: "Content-Security-Policy", value: contentSecurityPolicy },
				],
			},
		]);
	},
};

export default nextConfig;
