import {
	isWidgetPosition,
	type WidgetPosition,
} from "@workspace/shared/post-message";

export const BUTTON_Z_INDEX = 2147483647;
export const CONTAINER_Z_INDEX = 2147483646;

const SAFE_AREA_TOP = "env(safe-area-inset-top, 0px)";
const SAFE_AREA_BOTTOM = "env(safe-area-inset-bottom, 0px)";
const SAFE_AREA_LEFT = "env(safe-area-inset-left, 0px)";
const SAFE_AREA_RIGHT = "env(safe-area-inset-right, 0px)";
const EDGE = "20px";
const BUTTON_BOTTOM = `calc(${EDGE} + ${SAFE_AREA_BOTTOM})`;
const CONTAINER_BOTTOM = `calc(90px + ${SAFE_AREA_BOTTOM})`;

const sideStyles = (position: WidgetPosition): string =>
	position === "bottom-right"
		? `right: calc(${EDGE} + ${SAFE_AREA_RIGHT}); left: auto;`
		: `left: calc(${EDGE} + ${SAFE_AREA_LEFT}); right: auto;`;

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
		element.style.right = onRight
			? `calc(${EDGE} + ${SAFE_AREA_RIGHT})`
			: "auto";
		element.style.left = onRight ? "auto" : `calc(${EDGE} + ${SAFE_AREA_LEFT})`;
	}
};

export const buttonStyles = (position: WidgetPosition): string => `
      position: fixed;
      ${sideStyles(position)}
      bottom: ${BUTTON_BOTTOM};
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: #3b82f6;
      color: white;
      border: none;
      cursor: pointer;
      z-index: ${BUTTON_Z_INDEX};
      isolation: isolate;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 24px rgba(59, 130, 246, 0.35);
      transition: all 0.2s ease;
    `;

export const containerStyles = (position: WidgetPosition): string => `
      position: fixed;
      ${sideStyles(position)}
      bottom: ${CONTAINER_BOTTOM};
      width: 400px;
      height: 600px;
      max-width: calc(100vw - 40px - ${SAFE_AREA_LEFT} - ${SAFE_AREA_RIGHT});
      max-height: calc(100vh - 110px);
      max-height: calc(100dvh - 110px - ${SAFE_AREA_TOP} - ${SAFE_AREA_BOTTOM});
      z-index: ${CONTAINER_Z_INDEX};
      isolation: isolate;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 4px 24px rgba(0, 0, 0, 0.15);
      display: none;
      opacity: 0;
      transform: translateY(10px);
      transition: all 0.3s ease;
    `;
