import { yearLabel as modelYearLabel } from './model';

function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value));
}

export function yearLabel(year: number): string {
	return modelYearLabel(year);
}

export function describeLinePath(x1: number, x2: number, y: number, parentY: number): string {
	if (Math.abs(parentY - y) < 1 || x2 - x1 < 8) {
		return `M ${x1} ${y} L ${x2} ${y}`;
	}

	const join = clamp((x2 - x1) * 0.42, 18, 58);
	const endCurveX = Math.min(x2, x1 + join);

	if (endCurveX >= x2) {
		return `M ${x1} ${parentY} C ${x1 + join * 0.35} ${parentY}, ${x1 + join * 0.7} ${y}, ${x2} ${y}`;
	}

	return `M ${x1} ${parentY} C ${x1 + join * 0.35} ${parentY}, ${x1 + join * 0.7} ${y}, ${endCurveX} ${y} L ${x2} ${y}`;
}

export function describeRibbonPath(
	x1: number,
	x2: number,
	y: number,
	parentY: number,
	thickness: number
): string {
	const half = thickness / 2;

	if (Math.abs(parentY - y) < 1 || x2 - x1 < 8) {
		return `M ${x1} ${y - half} L ${x2} ${y - half} L ${x2} ${y + half} L ${x1} ${y + half} Z`;
	}

	const join = clamp((x2 - x1) * 0.42, 18, 58);
	const endCurveX = Math.min(x2, x1 + join);

	if (endCurveX >= x2) {
		return [
			`M ${x1} ${parentY - half}`,
			`C ${x1 + join * 0.35} ${parentY - half}, ${x1 + join * 0.7} ${y - half}, ${x2} ${y - half}`,
			`L ${x2} ${y + half}`,
			`C ${x1 + join * 0.7} ${y + half}, ${x1 + join * 0.35} ${parentY + half}, ${x1} ${parentY + half}`,
			'Z'
		].join(' ');
	}

	return [
		`M ${x1} ${parentY - half}`,
		`C ${x1 + join * 0.35} ${parentY - half}, ${x1 + join * 0.7} ${y - half}, ${endCurveX} ${y - half}`,
		`L ${x2} ${y - half}`,
		`L ${x2} ${y + half}`,
		`L ${endCurveX} ${y + half}`,
		`C ${x1 + join * 0.7} ${y + half}, ${x1 + join * 0.35} ${parentY + half}, ${x1} ${parentY + half}`,
		'Z'
	].join(' ');
}
