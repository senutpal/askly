export const Logo = ({ size }: { size: number }) => {
	return (
		<svg
			width={size}
			height={size}
			viewBox="0 0 24 24"
			fill="none"
			aria-hidden="true"
			focusable="false"
		>
			<rect
				x="0.5"
				y="0.5"
				width="23"
				height="23"
				rx="6.5"
				fill="#5e6ad2"
				stroke="rgb(255 255 255 / 0.18)"
			/>
			<path
				d="M7.4 16.8 12 7.2l4.6 9.6M9.6 13.1h4.8"
				stroke="#ffffff"
				strokeWidth="1.7"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</svg>
	);
};
