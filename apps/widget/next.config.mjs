/** @type {import('next').NextConfig} */
const nextConfig = {
	transpilePackages: [
		"@workspace/shared",
		"@workspace/ui",
		"@workspace/backend",
	],
	eslint: {
		ignoreDuringBuilds: true,
	},
};

export default nextConfig;
