/** @type {import('next').NextConfig} */
const nextConfig = {
	transpilePackages: [
		"@workspace/shared",
		"@workspace/ui",
		"@workspace/backend",
	],
};

export default nextConfig;
