# Doctrinal Reference Research Brief

Date: 2026-03-23

## Goal

Build a research reference that captures:

- official positions held by specific traditions
- strong consensus positions visible in church leadership or public discourse
- the dominant points of view that account for roughly 90% of responses on a topic
- nuanced sub-disputes that become heated even when the main positions are otherwise close

This brief is scoped to the traditions currently modeled in the project:

- Catholic
- Eastern Orthodox
- Oriental Orthodox / Coptic / Ethiopian
- Church of the East / Syriac / Thomas Christian
- Anglican
- Lutheran
- Reformed / Presbyterian / Congregationalist
- Baptist
- Methodist
- Moravian / Waldensian
- Anabaptist
- Quaker
- Restorationist
- Adventist
- Pentecostal
- African-initiated traditions

## Working Definition Of “Top 90% Of Discussion Topics”

This is an inference to validate through research, not a final claim.

The first-pass topic clusters most likely to account for the bulk of official and public doctrinal discussion are:

1. Authority, revelation, canon, Scripture vs tradition
2. Trinity and Christology
3. Salvation, justification, sanctification, assurance
4. Church identity, apostolic succession, papacy, governance
5. Baptism
6. Eucharist / Lord’s Supper / real presence
7. Worship, liturgy, sacraments, icons, Mary, saints
8. Holy Spirit, continuationism, prophecy, tongues, healing
9. Predestination, free will, original sin, grace
10. Ministry, ordination, women in office
11. Sexual ethics, marriage, divorce, contraception, LGBTQ questions
12. Church and state, religious liberty, pacifism, just war
13. Death, heaven, hell, purgatory, prayers for the dead
14. Eschatology, millennium, tribulation, Israel, second coming
15. Creation, science, biblical interpretation, evolution
16. Social doctrine, justice, poverty, race, immigration, public morality

## Research Output Schema

For each topic, capture:

- `topic_id`
- `topic_title`
- `core_question`
- `why_people_argue_about_it`
- `dominant_positions`
- `positions_covering_90_percent_of_responses`
- `heated_sub_disputes_within_nearby_positions`
- `tradition_positions`
- `official_sources`
- `public_discourse_sources`
- `confidence`
- `notes_on_scope`

For each dominant position, capture:

- short label
- plain-language description
- which traditions officially hold it
- which traditions commonly lean toward it without one single binding statement
- terms of art used by insiders
- the main objections raised by rival positions

For each tradition/topic pairing, capture:

- `status`: official / confessional / magisterial / synodical / common-consensus / contested / unclear
- `position_summary`
- `source_links`
- `important_internal_divides`

## Source Tiers

Use multiple tiers and keep them clearly separated.

Tier 1: Official church sources

- church websites
- catechisms
- confessions
- synod or assembly resolutions
- councils, decrees, canons, encyclicals, pastoral letters
- statements of faith
- official FAQ or doctrine pages

Tier 2: Recognized teaching summaries

- seminary summaries
- denominational handbooks
- bishops’ conferences
- trusted educational explainers from official institutions

Tier 3: High-signal public discourse

- theology forums
- denominational discussion boards
- popular apologetics and debate sites
- clergy Q&A pages

Tier 4: Broad public discourse

- Reddit
- YouTube debate transcripts
- podcasts with transcripts
- public interviews and debate clips

Tier 5: Comparative and secondary synthesis

- academic summaries
- encyclopedia entries
- church history references

## Research Rules

- Prefer official sources when a tradition has a binding statement.
- Do not flatten “official teaching” and “popular member opinion” into the same category.
- When the same tradition has multiple centers of authority, note that structure explicitly.
- When public debate overstates a difference, mark it.
- When a small nuance generates large conflict, mark it separately as a “heated near-agreement.”
- Capture both inter-tradition and intra-tradition disputes.

## High-Value Heated Near-Agreements To Watch For

- sacramental presence language within traditions that all reject “mere symbolism”
- justification language where all sides affirm grace but dispute formulation
- episcopacy and apostolic succession claims among traditions with otherwise overlapping liturgy
- charismatic gifts among traditions that all affirm the Holy Spirit’s ongoing work
- women in ministry distinctions between deacons, presbyters, bishops, pastors, teachers
- sexual-ethics overlap where the fight is about pastoral application, not the broad moral frame
- icon / saint / Mary distinctions where outsiders collapse several positions into one
- predestination disputes between positions that all affirm both grace and responsibility

## Initial Deliverable Order

Phase 1:

- validate the top discussion-topic clusters
- identify the 2-5 dominant response patterns per topic
- collect authoritative source anchors for each major tradition

Phase 2:

- expand tradition-by-topic reference entries
- flag internal disagreements and “nearly same but still heated” nuances

Phase 3:

- convert the research into app-friendly structured data
- map topics onto splits, later developments, and compare-mode explanations
