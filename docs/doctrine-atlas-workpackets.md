# Doctrine Atlas Work Packets

This file records the first parallel expansion split for the doctrine atlas.

Current atlas coverage:
- Topics implemented: `authority-revelation`, `church-order`, `eucharist`
- Traditions covered in compiled positions: `catholic`, `anglican`, `baptist`
- Uncovered main traditions from `static/church-history.json`:
  - `church-of-east`
  - `eastern-orthodox`
  - `oriental-orthodox`
  - `syriac`
  - `coptic`
  - `thomas-christian`
  - `ethiopian`
  - `waldensian`
  - `moravian`
  - `lutheran`
  - `reformed`
  - `anabaptist`
  - `presbyterian`
  - `congregationalist`
  - `quaker`
  - `methodist`
  - `restoration`
  - `adventist`
  - `african-initiated`
  - `pentecostal`

Shared constraints for all packets:
- Stay within current topic ids: `authority-revelation`, `church-order`, `eucharist`
- Use only existing family ids
- Prefer authoritative sources first
- Use tradition-specific source files with tradition-prefixed ids
- Create both TOML metadata and Markdown body files
- If a tradition does not fit a family exactly, document that in `internal_nuances` and body markdown instead of inventing new family ids in this pass

## Packet A: Ancient / Apostolic East

Traditions:
- `church-of-east`
- `eastern-orthodox`
- `oriental-orthodox`
- `syriac`
- `coptic`
- `thomas-christian`
- `ethiopian`

Own only:
- `data/doctrine/authority-profiles/<tradition>.toml`
- `data/doctrine/tradition-contexts/<tradition>.toml`
- `data/doctrine/positions/authority-revelation/<tradition>.toml`
- `data/doctrine/positions/church-order/<tradition>.toml`
- `data/doctrine/positions/eucharist/<tradition>.toml`
- `data/doctrine/briefs/positions/authority-revelation/<tradition>.md`
- `data/doctrine/briefs/positions/church-order/<tradition>.md`
- `data/doctrine/briefs/positions/eucharist/<tradition>.md`
- any new `data/doctrine/sources/*.toml` files prefixed with the owned tradition ids

## Packet B: Confessional / Reformation Families

Traditions:
- `waldensian`
- `moravian`
- `lutheran`
- `reformed`
- `presbyterian`
- `congregationalist`

Own only the same file pattern as Packet A, restricted to these tradition ids.

## Packet C: Radical / Free Church Families

Traditions:
- `anabaptist`
- `quaker`

Own only the same file pattern as Packet A, restricted to these tradition ids.

## Packet D: Wesleyan / Restoration / Adventist

Traditions:
- `methodist`
- `restoration`
- `adventist`

Own only the same file pattern as Packet A, restricted to these tradition ids.

## Packet E: Pentecostal / African-Initiated

Traditions:
- `pentecostal`
- `african-initiated`

Own only the same file pattern as Packet A, restricted to these tradition ids.

## Follow-on Work

After all packets land:
- run `npm run doctrine`
- verify every top-level tradition has a position for all three topics
- decide whether the coarse family ids need to be expanded for Eastern, Oriental, and Restorationist nuance
- expand the topic set beyond the first three top-90-percent topics
