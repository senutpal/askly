export const AuthLayout = ({ children }: { children: React.ReactNode }) => {
	return (
		<div className="flex min-h-screen min-w-full flex-col items-center justify-center gap-6 px-6 py-10">
			{children}
		</div>
	);
};
