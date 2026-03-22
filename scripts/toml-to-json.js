import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'fs';
import { parse } from 'toml';
import { join } from 'path';

const tomlPath = existsSync('data/church-history.toml')
	? 'data/church-history.toml'
	: 'data/test-data.toml';
const jsonPath = 'static/church-history.json';
const traditionsDir = 'data/traditions';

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

	const output = {
		events: data.events || [],
		splits: data.splits || [],
		traditions
	};

	mkdirSync('static', { recursive: true });
	writeFileSync(jsonPath, JSON.stringify(output, null, 2));

	console.log(`Converted ${tomlPath} -> ${jsonPath}`);
	console.log(`Total events: ${output.events.length}`);
	console.log(`Total splits: ${output.splits.length}`);
	console.log(`Total traditions: ${output.traditions.length}`);
} catch (err) {
	console.error('Error converting TOML to JSON:', err.message);
	process.exit(1);
}
