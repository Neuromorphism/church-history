import type { DoctrineReference } from '$lib/doctrine-types';

export async function loadDoctrineReference(): Promise<DoctrineReference> {
	const response = await fetch('/doctrine-reference.json');
	if (!response.ok) {
		throw new Error(`Failed to load doctrine reference: ${response.status}`);
	}

	return (await response.json()) as DoctrineReference;
}
