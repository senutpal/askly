import {
	isWidgetPosition,
	type WidgetPosition,
} from "@workspace/shared/post-message";

export const readPositionAttribute = (
	value: string | null,
	fallback: WidgetPosition,
): WidgetPosition => (isWidgetPosition(value) ? value : fallback);

export const applyPosition = (
	elements: Array<HTMLElement | null>,
	position: WidgetPosition,
): void => {
	const onRight = position === "bottom-right";
	for (const element of elements) {
		if (!element) continue;
		element.style.right = onRight ? "20px" : "auto";
		element.style.left = onRight ? "auto" : "20px";
	}
};

export const buttonStyles = (position: WidgetPosition): string => `
      position: fixed;
      ${position === "bottom-right" ? "right: 20px;" : "left: 20px;"}
      bottom: 20px;
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: #3b82f6;
      color: white;
      border: none;
      cursor: pointer;
      z-index: 999999;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 24px rgba(59, 130, 246, 0.35);
      transition: all 0.2s ease;
    `;

export const containerStyles = (position: WidgetPosition): string => `
      position: fixed;
      ${position === "bottom-right" ? "right: 20px;" : "left: 20px;"}
      bottom: 90px;
      width: 400px;
      height: 600px;
      max-width: calc(100vw - 40px);
      max-height: calc(100vh - 110px);
      z-index: 999998;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 4px 24px rgba(0, 0, 0, 0.15);
      display: none;
      opacity: 0;
      transform: translateY(10px);
      transition: all 0.3s ease;
    `;
