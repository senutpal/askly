/** @type {import('next').NextConfig} */
const nextConfig = {
	transpilePackages: ["@workspace/shared", "@workspace/ui"],
	eslint: {
		ignoreDuringBuilds: true,
	},
};

export default nextConfig;
