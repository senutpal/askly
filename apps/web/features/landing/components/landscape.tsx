import styles from "../styles/landing.module.css";

export const Landscape = () => {
	return (
		<div className={styles.landscape} aria-hidden="true">
			<div className={styles.landscapeColumns}>
				<span />
				<span />
				<span />
				<span />
			</div>
			<div className={styles.landscapeArch} />
			<div className={styles.landscapeFloor} />
		</div>
	);
};
