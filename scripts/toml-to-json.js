import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'fs';
import { parse } from 'toml';
import { join } from 'path';

const tomlPath = existsSync('data/church-history.toml')
	? 'data/church-history.toml'
	: 'data/test-data.toml';
const jsonPath = 'static/church-history.json';
const traditionsDir = 'data/traditions';
const detailTraditionsDir = 'data/detail-traditions';
const validDoctrineTopics = new Set([
	'authority',
	'christology',
	'creed',
	'salvation',
	'sacraments',
	'ecclesiology',
	'church-state',
	'worship',
	'spiritual-gifts',
	'eschatology'
]);

function normalizeEvents(events, validPaths, validTraditions) {
	return (events || []).map((event) => {
		const normalized = {
			...event,
			stream_traditions: Array.isArray(event.stream_traditions) ? event.stream_traditions : undefined
		};

		if (normalized.stream_path && !validPaths.has(normalized.stream_path)) {
			throw new Error(
				`Event "${normalized.id}" references unknown stream_path "${normalized.stream_path}"`
			);
		}

		if (normalized.stream_traditions) {
			for (const traditionId of normalized.stream_traditions) {
				if (!validTraditions.has(traditionId)) {
					throw new Error(
						`Event "${normalized.id}" references unknown stream_traditions entry "${traditionId}"`
					);
				}
			}
		}

		if (
			normalized.annotation_side &&
			normalized.annotation_side !== 'top' &&
			normalized.annotation_side !== 'bottom'
		) {
			throw new Error(
				`Event "${normalized.id}" has invalid annotation_side "${normalized.annotation_side}"`
			);
		}

		return normalized;
	});
}

function normalizeSplits(splits) {
	return (splits || []).map((split) => {
		if (split.topics) {
			for (const topic of split.topics) {
				if (!validDoctrineTopics.has(topic)) {
					throw new Error(`Split "${split.id}" references unknown topic "${topic}"`);
				}
			}
		}

		return split;
	});
}

try {
	// Parse main events/splits file
	const tomlContent = readFileSync(tomlPath, 'utf-8');
	const data = parse(tomlContent);

	// Parse tradition files
	const traditions = [];
	if (existsSync(traditionsDir)) {
		const files = readdirSync(traditionsDir).filter((f) => f.endsWith('.toml'));
		for (const file of files) {
			const content = readFileSync(join(traditionsDir, file), 'utf-8');
			const parsed = parse(content);
			if (parsed.tradition) {
				traditions.push({
					...parsed.tradition,
					choices: parsed.choices || []
				});
			}
		}
		// Sort traditions by start_year for consistent ordering
		traditions.sort((a, b) => a.start_year - b.start_year);
	}

	const detailTraditions = [];
	if (existsSync(detailTraditionsDir)) {
		const files = readdirSync(detailTraditionsDir).filter((f) => f.endsWith('.toml'));
		for (const file of files) {
			const content = readFileSync(join(detailTraditionsDir, file), 'utf-8');
			const parsed = parse(content);
			if (parsed.detail_tradition) {
				detailTraditions.push({
					...parsed.detail_tradition,
					aliases: parsed.detail_tradition.aliases || [],
					regions: parsed.detail_tradition.regions || []
				});
			}
		}
		detailTraditions.sort((a, b) => a.start_year - b.start_year);
	}

	for (const detailTradition of detailTraditions) {
		if (
			detailTradition.end_year !== undefined &&
			(typeof detailTradition.end_year !== 'number' ||
				detailTradition.end_year < detailTradition.start_year)
		) {
			throw new Error(
				`Detail tradition "${detailTradition.id}" has invalid end_year "${detailTradition.end_year}"`
			);
		}
	}

	const validPaths = new Set(['root']);
	for (const split of data.splits || []) {
		for (const path of split.paths || []) {
			validPaths.add(path.id);
		}
	}

	const validTraditions = new Set(traditions.map((tradition) => tradition.id));

	const output = {
		events: normalizeEvents(data.events, validPaths, validTraditions),
		splits: normalizeSplits(data.splits),
		traditions,
		detail_traditions: detailTraditions
	};

	mkdirSync('static', { recursive: true });
	writeFileSync(jsonPath, JSON.stringify(output, null, 2));

	console.log(`Converted ${tomlPath} -> ${jsonPath}`);
	console.log(`Total events: ${output.events.length}`);
	console.log(`Total splits: ${output.splits.length}`);
	console.log(`Total traditions: ${output.traditions.length}`);
	console.log(`Total detail traditions: ${output.detail_traditions.length}`);
} catch (err) {
	console.error('Error converting TOML to JSON:', err.message);
	process.exit(1);
}
