/** @type {import('next').NextConfig} */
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
};

export default nextConfig;
