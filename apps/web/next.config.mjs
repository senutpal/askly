/** @type {import('next').NextConfig} */
const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL ?? "";
const convexOrigin = convexUrl ? new URL(convexUrl).origin : "";
const convexSocketOrigin = convexOrigin
	.replace("http:", "ws:")
	.replace("https:", "wss:");
const devEval = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";

const contentSecurityPolicy = [
	"default-src 'self'",
	"base-uri 'self'",
	"object-src 'none'",
	"form-action 'self'",
	"frame-ancestors 'none'",
	`script-src 'self' 'unsafe-inline'${devEval} https://*.clerk.accounts.dev https://*.clerk.com https://challenges.cloudflare.com https://*.protect.clerk.com`,
	"style-src 'self' 'unsafe-inline'",
	"img-src 'self' blob: data: https:",
	"font-src 'self' data:",
	`connect-src 'self' ${convexOrigin} ${convexSocketOrigin} https://*.clerk.accounts.dev https://*.clerk.com https://clerk-telemetry.com https://*.clerk-telemetry.com https://*.protect.clerk.com:* https://challenges.cloudflare.com`,
	"worker-src 'self' blob:",
	"frame-src 'self' https://challenges.cloudflare.com https://*.protect.clerk.com",
].join("; ");

const nextConfig = {
	transpilePackages: [
		"@workspace/shared",
		"@workspace/ui",
		"@workspace/backend",
	],

	compiler: {
		removeConsole:
			process.env.NODE_ENV === "production"
				? {
						exclude: ["error", "warn"],
					}
				: false,
	},

	images: {
		formats: ["image/avif", "image/webp"],
		deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
		imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
		minimumCacheTTL: 60,
	},

	experimental: {
		optimizePackageImports: [
			"@workspace/ui",
			"motion",
			"lucide-react",
			"date-fns",
		],
	},

	reactStrictMode: true,

	onDemandEntries: {
		maxInactiveAge: 25 * 1000,
		pagesBufferLength: 2,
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
					{ key: "X-Frame-Options", value: "DENY" },
					{ key: "Content-Security-Policy", value: contentSecurityPolicy },
				],
			},
		]);
	},
};

export default nextConfig;
