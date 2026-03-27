import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import { parse } from 'toml';

const doctrineRoot = 'data/doctrine';
const jsonPath = 'static/doctrine-reference.json';
const validRegionIds = new Set([
	'united-states',
	'latin-america',
	'europe',
	'middle-east',
	'africa',
	'india',
	'korea',
	'east-asia',
	'oceania'
]);

function listFiles(dir, extension) {
	if (!existsSync(dir)) return [];

	const entries = readdirSync(dir, { withFileTypes: true });
	return entries.flatMap((entry) => {
		const fullPath = join(dir, entry.name);
		if (entry.isDirectory()) {
			return listFiles(fullPath, extension);
		}

		return entry.name.endsWith(extension) ? [fullPath] : [];
	});
}

function parseTomlFile(filePath) {
	return parse(readFileSync(filePath, 'utf-8'));
}

function readDoctrineMarkdown(relativePath) {
	if (!relativePath) {
		throw new Error('Doctrine markdown path is required but missing.');
	}

	const fullPath = join(doctrineRoot, relativePath);
	if (!existsSync(fullPath)) {
		throw new Error(`Missing doctrine markdown file "${relativePath}"`);
	}

	return readFileSync(fullPath, 'utf-8').trim();
}

function readManifest() {
	const parsed = parseTomlFile(join(doctrineRoot, 'manifest.toml'));
	if (!parsed.atlas?.id) {
		throw new Error('Doctrine manifest must define [atlas].id');
	}
	return parsed.atlas;
}

function readAuthorityProfiles() {
	return listFiles(join(doctrineRoot, 'authority-profiles'), '.toml').map((filePath) => {
		const parsed = parseTomlFile(filePath);
		if (!parsed.profile?.id) {
			throw new Error(`Authority profile file "${filePath}" is missing [profile].id`);
		}

		return {
			...parsed.profile,
			source_preferences: parsed.source_preferences || []
		};
	});
}

function readSources() {
	return listFiles(join(doctrineRoot, 'sources'), '.toml').map((filePath) => {
		const parsed = parseTomlFile(filePath);
		if (!parsed.source?.id) {
			throw new Error(`Source file "${filePath}" is missing [source].id`);
		}
		return parsed.source;
	});
}

function readTopics() {
	return listFiles(join(doctrineRoot, 'topics'), '.toml').map((filePath) => {
		const parsed = parseTomlFile(filePath);
		if (!parsed.topic?.id) {
			throw new Error(`Topic file "${filePath}" is missing [topic].id`);
		}
		if (!parsed.topic.brief_path) {
			throw new Error(`Topic "${parsed.topic.id}" is missing brief_path`);
		}

		return {
			...parsed.topic,
			state: parsed.topic.state || 'active',
			brief_markdown: readDoctrineMarkdown(parsed.topic.brief_path)
		};
	});
}

function readViewpointFamilies() {
	return listFiles(join(doctrineRoot, 'viewpoint-families'), '.toml').flatMap((filePath) => {
		const parsed = parseTomlFile(filePath);
		if (!parsed.topic_id) {
			throw new Error(`Viewpoint family file "${filePath}" is missing topic_id`);
		}

		return (parsed.families || []).map((family) => ({
			...family,
			topic_id: parsed.topic_id
		}));
	});
}

function readPositions() {
	return listFiles(join(doctrineRoot, 'positions'), '.toml').map((filePath) => {
		const parsed = parseTomlFile(filePath);
		if (!parsed.position?.id) {
			throw new Error(`Position file "${filePath}" is missing [position].id`);
		}
		if (!parsed.position.body_path) {
			throw new Error(`Position "${parsed.position.id}" is missing body_path`);
		}

		return {
			...parsed.position,
			body_markdown: readDoctrineMarkdown(parsed.position.body_path),
			internal_nuances: parsed.internal_nuances || []
		};
	});
}

function readNearAgreements() {
	return listFiles(join(doctrineRoot, 'near-agreements'), '.toml').map((filePath) => {
		const parsed = parseTomlFile(filePath);
		if (!parsed.note?.id) {
			throw new Error(`Near-agreement file "${filePath}" is missing [note].id`);
		}
		if (!parsed.note.body_path) {
			throw new Error(`Near-agreement "${parsed.note.id}" is missing body_path`);
		}

		return {
			...parsed.note,
			body_markdown: readDoctrineMarkdown(parsed.note.body_path)
		};
	});
}

function readRegionalMovements() {
	return listFiles(join(doctrineRoot, 'regional-movements'), '.toml').map((filePath) => {
		const parsed = parseTomlFile(filePath);
		if (!parsed.movement?.id) {
			throw new Error(`Regional movement file "${filePath}" is missing [movement].id`);
		}
		if (!parsed.movement.body_path) {
			throw new Error(`Regional movement "${parsed.movement.id}" is missing body_path`);
		}

		return {
			...parsed.movement,
			tradition_ids: parsed.movement.tradition_ids || [],
			topic_ids: parsed.movement.topic_ids || [],
			source_ids: parsed.movement.source_ids || [],
			body_markdown: readDoctrineMarkdown(parsed.movement.body_path)
		};
	});
}

function readTraditionContexts() {
	return listFiles(join(doctrineRoot, 'tradition-contexts'), '.toml').map((filePath) => {
		const parsed = parseTomlFile(filePath);
		if (!parsed.context?.id) {
			throw new Error(`Tradition context file "${filePath}" is missing [context].id`);
		}

		return {
			...parsed.context,
			descriptor_tags: parsed.context.descriptor_tags || [],
			geography_weights: parsed.geography_weights || []
		};
	});
}

function assertUnique(items, label) {
	const seen = new Set();
	for (const item of items) {
		if (seen.has(item.id)) {
			throw new Error(`Duplicate ${label} id "${item.id}"`);
		}
		seen.add(item.id);
	}
}

function assertAllExist(ids, knownIds, label, ownerId) {
	for (const id of ids || []) {
		if (!knownIds.has(id)) {
			throw new Error(`${label} "${ownerId}" references unknown id "${id}"`);
		}
	}
}

try {
	const manifest = readManifest();
	const authorityProfiles = readAuthorityProfiles();
	const sources = readSources();
	const topics = readTopics();
	const viewpointFamilies = readViewpointFamilies();
	const positions = readPositions();
	const nearAgreements = readNearAgreements();
	const regionalMovements = readRegionalMovements();
	const traditionContexts = readTraditionContexts();

	assertUnique(authorityProfiles, 'authority profile');
	assertUnique(sources, 'source');
	assertUnique(topics, 'topic');
	assertUnique(viewpointFamilies, 'viewpoint family');
	assertUnique(positions, 'position');
	assertUnique(nearAgreements, 'near-agreement');
	assertUnique(regionalMovements, 'regional movement');
	assertUnique(traditionContexts, 'tradition context');

	const authorityProfileIds = new Set(authorityProfiles.map((profile) => profile.id));
	const traditionIds = new Set(authorityProfiles.map((profile) => profile.tradition_id));
	const sourceIds = new Set(sources.map((source) => source.id));
	const topicIds = new Set(topics.map((topic) => topic.id));
	const viewpointFamilyIds = new Set(viewpointFamilies.map((family) => family.id));
	const positionIds = new Set(positions.map((position) => position.id));
	const nearAgreementIds = new Set(nearAgreements.map((note) => note.id));

	for (const topic of topics) {
		if (!['active', 'draft'].includes(topic.state)) {
			throw new Error(`Topic "${topic.id}" has invalid state "${topic.state}"`);
		}
		assertAllExist(topic.dominant_viewpoint_family_ids, viewpointFamilyIds, 'Topic', topic.id);
		assertAllExist(topic.heated_near_agreement_ids, nearAgreementIds, 'Topic', topic.id);
	}

	for (const family of viewpointFamilies) {
		assertAllExist([family.topic_id], topicIds, 'Viewpoint family', family.id);
	}

	for (const position of positions) {
		assertAllExist([position.topic_id], topicIds, 'Position', position.id);
		assertAllExist([position.authority_profile_id], authorityProfileIds, 'Position', position.id);
		assertAllExist(position.family_ids, viewpointFamilyIds, 'Position', position.id);
		assertAllExist(position.basis_source_ids, sourceIds, 'Position', position.id);
		assertAllExist(position.cross_source_ids, sourceIds, 'Position', position.id);
		assertAllExist(position.hot_nuance_ids, nearAgreementIds, 'Position', position.id);
	}

	for (const note of nearAgreements) {
		assertAllExist([note.topic_id], topicIds, 'Near-agreement', note.id);
		assertAllExist(note.position_ids, positionIds, 'Near-agreement', note.id);
	}

	for (const movement of regionalMovements) {
		assertAllExist(movement.tradition_ids, traditionIds, 'Regional movement', movement.id);
		assertAllExist(movement.topic_ids, topicIds, 'Regional movement', movement.id);
		assertAllExist(movement.source_ids, sourceIds, 'Regional movement', movement.id);
	}

	for (const context of traditionContexts) {
		assertAllExist([context.tradition_id], traditionIds, 'Tradition context', context.id);
		if (!validRegionIds.has(context.origin_region_id)) {
			throw new Error(
				`Tradition context "${context.id}" references unknown origin_region_id "${context.origin_region_id}"`
			);
		}

		for (const weight of context.geography_weights || []) {
			if (!validRegionIds.has(weight.region_id)) {
				throw new Error(
					`Tradition context "${context.id}" references unknown geography region "${weight.region_id}"`
				);
			}

			if (typeof weight.weight !== 'number' || weight.weight < 0 || weight.weight > 1) {
				throw new Error(
					`Tradition context "${context.id}" has invalid geography weight for "${weight.region_id}"`
				);
			}
		}

		if (
			typeof context.continuity_strength !== 'number' ||
			context.continuity_strength < 0 ||
			context.continuity_strength > 1
		) {
			throw new Error(`Tradition context "${context.id}" has invalid continuity_strength`);
		}
	}

	const compiledTopics = topics.map((topic) => ({
		...topic,
		viewpoint_families: viewpointFamilies.filter((family) => family.topic_id === topic.id),
		positions: positions.filter((position) => position.topic_id === topic.id),
		near_agreements: nearAgreements.filter((note) => note.topic_id === topic.id)
	}));

	const output = {
		manifest,
		generated_at: new Date().toISOString(),
		authority_profiles: authorityProfiles,
		sources,
		topics: compiledTopics,
		regional_movements: regionalMovements,
		tradition_contexts: traditionContexts
	};

	mkdirSync('static', { recursive: true });
	writeFileSync(jsonPath, JSON.stringify(output, null, 2));

	console.log(`Compiled ${doctrineRoot} -> ${jsonPath}`);
	console.log(`Authority profiles: ${authorityProfiles.length}`);
	console.log(`Sources: ${sources.length}`);
	console.log(`Topics: ${compiledTopics.length}`);
	console.log(`Positions: ${positions.length}`);
	console.log(`Near-agreements: ${nearAgreements.length}`);
	console.log(`Regional movements: ${regionalMovements.length}`);
	console.log(`Tradition contexts: ${traditionContexts.length}`);
} catch (err) {
	console.error('Error compiling doctrine atlas:', err.message);
	process.exit(1);
}
