import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { parse } from 'toml';

const doctrineRoot = 'data/doctrine';
const targetTopicIds = [
	'baptism',
	'salvation-justification',
	'spiritual-gifts',
	'canon-and-deuterocanon',
	'christology-and-two-natures',
	'trinity-creeds-and-councils',
	'mary-saints-and-icons',
	'liturgy-calendar-and-sacred-space',
	'ministry-ordination-and-women-in-office',
	'predestination-election-and-free-will',
	'sacramental-economy-and-rite-count',
	'church-state-and-establishment',
	'last-things-millennium-and-israel',
	'marriage-sexuality-and-gender'
];

const traditionSourceIds = {
	catholic: ['catechism-catholic-church', 'dei-verbum'],
	'eastern-orthodox': ['eastern-orthodox-oca-orthodox-faith', 'eastern-orthodox-oca-tradition'],
	'oriental-orthodox': ['coptic-orthodox-metropolis'],
	coptic: ['coptic-orthodox-metropolis'],
	syriac: ['syriac-orthodox-patriarchate'],
	ethiopian: ['ethiopian-tewahedo-mahibere-kidusan'],
	'thomas-christian': ['thomas-christian-malankara-representative'],
	'church-of-east': ['church-of-east-assyrian-church-official', 'church-of-east-about-us'],
	anglican: ['thirty-nine-articles', 'chicago-lambeth-quadrilateral'],
	lutheran: ['lutheran-augsburg-confession', 'lutheran-small-catechism'],
	reformed: ['reformed-belgic-confession', 'reformed-heidelberg-catechism'],
	presbyterian: ['presbyterian-westminster-confession', 'presbyterian-book-of-order'],
	congregationalist: ['congregationalist-savoy-declaration', 'congregationalist-cccc-statement'],
	baptist: ['baptist-faith-message-2000', 'founders-1689-holy-scriptures'],
	anabaptist: ['anabaptist-dordrecht-confession', 'anabaptist-mennonite-usa-confession'],
	methodist: ['methodist-articles-of-religion', 'methodist-holy-mystery'],
	moravian: ['moravian-ground-of-unity', 'moravian-book-of-order'],
	pentecostal: ['pentecostal-assemblies-of-god-fundamental-truths', 'pentecostal-foursquare-beliefs'],
	adventist: ['adventist-fundamental-beliefs', 'adventist-lords-supper'],
	quaker: ['quaker-faith-and-practice'],
	restoration: ['restoration-declaration-and-address', 'restoration-our-identity'],
	'african-initiated': ['african-initiated-oaic', 'african-initiated-christ-apostolic-church'],
	waldensian: ['waldensian-confession-of-faith', 'waldensian-structure']
};

const scriptureSources = [
	{
		id: 'scripture-matthew-28',
		title: 'Matthew 28:19-20',
		url: 'https://www.biblegateway.com/passage/?search=Matthew+28%3A19-20&version=ESV',
		citation_hint: 'Matt 28:19-20',
		notes: 'Baptismal commission and trinitarian formula.'
	},
	{
		id: 'scripture-acts-2',
		title: 'Acts 2:38-42',
		url: 'https://www.biblegateway.com/passage/?search=Acts+2%3A38-42&version=ESV',
		citation_hint: 'Acts 2:38-42',
		notes: 'Repentance, baptism, church life, and apostolic pattern.'
	},
	{
		id: 'scripture-romans-3',
		title: 'Romans 3:21-28',
		url: 'https://www.biblegateway.com/passage/?search=Romans+3%3A21-28&version=ESV',
		citation_hint: 'Rom 3:21-28',
		notes: 'Justification, righteousness, and faith.'
	},
	{
		id: 'scripture-ephesians-2',
		title: 'Ephesians 2:1-10',
		url: 'https://www.biblegateway.com/passage/?search=Ephesians+2%3A1-10&version=ESV',
		citation_hint: 'Eph 2:1-10',
		notes: 'Grace, salvation, and good works.'
	},
	{
		id: 'scripture-1-corinthians-12',
		title: '1 Corinthians 12',
		url: 'https://www.biblegateway.com/passage/?search=1+Corinthians+12&version=ESV',
		citation_hint: '1 Cor 12',
		notes: 'Spiritual gifts and the body of Christ.'
	},
	{
		id: 'scripture-1-thessalonians-5',
		title: '1 Thessalonians 5:19-21',
		url: 'https://www.biblegateway.com/passage/?search=1+Thessalonians+5%3A19-21&version=ESV',
		citation_hint: '1 Thess 5:19-21',
		notes: 'Testing prophecy and spiritual discernment.'
	},
	{
		id: 'scripture-john-1',
		title: 'John 1:1-18',
		url: 'https://www.biblegateway.com/passage/?search=John+1%3A1-18&version=ESV',
		citation_hint: 'John 1:1-18',
		notes: 'Incarnation and divine identity of Christ.'
	},
	{
		id: 'scripture-philippians-2',
		title: 'Philippians 2:5-11',
		url: 'https://www.biblegateway.com/passage/?search=Philippians+2%3A5-11&version=ESV',
		citation_hint: 'Phil 2:5-11',
		notes: 'Christological confession and incarnation.'
	},
	{
		id: 'scripture-john-15',
		title: 'John 15:26',
		url: 'https://www.biblegateway.com/passage/?search=John+15%3A26&version=ESV',
		citation_hint: 'John 15:26',
		notes: 'Procession language often cited in filioque debate.'
	},
	{
		id: 'scripture-luke-1',
		title: 'Luke 1:26-56',
		url: 'https://www.biblegateway.com/passage/?search=Luke+1%3A26-56&version=ESV',
		citation_hint: 'Luke 1:26-56',
		notes: 'Mary, blessedness, and incarnation.'
	},
	{
		id: 'scripture-hebrews-12',
		title: 'Hebrews 12:1-2',
		url: 'https://www.biblegateway.com/passage/?search=Hebrews+12%3A1-2&version=ESV',
		citation_hint: 'Heb 12:1-2',
		notes: 'Cloud of witnesses and communion of saints discussions.'
	},
	{
		id: 'scripture-1-corinthians-14',
		title: '1 Corinthians 14:26-40',
		url: 'https://www.biblegateway.com/passage/?search=1+Corinthians+14%3A26-40&version=ESV',
		citation_hint: '1 Cor 14:26-40',
		notes: 'Order in worship and spiritual manifestation.'
	},
	{
		id: 'scripture-ephesians-4',
		title: 'Ephesians 4:11-16',
		url: 'https://www.biblegateway.com/passage/?search=Ephesians+4%3A11-16&version=ESV',
		citation_hint: 'Eph 4:11-16',
		notes: 'Ministry gifts and the building up of the church.'
	},
	{
		id: 'scripture-1-timothy-2',
		title: '1 Timothy 2:11-15',
		url: 'https://www.biblegateway.com/passage/?search=1+Timothy+2%3A11-15&version=ESV',
		citation_hint: '1 Tim 2:11-15',
		notes: 'Often cited in debates over teaching office and sex distinctions.'
	},
	{
		id: 'scripture-romans-9',
		title: 'Romans 9',
		url: 'https://www.biblegateway.com/passage/?search=Romans+9&version=ESV',
		citation_hint: 'Rom 9',
		notes: 'Election, mercy, and divine sovereignty.'
	},
	{
		id: 'scripture-ephesians-1',
		title: 'Ephesians 1:3-14',
		url: 'https://www.biblegateway.com/passage/?search=Ephesians+1%3A3-14&version=ESV',
		citation_hint: 'Eph 1:3-14',
		notes: 'Election and predestination.'
	},
	{
		id: 'scripture-james-5',
		title: 'James 5:13-16',
		url: 'https://www.biblegateway.com/passage/?search=James+5%3A13-16&version=ESV',
		citation_hint: 'James 5:13-16',
		notes: 'Anointing, confession, and sacramental practice discussions.'
	},
	{
		id: 'scripture-john-20',
		title: 'John 20:21-23',
		url: 'https://www.biblegateway.com/passage/?search=John+20%3A21-23&version=ESV',
		citation_hint: 'John 20:21-23',
		notes: 'Mission, ministry, and forgiveness language.'
	},
	{
		id: 'scripture-romans-13',
		title: 'Romans 13:1-7',
		url: 'https://www.biblegateway.com/passage/?search=Romans+13%3A1-7&version=ESV',
		citation_hint: 'Rom 13:1-7',
		notes: 'Civil authority and obedience.'
	},
	{
		id: 'scripture-acts-5',
		title: 'Acts 5:29',
		url: 'https://www.biblegateway.com/passage/?search=Acts+5%3A29&version=ESV',
		citation_hint: 'Acts 5:29',
		notes: 'Limits of civil obedience in relation to God.'
	},
	{
		id: 'scripture-revelation-20',
		title: 'Revelation 20',
		url: 'https://www.biblegateway.com/passage/?search=Revelation+20&version=ESV',
		citation_hint: 'Rev 20',
		notes: 'Millennium and final judgment.'
	},
	{
		id: 'scripture-1-thessalonians-4',
		title: '1 Thessalonians 4:13-18',
		url: 'https://www.biblegateway.com/passage/?search=1+Thessalonians+4%3A13-18&version=ESV',
		citation_hint: '1 Thess 4:13-18',
		notes: 'Resurrection and the return of Christ.'
	},
	{
		id: 'scripture-genesis-2',
		title: 'Genesis 2:18-25',
		url: 'https://www.biblegateway.com/passage/?search=Genesis+2%3A18-25&version=ESV',
		citation_hint: 'Gen 2:18-25',
		notes: 'Marriage, creation, and sexual complementarity.'
	},
	{
		id: 'scripture-matthew-19',
		title: 'Matthew 19:3-12',
		url: 'https://www.biblegateway.com/passage/?search=Matthew+19%3A3-12&version=ESV',
		citation_hint: 'Matt 19:3-12',
		notes: 'Marriage, celibacy, and sexual ethics.'
	}
];

const groups = {
	ancientLiturgical: [
		'eastern-orthodox',
		'oriental-orthodox',
		'coptic',
		'syriac',
		'ethiopian',
		'thomas-christian',
		'church-of-east'
	],
	westernLiturgical: ['anglican', 'lutheran', 'methodist', 'moravian'],
	reformedPaedo: ['reformed', 'presbyterian', 'congregationalist', 'waldensian'],
	believerChurch: ['baptist', 'anabaptist', 'restoration', 'adventist'],
	charismatic: ['pentecostal', 'african-initiated']
};

function variant({
	familyIds,
	stance,
	detail,
	nuances = [],
	status = null,
	hotNuanceIds = [],
	basisSourceIds = null
}) {
	return { familyIds, stance, detail, nuances, status, hotNuanceIds, basisSourceIds };
}

const topicDefinitions = {
	baptism: {
		crossSourceIds: ['scripture-matthew-28', 'scripture-acts-2'],
		variants: {
			catholic: variant({
				familyIds: ['baptismal-regeneration'],
				stance: 'ordinarily treats baptism as regenerative sacramental incorporation and administers it to infants as well as adult converts',
				detail:
					'The rite is tied to remission of sin, union with Christ, and entry into the Church rather than to public testimony alone.',
				nuances: [
					{
						label: 'Sacrament and faith belong together',
						summary: 'Catholic teaching does not reduce baptism to private decision, but it also expects later catechesis and lived faith.'
					}
				]
			}),
			ancient: variant({
				familyIds: ['sacramental-mystery-initiation'],
				stance: "ordinarily treats baptism as sacramental new birth and full entrance into the Church's liturgical life",
				detail:
					'Infant baptism is normal, and baptism is usually understood together with chrismation and Eucharistic incorporation.',
				nuances: [
					{
						label: 'Initiation is holistic',
						summary: 'Ancient liturgical traditions often keep baptism, sealing, and communion conceptually close rather than isolating baptism as a bare sign.'
					}
				]
			}),
			westernPaedo: variant({
				familyIds: ['paedobaptist-covenantal', 'baptismal-regeneration'],
				stance: 'normally baptizes infants and adult converts while speaking of baptism as covenantal incorporation with real ecclesial and spiritual force',
				detail:
					'The traditions in this group vary in how strongly they press regeneration language, but they do not reduce baptism to a mere badge of prior inward faith.',
				nuances: [
					{
						label: 'Sign and grace are not voiced identically',
						summary: 'Anglican, Lutheran, Methodist, and Moravian sources all honor baptism strongly, yet they do not use identical causal language.'
					}
				]
			}),
			reformedPaedo: variant({
				familyIds: ['paedobaptist-covenantal'],
				stance: 'usually baptizes covenant children and adult converts, treating baptism as covenant sign and seal rather than as automatic regeneration',
				detail:
					'The rite belongs to the visible Church and is normally linked to promise, membership, and discipleship rather than to a purely memorial reading.',
				nuances: [
					{
						label: 'Promise is not bare symbolism',
						summary: 'Reformed paedobaptist language normally gives baptism substantial ecclesial meaning even when it resists stronger sacramental causality.'
					}
				]
			}),
			believer: variant({
				familyIds: ['credobaptist-ordinance'],
				stance: 'normally reserves baptism for professing believers and frames it as obedient public identification with Christ',
				detail:
					'The rite is important and commanded, but it is ordinarily explained as following faith and conversion rather than creating them.',
				nuances: [
					{
						label: 'Believer baptism can still be weighty',
						summary: 'These traditions often reject infant baptism while still treating the rite as a serious act of discipleship and church recognition.'
					}
				]
			}),
			charismaticBeliever: variant({
				familyIds: ['credobaptist-ordinance'],
				stance: 'normally practices believer baptism but often gives the rite strong revivalist, Spirit-empowered, or deliverance-oriented emphasis',
				detail:
					'Even where baptism is not described as sacramental regeneration, it is often treated as a moment of decisive public consecration and communal transition.',
				nuances: [
					{
						label: 'Conversion and spiritual breakthrough are closely linked',
						summary: 'Charismatic traditions often speak of baptism with experiential intensity even when they reject paedobaptism or sacramental causality.'
					}
				]
			}),
			quaker: variant({
				familyIds: ['inward-baptism-spiritual'],
				stance: 'treats the deepest reality of baptism as inward participation in Christ by the Spirit rather than as a required outward rite',
				detail:
					'Many Friends bodies have therefore minimized or set aside water baptism while still speaking seriously of spiritual cleansing and incorporation.',
				nuances: [
					{
						label: 'Outward signs are not always denied, but relativized',
						summary: 'Quaker language usually treats the inward reality as decisive and the outward sign as secondary or unnecessary.'
					}
				]
			})
		},
		assignments: {
			catholic: ['catholic'],
			ancient: groups.ancientLiturgical,
			westernPaedo: groups.westernLiturgical,
			reformedPaedo: groups.reformedPaedo,
			believer: groups.believerChurch,
			charismaticBeliever: groups.charismatic,
			quaker: ['quaker']
		}
	},
	'salvation-justification': {
		crossSourceIds: ['scripture-romans-3', 'scripture-ephesians-2'],
		variants: {
			catholic: variant({
				familyIds: ['sacramental-transformative-justification'],
				stance: 'describes justification as both forensic and transformative, ordinarily located inside the sacramental life of the Church',
				detail:
					'Grace is primary throughout, but Catholic explanation resists severing justification from renewal, sanctification, and ecclesial participation.',
				nuances: [
					{
						label: 'Grace is not mere external imputation',
						summary: 'Catholic doctrine insists that God really changes the justified person rather than only declaring a status over against unchanged interior life.'
					}
				]
			}),
			eastern: variant({
				familyIds: ['synergistic-theosis'],
				stance: 'frames salvation primarily as healing, participation, and communion with divine life rather than through a narrow courtroom model alone',
				detail:
					'Grace is wholly primary, yet human cooperation is spoken of positively inside ascetical, sacramental, and ecclesial life.',
				nuances: [
					{
						label: 'Theosis gathers the whole picture',
						summary: 'Eastern and ancient churches often place justification language inside a larger vision of deification, healing, and restored communion.'
					}
				]
			}),
			anglican: variant({
				familyIds: ['forensic-justification-by-faith', 'sacramental-transformative-justification'],
				stance: 'typically speaks of justification by faith while also holding that salvation is lived within the sacramental and formative life of the Church',
				detail:
					'The Anglican family is broad enough that strongly Protestant and more Catholic voices continue to coexist inside one theological inheritance.',
				nuances: [
					{
						label: 'Formula and churchmanship can pull differently',
						summary: 'Anglican sources often sound Protestant in formal articles while later Anglican spirituality can sound more sacramental and participatory.'
					}
				],
				status: 'contested'
			}),
			protestantForensic: variant({
				familyIds: ['forensic-justification-by-faith'],
				stance: 'generally explains justification as God declaring sinners righteous through faith in Christ apart from merit',
				detail:
					'Sanctification remains necessary and serious, but it is not collapsed into the justifying act itself.',
				nuances: [
					{
						label: 'Transformation follows, but does not ground, justification',
						summary: 'These traditions usually guard a sharper distinction between justification and sanctification even when they preach holiness strongly.'
					}
				]
			}),
			holiness: variant({
				familyIds: ['holiness-new-life-emphasis'],
				stance: 'normally speaks of salvation through grace in a way that tightly joins conversion, new birth, holy living, and persevering discipleship',
				detail:
					'The emphasis falls less on an isolated doctrinal formula and more on the believer living in grace, obedience, and transformed life.',
				nuances: [
					{
						label: 'New life is central',
						summary: 'Methodist, Pentecostal, Adventist, and related voices often foreground regeneration, sanctification, and holy living together.'
					}
				]
			}),
			anabaptist: variant({
				familyIds: ['holiness-new-life-emphasis'],
				stance: 'treats salvation as wholly rooted in Christ while strongly stressing discipleship, obedience, and a transformed community',
				detail:
					'Anabaptist speech often resists purely abstract forensic formulas if they appear detached from embodied following of Jesus.',
				nuances: [
					{
						label: 'Faith shows itself in visible obedience',
						summary: 'The tradition commonly ties the truth of saving faith to repentance, church discipline, and concrete discipleship.'
					}
				]
			}),
			quaker: variant({
				familyIds: ['holiness-new-life-emphasis'],
				stance: 'usually frames salvation as inward transformation under the present rule of Christ rather than through a fixed scholastic formula',
				detail:
					'The accent falls on real holiness, obedience to divine leading, and the formation of a truthful and peaceable people.',
				nuances: [
					{
						label: 'Light and life language dominate',
						summary: 'Friends often prefer spiritual and ethical transformation language over sharper confessional debates about imputation.'
					}
				]
			})
		},
		assignments: {
			catholic: ['catholic'],
			eastern: groups.ancientLiturgical,
			anglican: ['anglican'],
			protestantForensic: ['lutheran', 'reformed', 'presbyterian', 'congregationalist', 'baptist', 'moravian', 'waldensian'],
			holiness: ['methodist', 'pentecostal', 'adventist', 'restoration', 'african-initiated'],
			anabaptist: ['anabaptist'],
			quaker: ['quaker']
		}
	},
	'spiritual-gifts': {
		crossSourceIds: ['scripture-1-corinthians-12', 'scripture-1-thessalonians-5'],
		variants: {
			cessationist: variant({
				familyIds: ['cessationist'],
				stance: 'usually treats extraordinary revelatory gifts as non-normative for the ordinary settled life of the Church',
				detail:
					'The Holy Spirit remains active in sanctification and mission, but prophecy and tongues are often handled with strong reserve or treated as apostolic-era signs.',
				nuances: [
					{
						label: 'The Spirit is not denied',
						summary: 'Cessationist traditions do not deny the Spirit’s present work; they limit what counts as ongoing revelatory gifts.'
					}
				]
			}),
			cautious: variant({
				familyIds: ['cautious-continuationist'],
				stance: 'generally allows that gifts may continue while insisting that claims to prophecy, tongues, or revelation be carefully tested and subordinated to Scripture',
				detail:
					'In practice this often yields openness without making charismatic phenomena the center of the church’s identity.',
				nuances: [
					{
						label: 'Testing matters more than spectacle',
						summary: 'These traditions often tolerate or affirm gifts, but they resist letting them outrun biblical and ecclesial discernment.'
					}
				]
			}),
			charismatic: variant({
				familyIds: ['continuationist-charismatic'],
				stance: 'expects gifts such as prophecy, tongues, healing, and discernment to remain part of normal Christian life and ministry',
				detail:
					'Scripture still norms the discussion, but charismatic experience is welcomed as a continuing work of the Holy Spirit in the church.',
				nuances: [
					{
						label: 'Gifts are ordinary means of ministry',
						summary: 'Pentecostal and charismatic traditions commonly treat spiritual manifestations as part of healthy congregational life rather than rare exceptions.'
					}
				]
			}),
			prophetic: variant({
				familyIds: ['restorationist-prophetic'],
				stance: 'often links spiritual gifts to apostolic recovery, prophetic direction, healing ministry, or divinely empowered mission breakthrough',
				detail:
					'The gifts are not only permitted but frequently woven into leadership claims, communal direction, and public religious identity.',
				nuances: [
					{
						label: 'Prophetic authority can become structural',
						summary: 'In some African-initiated settings, prophecy and spiritual power are bound closely to office, legitimacy, or movement identity.'
					}
				]
			})
		},
		assignments: {
			cessationist: ['reformed', 'presbyterian', 'congregationalist', 'waldensian'],
			cautious: [
				'catholic',
				'eastern-orthodox',
				'oriental-orthodox',
				'coptic',
				'syriac',
				'ethiopian',
				'thomas-christian',
				'church-of-east',
				'anglican',
				'lutheran',
				'baptist',
				'anabaptist',
				'methodist',
				'moravian',
				'adventist',
				'quaker',
				'restoration'
			],
			charismatic: ['pentecostal'],
			prophetic: ['african-initiated']
		}
	},
	'canon-and-deuterocanon': {
		crossSourceIds: ['scripture-2-timothy-3'],
		variants: {
			protestantCanon: variant({
				familyIds: ['shorter-protestant-canon'],
				stance: 'ordinarily recognizes the shorter Protestant canon and treats the apocryphal or deuterocanonical books as useful but not fully canonical Scripture',
				detail:
					'Even traditions that quote or read those books devotionally usually stop short of grounding doctrine on them as equal canonical authorities.',
				nuances: [
					{
						label: 'Edifying does not necessarily mean canonical',
						summary: 'Many Protestant traditions still value the apocrypha historically or devotionally while distinguishing them from the canon proper.'
					}
				]
			}),
			catholicCanon: variant({
				familyIds: ['deuterocanonical-canon'],
				stance: 'receives the deuterocanonical books as Scripture within the full canonical inheritance of the Church',
				detail:
					'Those books are not treated as merely historical appendices but as part of the Church’s received Bible.',
				nuances: [
					{
						label: 'Reception and canon are ecclesial',
						summary: 'Catholic argument usually treats the canon question as inseparable from the Church’s received authority and transmission.'
					}
				]
			}),
			easternCanon: variant({
				familyIds: ['liturgical-broader-canon'],
				stance: 'receives the canon through liturgical and ecclesial usage, often with broader or more flexible patterns than the standard Protestant list',
				detail:
					'The practical force of books can be shaped as much by inherited worshipping use as by a sharply polemical canon boundary.',
				nuances: [
					{
						label: 'Usage can be broader than modern apologetic shorthand',
						summary: 'Eastern and ancient traditions often speak of canon with more liturgical texture than later Western confessional polemics.'
					}
				]
			}),
			ethiopianCanon: variant({
				familyIds: ['ethiopian-broader-canon'],
				stance: 'preserves a notably broader canonical inheritance than the standard Western or Byzantine lists',
				detail:
					'That wider reception is not a curiosity at the edge of the tradition but part of its historic scriptural world.',
				nuances: [
					{
						label: 'Broader canon is inherited, not improvised',
						summary: 'The Ethiopian biblical tradition carries its own long-received canonical memory and should not be reduced to a Western canon dispute alone.'
					}
				]
			})
		},
		assignments: {
			protestantCanon: [
				'anglican',
				'lutheran',
				'reformed',
				'presbyterian',
				'congregationalist',
				'baptist',
				'anabaptist',
				'methodist',
				'moravian',
				'pentecostal',
				'adventist',
				'quaker',
				'restoration',
				'african-initiated',
				'waldensian'
			],
			catholicCanon: ['catholic'],
			easternCanon: ['eastern-orthodox', 'oriental-orthodox', 'coptic', 'syriac', 'thomas-christian', 'church-of-east'],
			ethiopianCanon: ['ethiopian']
		}
	},
	'christology-and-two-natures': {
		crossSourceIds: ['scripture-john-1', 'scripture-philippians-2'],
		variants: {
			chalcedonian: variant({
				familyIds: ['chalcedonian-two-natures'],
				stance: 'confesses Christ as one person in two natures, fully divine and fully human, without confusing or dividing those realities',
				detail:
					'The Chalcedonian formula functions here as the normal doctrinal guardrail for orthodox Christological speech.',
				nuances: [
					{
						label: 'Unity and distinction are both protected',
						summary: 'The point of the formula is to avoid both collapsing the natures and splitting Christ into two persons.'
					}
				]
			}),
			miaphysite: variant({
				familyIds: ['miaphysite-incarnational-unity'],
				stance: 'confesses the one incarnate reality of the Word in a way meant to protect the full truth of Christ’s divinity and humanity without Nestorian division',
				detail:
					'The emphasis falls on the unity of the incarnate Christ rather than on a later two-natures formula received through Chalcedon.',
				nuances: [
					{
						label: 'Miaphysite does not mean Eutychian',
						summary: 'These traditions ordinarily understand themselves as protecting full divinity and full humanity, not blending them into a third thing.'
					}
				]
			}),
			eastSyriac: variant({
				familyIds: ['east-syriac-two-qnome'],
				stance: 'uses its own East Syriac Christological grammar to confess the union of Christ’s divinity and humanity',
				detail:
					'Modern explanation usually emphasizes continuity with orthodox confession while acknowledging the distinctive inherited vocabulary.',
				nuances: [
					{
						label: 'Vocabulary carries historical controversy',
						summary: 'The tradition’s preferred terms have often been heard through polemical lenses, even where modern dialogue finds substantial overlap with other orthodox formulas.'
					}
				]
			})
		},
		assignments: {
			chalcedonian: [
				'catholic',
				'eastern-orthodox',
				'anglican',
				'lutheran',
				'reformed',
				'presbyterian',
				'congregationalist',
				'baptist',
				'anabaptist',
				'methodist',
				'moravian',
				'pentecostal',
				'adventist',
				'quaker',
				'restoration',
				'african-initiated',
				'waldensian'
			],
			miaphysite: ['oriental-orthodox', 'coptic', 'syriac', 'ethiopian', 'thomas-christian'],
			eastSyriac: ['church-of-east']
		}
	},
	'trinity-creeds-and-councils': {
		crossSourceIds: ['scripture-matthew-28', 'scripture-john-15'],
		variants: {
			westernNicene: variant({
				familyIds: ['western-nicene-filioque'],
				stance: 'confesses the Nicene faith in the standard Western form, including the filioque, and receives classic creedal language as a durable doctrinal rule',
				detail:
					'The church’s conciliar and creedal inheritance is treated as a faithful articulation of biblical trinitarian doctrine rather than as a merely optional historical gloss.',
				nuances: [
					{
						label: 'Creeds are not rivals to Scripture',
						summary: 'Western confessional traditions usually defend the creed as a faithful summary of biblical teaching rather than as an addition to revelation.'
					}
				]
			}),
			easternNicene: variant({
				familyIds: ['eastern-nicene-without-filioque'],
				stance: 'confesses the Nicene faith without the filioque and receives the ecumenical conciliar inheritance through an Eastern grammar of trinitarian theology',
				detail:
					'The Father’s monarchy and resistance to unilateral creed alteration remain important themes in how the doctrine is voiced.',
				nuances: [
					{
						label: 'Conciliar reception includes guarding the creed’s wording',
						summary: 'Eastern traditions often treat fidelity to the inherited creed text as itself part of doctrinal obedience.'
					}
				]
			}),
			subordinateCreeds: variant({
				familyIds: ['creeds-subordinate-to-scripture'],
				stance: 'typically affirms the Trinity and the broad Nicene faith while treating creeds as subordinate summaries under Scripture rather than as self-standing authorities',
				detail:
					'This usually permits substantial agreement with classical trinitarian orthodoxy while maintaining a biblicist reserve about binding conciliar formulas.',
				nuances: [
					{
						label: 'Orthodoxy is often real even where creed language is secondary',
						summary: 'Free-church traditions commonly agree with classical trinitarian doctrine while sounding less attached to conciliar machinery.'
					}
				]
			})
		},
		assignments: {
			westernNicene: ['catholic', 'anglican', 'lutheran', 'reformed', 'presbyterian', 'congregationalist', 'methodist', 'moravian', 'waldensian'],
			easternNicene: ['eastern-orthodox', 'oriental-orthodox', 'coptic', 'syriac', 'ethiopian', 'thomas-christian', 'church-of-east'],
			subordinateCreeds: ['baptist', 'anabaptist', 'pentecostal', 'adventist', 'quaker', 'restoration', 'african-initiated']
		}
	},
	'mary-saints-and-icons': {
		crossSourceIds: ['scripture-luke-1', 'scripture-hebrews-12'],
		variants: {
			catholicMarian: variant({
				familyIds: ['marian-dogmatic-veneration'],
				stance: 'gives Mary and the saints strong devotional and doctrinal place within the communion of the Church',
				detail:
					'Marian dogma, saintly intercession, relics, and sacred images are treated as legitimate parts of Catholic devotional life when properly ordered to Christ.',
				nuances: [
					{
						label: 'Veneration is distinguished from adoration',
						summary: 'Catholic doctrine insists that honor given to Mary, saints, or images is not the worship owed to God alone.'
					}
				]
			}),
			easternVeneration: variant({
				familyIds: ['saints-icons-liturgical-veneration'],
				stance: 'honors Mary, the saints, and sacred images as integral elements of the Church’s liturgical and devotional life',
				detail:
					'The accent falls on intercession, icon veneration, feast life, and the communion of the Church across heaven and earth rather than on later Latin Marian formulas.',
				nuances: [
					{
						label: 'Icons are part of doctrine in practice',
						summary: 'In Eastern and ancient traditions, icons and saintly commemoration are often treated as part of faithful worshipping life, not optional decoration.'
					}
				]
			}),
			restrainedHonor: variant({
				familyIds: ['honor-with-restraint'],
				stance: 'typically honors Mary and the saints historically or liturgically while remaining cautious about invocation, dogmatic expansion, or stronger devotional development',
				detail:
					'The tradition may retain feasts, creedal honor, or memory language without embracing the fuller Catholic or Orthodox devotional grammar.',
				nuances: [
					{
						label: 'Historical honor does not necessarily imply invocation',
						summary: 'These traditions often preserve older Christian memory while resisting prayer to saints or intensive image devotion.'
					}
				]
			}),
			directPrayer: variant({
				familyIds: ['direct-prayer-without-invocation'],
				stance: 'directs prayer to God alone and ordinarily rejects saintly invocation or image veneration as normal Christian practice',
				detail:
					'Mary and the saints may still be respected as faithful witnesses, but devotional mediation through them is not treated as binding or advisable.',
				nuances: [
					{
						label: 'Honor is moral rather than cultic',
						summary: 'The saints are typically held up as examples of faith rather than as intercessory figures addressed in prayer.'
					}
				]
			})
		},
		assignments: {
			catholicMarian: ['catholic'],
			easternVeneration: groups.ancientLiturgical,
			restrainedHonor: ['anglican', 'lutheran', 'moravian'],
			directPrayer: ['reformed', 'presbyterian', 'congregationalist', 'baptist', 'anabaptist', 'methodist', 'pentecostal', 'adventist', 'quaker', 'restoration', 'african-initiated', 'waldensian']
		}
	},
	'liturgy-calendar-and-sacred-space': {
		crossSourceIds: ['scripture-acts-2', 'scripture-1-corinthians-14'],
		variants: {
			historicLiturgy: variant({
				familyIds: ['historic-liturgy-and-calendar'],
				stance: 'normally orders worship through inherited liturgy, feast and fast cycles, ritual gesture, and a strong sense of sacred space',
				detail:
					'The shape of worship is received as part of the Church’s living tradition rather than assembled fresh each week from local preference.',
				nuances: [
					{
						label: 'Worship carries doctrinal memory',
						summary: 'Historic liturgical traditions often treat the calendar, icons, architecture, and fixed prayers as part of the Church’s theology in action.'
					}
				]
			}),
			prayerBook: variant({
				familyIds: ['prayer-book-and-seasonal-structure'],
				stance: 'typically retains structured worship, seasonal rhythm, and lectionary or prayer-book patterns without the same degree of liturgical fixity as older rites',
				detail:
					'The church year matters, but local adaptation and denominational variety are more pronounced than in the ancient liturgical communions.',
				nuances: [
					{
						label: 'Form and flexibility coexist',
						summary: 'Prayer-book and seasonal traditions usually keep structured worship while allowing substantial local or denominational adaptation.'
					}
				]
			}),
			freeChurch: variant({
				familyIds: ['free-church-word-centered'],
				stance: 'usually centers worship on preaching, prayer, congregational song, and ordinances without requiring a fixed liturgical calendar or strong sacred-space theology',
				detail:
					'Order still matters, but the gathered church is not ordinarily bound to an inherited rite or sacramental environment in the same way.',
				nuances: [
					{
						label: 'Simplicity is often theological',
						summary: 'Free-church traditions commonly understand simpler worship patterns as a way of protecting biblical clarity and congregational participation.'
					}
				]
			}),
			charismatic: variant({
				familyIds: ['charismatic-expressive-worship'],
				stance: 'often expects spontaneity, testimony, extended song, and visible spiritual response to shape the main flow of worship',
				detail:
					'Structure may still exist, but expressive participation and sensed movement of the Spirit usually carry high practical importance.',
				nuances: [
					{
						label: 'Affective response is part of the service logic',
						summary: 'Charismatic and revivalist worship often treats expectation, response, and ministry time as central rather than peripheral.'
					}
				]
			}),
			quaker: variant({
				familyIds: ['meeting-and-silence-centered'],
				stance: 'orders worship around gathered waiting, silence, discernment, and simple forms rather than either fixed liturgy or performance-led services',
				detail:
					'The meeting itself becomes the place where divine leading is sought corporately with minimal external apparatus.',
				nuances: [
					{
						label: 'Silence is not absence',
						summary: 'For Friends, silence functions as an active mode of worship and discernment rather than as empty pause.'
					}
				]
			})
		},
		assignments: {
			historicLiturgy: ['catholic', ...groups.ancientLiturgical],
			prayerBook: groups.westernLiturgical.concat(['waldensian']),
			freeChurch: ['reformed', 'presbyterian', 'congregationalist', 'baptist', 'anabaptist', 'adventist', 'restoration'],
			charismatic: groups.charismatic,
			quaker: ['quaker']
		}
	},
	'ministry-ordination-and-women-in-office': {
		crossSourceIds: ['scripture-ephesians-4', 'scripture-1-timothy-2'],
		variants: {
			malePriesthood: variant({
				familyIds: ['male-priesthood-and-episcopacy'],
				stance: 'reserves sacramental or episcopal office to men and ties ministry strongly to received ecclesial order',
				detail:
					'The debate is not framed merely as local policy but as part of how apostolic ministry and priestly representation are understood.',
				nuances: [
					{
						label: 'Office is theological, not merely functional',
						summary: 'These traditions usually ground limits on ordination in sacramental or apostolic logic rather than in expedience alone.'
					}
				]
			}),
			maleEldership: variant({
				familyIds: ['male-eldership-pastoral-office'],
				stance: 'ordinarily reserves governing or teaching office to men without grounding the issue in a sacrificial priesthood framework',
				detail:
					'Pastoral and elder roles are treated as real offices of authority, but the structure is usually defended through biblical and congregational language rather than sacramental succession.',
				nuances: [
					{
						label: 'Complementarian office does not require episcopacy',
						summary: 'Many conservative Protestant traditions limit office while still rejecting priesthood or historic succession claims.'
					}
				]
			}),
			mixed: variant({
				familyIds: ['mixed-local-discernment'],
				stance: 'contains substantial internal variation, with women’s ordination or leadership practice often decided at the level of province, synod, network, or local body',
				detail:
					'The tradition’s official documents and real-world practice do not always line up neatly, and this topic often remains a live internal fault line.',
				nuances: [
					{
						label: 'Practice is often wider than one statement',
						summary: 'These traditions may hold broad common doctrine while differing sharply on how office is distributed in particular jurisdictions.'
					}
				],
				status: 'contested'
			}),
			womenEqual: variant({
				familyIds: ['women-in-equal-office'],
				stance: 'ordinarily opens preaching, pastoral, and governing office to women on the same formal footing as men',
				detail:
					'The case is usually made through biblical, ecclesial, and spiritual-gifting arguments rather than by relaxing the importance of ministry itself.',
				nuances: [
					{
						label: 'Gift and call are treated as decisive',
						summary: 'These traditions commonly argue that office should track recognized calling and gifting rather than sex-based restriction.'
					}
				]
			})
		},
		assignments: {
			malePriesthood: ['catholic', ...groups.ancientLiturgical],
			maleEldership: ['reformed', 'presbyterian', 'baptist', 'anabaptist', 'restoration'],
			mixed: ['anglican', 'lutheran', 'methodist', 'moravian', 'adventist', 'african-initiated'],
			womenEqual: ['congregationalist', 'pentecostal', 'quaker', 'waldensian']
		}
	},
	'predestination-election-and-free-will': {
		crossSourceIds: ['scripture-romans-9', 'scripture-ephesians-1'],
		variants: {
			sacramentalSynergy: variant({
				familyIds: ['sacramental-synergy'],
				stance: 'treats salvation as wholly dependent on grace while speaking positively of human cooperation within the Church’s sacramental and ascetical life',
				detail:
					'The tradition resists framing the issue primarily through later Western debates over decretal predestination and irresistible grace.',
				nuances: [
					{
						label: 'Cooperation is not self-salvation',
						summary: 'Synergy language is used to protect meaningful human response without making grace secondary or optional.'
					}
				]
			}),
			reformedMonergism: variant({
				familyIds: ['reformed-monergism'],
				stance: 'speaks strongly about divine election and efficacious grace, treating salvation as decisively grounded in God’s sovereign initiative',
				detail:
					'Human response is real, but it is usually interpreted as the fruit of prior divine grace rather than as its independent condition.',
				nuances: [
					{
						label: 'Assurance often leans on divine initiative',
						summary: 'These traditions frequently connect strong election language with confidence that salvation rests on God’s mercy rather than human instability.'
					}
				]
			}),
			arminian: variant({
				familyIds: ['arminian-prevenient-grace'],
				stance: 'normally affirms prevenient grace that genuinely enables human response without eliminating the reality of resistance or apostasy',
				detail:
					'The language of election is retained, but usually in a way that protects moral responsibility and universal gospel call.',
				nuances: [
					{
						label: 'Grace comes first, but not coercively',
						summary: 'Arminian and Wesleyan traditions try to keep both divine priority and meaningful human response in view.'
					}
				]
			}),
			pastoralReserve: variant({
				familyIds: ['mystery-and-pastoral-reserve'],
				stance: 'usually resists over-systematizing election and free will, preferring biblical and pastoral language over a tight metaphysical scheme',
				detail:
					'The doctrine may be affirmed in principle, but it is rarely made the dominant organizing lens for salvation as a whole.',
				nuances: [
					{
						label: 'Restraint is part of the position',
						summary: 'Some traditions deliberately keep the language of mystery or reserve to avoid theological overreach on predestination.'
					}
				]
			})
		},
		assignments: {
			sacramentalSynergy: ['catholic', ...groups.ancientLiturgical],
			reformedMonergism: ['reformed', 'presbyterian', 'congregationalist', 'waldensian'],
			arminian: ['methodist', 'pentecostal', 'adventist', 'african-initiated'],
			pastoralReserve: ['anglican', 'lutheran', 'baptist', 'anabaptist', 'moravian', 'quaker', 'restoration']
		}
	},
	'sacramental-economy-and-rite-count': {
		crossSourceIds: ['scripture-james-5', 'scripture-john-20'],
		variants: {
			seven: variant({
				familyIds: ['seven-sacraments-fixed'],
				stance: 'explicitly names seven sacraments and ties them strongly to the Church’s ordinary economy of grace',
				detail:
					'The rites are not interchangeable devotional options but settled channels within the Church’s sacramental life.',
				nuances: [
					{
						label: 'The count is doctrinally settled',
						summary: 'Catholic teaching normally treats sacramental number and meaning as part of formal doctrinal inheritance rather than loose custom.'
					}
				]
			}),
			mysteries: variant({
				familyIds: ['holy-mysteries-open-count'],
				stance: 'clearly treats the Church’s rites as holy mysteries while speaking less rigidly about fixing their number in a Western scholastic mode',
				detail:
					'The sacramental world is broad and real, but the emphasis falls more on lived ecclesial practice than on a single dogmatic arithmetic.',
				nuances: [
					{
						label: 'Mystery can be clearer than counting',
						summary: 'Eastern and ancient traditions often stress sacramental reality more than formal numerical closure.'
					}
				]
			}),
			twoSacraments: variant({
				familyIds: ['two-sacraments-confessional'],
				stance: 'usually names baptism and the Lord’s Supper as the dominical sacraments while allowing that other rites may still be holy and pastorally weighty',
				detail:
					'The tradition keeps a sharper distinction between Christ-instituted sacraments and other church rites than Catholic or Orthodox systems do.',
				nuances: [
					{
						label: 'Other rites are not thereby unimportant',
						summary: 'Confessional Protestant traditions often preserve ordination, marriage, confession, or confirmation in practice without naming them sacraments in the same sense.'
					}
				]
			}),
			twoOrdinances: variant({
				familyIds: ['two-ordinances-free-church'],
				stance: 'ordinarily treats baptism and the Lord’s Supper as commanded ordinances rather than as a larger sacramental economy',
				detail:
					'Other church actions can still be meaningful, but grace is not commonly described as attached to a wide set of rites in the stronger sacramental sense.',
				nuances: [
					{
						label: 'The rite count expresses a broader theology',
						summary: 'Reducing the number of ordinances usually accompanies a more cautious view of sacramental mediation as such.'
					}
				]
			}),
			minimal: variant({
				familyIds: ['minimal-or-non-observance'],
				stance: 'minimizes or sets aside outward sacramental observance in favor of inward spiritual reality',
				detail:
					'The question is not simply how many rites exist, but whether the church must depend on outward rites as central vehicles of grace at all.',
				nuances: [
					{
						label: 'Interior reality takes precedence',
						summary: 'Friends traditions often treat sacramental truth as real while declining to center it in repeated outward observance.'
					}
				]
			})
		},
		assignments: {
			seven: ['catholic'],
			mysteries: groups.ancientLiturgical,
			twoSacraments: ['anglican', 'lutheran', 'reformed', 'presbyterian', 'congregationalist', 'methodist', 'moravian', 'waldensian'],
			twoOrdinances: ['baptist', 'anabaptist', 'pentecostal', 'adventist', 'restoration', 'african-initiated'],
			minimal: ['quaker']
		}
	},
	'church-state-and-establishment': {
		crossSourceIds: ['scripture-romans-13', 'scripture-acts-5'],
		variants: {
			catholicPublic: variant({
				familyIds: ['integral-or-established-church', 'plural-public-engagement'],
				stance: 'carries a long memory of public Christian order while also teaching strong modern language about religious liberty and public witness inside plural society',
				detail:
					'The tension between older establishment instincts and modern conciliar teaching is part of the living Catholic discussion here.',
				nuances: [
					{
						label: 'History and current doctrine both matter',
						summary: 'Catholic social thought cannot be reduced either to medieval confessional state models or to bare privatized religion.'
					}
				]
			}),
			symphonia: variant({
				familyIds: ['national-church-symphonia'],
				stance: 'often imagines Church and peoplehood in closely related terms, shaped by national church memory, symphonia ideals, or culturally embedded ecclesial identity',
				detail:
					'Even where political reality is more fragile, the tradition’s instinct is usually less separationist than that of classic free-church bodies.',
				nuances: [
					{
						label: 'Minority status does not erase older political theology',
						summary: 'Ancient eastern traditions may live as minorities while still preserving a memory of church-people-state belonging.'
					}
				]
			}),
			establishedProtestant: variant({
				familyIds: ['integral-or-established-church', 'plural-public-engagement'],
				stance: 'retains some memory of establishment or public Christian order while now operating largely through persuasion, witness, and democratic pluralism',
				detail:
					'The result is often a hybrid posture: neither strict separationism nor straightforward confessional-state theory.',
				nuances: [
					{
						label: 'Establishment memory lingers unevenly',
						summary: 'In Anglican, Lutheran, and related traditions, church-state doctrine is often shaped as much by national history as by one doctrinal formula.'
					}
				]
			}),
			pluralEngagement: variant({
				familyIds: ['plural-public-engagement'],
				stance: 'normally expects the Church to shape public life and law through witness and persuasion inside a plural political order',
				detail:
					'The church is not expected to withdraw from public responsibility, but neither is confessional establishment treated as necessary.',
				nuances: [
					{
						label: 'Public theology without establishment',
						summary: 'These traditions often advocate active moral witness while rejecting coercive or monopolistic church-state arrangements.'
					}
				]
			}),
			separationist: variant({
				familyIds: ['free-church-separation'],
				stance: 'normally insists on institutional separation between church and state and treats faith as properly voluntary rather than coercively established',
				detail:
					'Religious liberty and non-establishment are usually treated as theological goods rather than as reluctant political compromises.',
				nuances: [
					{
						label: 'Freedom of conscience is central',
						summary: 'Free-church traditions often connect separationism to the conviction that faith cannot be produced by civil power.'
					}
				]
			})
		},
		assignments: {
			catholicPublic: ['catholic'],
			symphonia: groups.ancientLiturgical,
			establishedProtestant: ['anglican', 'lutheran'],
			pluralEngagement: ['reformed', 'presbyterian', 'congregationalist', 'methodist', 'moravian', 'pentecostal', 'adventist', 'african-initiated', 'waldensian'],
			separationist: ['baptist', 'anabaptist', 'quaker', 'restoration']
		}
	},
	'last-things-millennium-and-israel': {
		crossSourceIds: ['scripture-revelation-20', 'scripture-1-thessalonians-4'],
		variants: {
			amillennial: variant({
				familyIds: ['amillennial-or-inaugurated'],
				stance: 'usually reads the millennium symbolically or as already inaugurated in Christ’s reign rather than as a future earthly golden age in a detailed prophetic timetable',
				detail:
					'The return of Christ, resurrection, and final judgment remain central, but speculative sequencing is often kept in second place.',
				nuances: [
					{
						label: 'Eschatology is real without chart-making',
						summary: 'Many historic traditions hold a strong doctrine of last things while resisting elaborate millennial systems.'
					}
				]
			}),
			historicPremill: variant({
				familyIds: ['historic-premillennial'],
				stance: 'expects a future millennial reign of Christ without fully adopting a dispensational distinction between Israel and the Church',
				detail:
					'The reading is future-oriented and apocalyptic, but less systematized around discrete dispensations.',
				nuances: [
					{
						label: 'Future expectation does not require dispensationalism',
						summary: 'Historic premillennial readings can be strongly eschatological while avoiding later prophetic schemata.'
					}
				]
			}),
			dispensational: variant({
				familyIds: ['dispensational-premillennial'],
				stance: 'often reads prophecy through a future tribulation and millennium framework with a pronounced distinction between Israel and the Church',
				detail:
					'This approach commonly gives prophetic chronology, end-time signs, and Israel questions unusually strong practical visibility.',
				nuances: [
					{
						label: 'Israel and the Church are read in parallel tracks',
						summary: 'Dispensationalism commonly makes that distinction one of the central features of its eschatological system.'
					}
				]
			})
		},
		assignments: {
			amillennial: ['catholic', 'eastern-orthodox', 'oriental-orthodox', 'coptic', 'syriac', 'ethiopian', 'thomas-christian', 'church-of-east', 'anglican', 'lutheran', 'reformed', 'presbyterian', 'congregationalist', 'methodist', 'moravian', 'quaker', 'waldensian'],
			historicPremill: ['anabaptist', 'adventist', 'restoration', 'african-initiated'],
			dispensational: ['baptist', 'pentecostal']
		}
	},
	'marriage-sexuality-and-gender': {
		crossSourceIds: ['scripture-genesis-2', 'scripture-matthew-19'],
		variants: {
			catholicPastoral: variant({
				familyIds: ['traditional-with-pastoral-accompaniment'],
				stance: 'retains the historic ethic in principle while using more expansive pastoral language about accompaniment, complexity, and differentiated care',
				detail:
					'The topic is often handled with heightened awareness of internal strain, public controversy, and the gap between formal teaching and pastoral practice.',
				nuances: [
					{
						label: 'Pastoral tone can be a major point of emphasis',
						summary: 'These traditions may sound less polemical in public speech without formally abandoning the historic moral grammar.'
					}
				]
			}),
			historic: variant({
				familyIds: ['historic-marriage-and-chastity'],
				stance: 'retains the historic Christian sexual ethic centered on man-woman marriage and chastity outside marriage',
				detail:
					'The tradition may vary pastorally, but it does not ordinarily revise the underlying moral pattern itself.',
				nuances: [
					{
						label: 'Moral theology is tied to creation and holiness',
						summary: 'The ethic is usually defended through creation order, discipleship, and the church’s continuity with historic Christian teaching.'
					}
				]
			}),
			pastoralTraditional: variant({
				familyIds: ['traditional-with-pastoral-accompaniment'],
				stance: 'retains the historic ethic in principle while using more expansive pastoral language about accompaniment, complexity, and differentiated care',
				detail:
					'The topic is often handled with heightened awareness of internal strain, public controversy, and the gap between formal teaching and pastoral practice.',
				nuances: [
					{
						label: 'Pastoral tone can be a major point of emphasis',
						summary: 'These traditions may sound less polemical in public speech without formally abandoning the historic moral grammar.'
					}
				]
				,
				status: 'contested'
			}),
			affirming: variant({
				familyIds: ['affirming-covenantal-revision'],
				stance: 'contains powerful streams that affirm revised readings of marriage, sexuality, or gender roles under a covenantal and justice-oriented rationale',
				detail:
					'The topic is often one of the most visible internal fault lines, and in some cases the revisionist stream has become dominant in major institutional sectors.',
				nuances: [
					{
						label: 'Institutional unity is often strained',
						summary: 'Where affirming revisions emerge, they frequently generate extended conflict over authority, biblical interpretation, and communion boundaries.'
					}
				],
				status: 'contested'
			}),
			holiness: variant({
				familyIds: ['holiness-separationist'],
				stance: 'ties sexual ethics closely to sanctification, discipline, and visible moral separation from surrounding culture',
				detail:
					'The issue is usually framed not only in terms of rules, but as part of a broader call to holiness, repentance, and ecclesial accountability.',
				nuances: [
					{
						label: 'Discipline and holiness are tightly linked',
						summary: 'Holiness, revivalist, and conservative charismatic traditions often handle sexuality as a front-line discipleship and church-order issue.'
					}
				]
			})
		},
		assignments: {
			catholicPastoral: ['catholic'],
			historic: ['eastern-orthodox', 'oriental-orthodox', 'coptic', 'syriac', 'ethiopian', 'thomas-christian', 'church-of-east', 'baptist', 'anabaptist', 'moravian', 'restoration'],
			pastoralTraditional: ['lutheran', 'anglican', 'reformed', 'presbyterian', 'methodist', 'quaker'],
			affirming: ['congregationalist', 'waldensian'],
			holiness: ['pentecostal', 'adventist', 'african-initiated']
		}
	}
};

function listFiles(dir, extension) {
	if (!existsSync(dir)) return [];
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const fullPath = join(dir, entry.name);
		if (entry.isDirectory()) return listFiles(fullPath, extension);
		return entry.name.endsWith(extension) ? [fullPath] : [];
	});
}

function readToml(filePath) {
	return parse(readFileSync(filePath, 'utf8'));
}

function quote(value) {
	return JSON.stringify(value);
}

function formatArray(items) {
	return `[${items.map((item) => quote(item)).join(', ')}]`;
}

function formatNuances(nuances) {
	if (!nuances.length) return '';
	return `\n${nuances
		.map(
			(nuance) =>
				`[[internal_nuances]]\nlabel = ${quote(nuance.label)}\nsummary = ${quote(nuance.summary)}\n`
		)
		.join('\n')}`.trimEnd();
}

function joinLabels(labels) {
	if (labels.length === 0) return '';
	if (labels.length === 1) return labels[0];
	if (labels.length === 2) return `${labels[0]} and ${labels[1]}`;
	return `${labels.slice(0, -1).join(', ')}, and ${labels.at(-1)}`;
}

function sentence(text) {
	const trimmed = text.trim();
	if (!trimmed) return trimmed;
	return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function titleCaseFromId(id) {
	return id
		.split('-')
		.map((part) => part.charAt(0).toUpperCase() + part.slice(1))
		.join(' ');
}

function writeScriptureSourceFiles() {
	const sourceDir = join(doctrineRoot, 'sources');
	for (const source of scriptureSources) {
		const filePath = join(sourceDir, `${source.id}.toml`);
		const body = `[source]
id = ${quote(source.id)}
title = ${quote(source.title)}
type = "scripture"
authority_level = "primary-text"
url = ${quote(source.url)}
citation_hint = ${quote(source.citation_hint)}
notes = ${quote(source.notes)}
`;
		writeFileSync(filePath, body);
	}
}

function loadTraditions() {
	const compiled = JSON.parse(readFileSync('static/church-history.json', 'utf8'));
	return compiled.traditions;
}

function loadTopicMap() {
	return new Map(
		listFiles(join(doctrineRoot, 'topics'), '.toml').map((filePath) => {
			const parsed = readToml(filePath);
			return [parsed.topic.id, parsed.topic];
		})
	);
}

function loadFamilyMap() {
	return new Map(
		listFiles(join(doctrineRoot, 'viewpoint-families'), '.toml').map((filePath) => {
			const parsed = readToml(filePath);
			return [
				parsed.topic_id,
				new Map((parsed.families || []).map((family) => [family.id, family]))
			];
		})
	);
}

function deriveStatusByTradition() {
	const counts = new Map();
	for (const filePath of listFiles(join(doctrineRoot, 'positions'), '.toml')) {
		const parsed = readToml(filePath);
		const position = parsed.position;
		if (!position || targetTopicIds.includes(position.topic_id)) continue;
		const bucket = counts.get(position.tradition_id) ?? new Map();
		bucket.set(position.status, (bucket.get(position.status) ?? 0) + 1);
		counts.set(position.tradition_id, bucket);
	}

	const result = new Map();
	for (const [traditionId, bucket] of counts.entries()) {
		const winner = [...bucket.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
		result.set(traditionId, winner ?? 'common-consensus');
	}
	return result;
}

function buildAssignmentMap(assignments) {
	const map = new Map();
	for (const [variantId, traditionIds] of Object.entries(assignments)) {
		for (const traditionId of traditionIds) {
			if (map.has(traditionId)) {
				throw new Error(`Duplicate variant assignment for tradition "${traditionId}"`);
			}
			map.set(traditionId, variantId);
		}
	}
	return map;
}

function ensureTopicActivated(topicId) {
	const filePath = join(doctrineRoot, 'topics', `${topicId}.toml`);
	const current = readFileSync(filePath, 'utf8');
	const next = current.replace('state = "draft"', 'state = "active"');
	writeFileSync(filePath, next);
}

function buildPositionToml({
	topicId,
	traditionId,
	traditionName,
	authorityProfileId,
	status,
	familyIds,
	basisSourceIds,
	crossSourceIds,
	shortSummary,
	mediumSummary,
	bodyPath,
	nuances,
	hotNuanceIds
}) {
	return `[position]
id = ${quote(`${topicId}-${traditionId}`)}
topic_id = ${quote(topicId)}
tradition_id = ${quote(traditionId)}
authority_profile_id = ${quote(authorityProfileId)}
status = ${quote(status)}
family_ids = ${formatArray(familyIds)}
basis_source_ids = ${formatArray(basisSourceIds)}
cross_source_ids = ${formatArray(crossSourceIds)}
short_summary = ${quote(shortSummary)}
medium_summary = ${quote(mediumSummary)}
body_path = ${quote(bodyPath)}
hot_nuance_ids = ${formatArray(hotNuanceIds)}

${formatNuances(nuances)}
`;
}

function buildBriefMarkdown({ traditionName, topicTitle, mediumSummary, nuanceParagraph }) {
	return `# ${traditionName} On ${topicTitle}

${mediumSummary}

${nuanceParagraph}
`;
}

function updateWavesFile() {
	const filePath = join(doctrineRoot, 'WAVES.md');
	const body = `# Doctrine Waves

This file tracks the atlas topic inventory. The doctrine wave map is now scaffolded and filled across all currently named topics.

## Active Topics

- authority-revelation
- church-order
- eucharist
- baptism
- salvation-justification
- spiritual-gifts
- canon-and-deuterocanon
- christology-and-two-natures
- trinity-creeds-and-councils
- mary-saints-and-icons
- liturgy-calendar-and-sacred-space
- ministry-ordination-and-women-in-office
- predestination-election-and-free-will
- sacramental-economy-and-rite-count
- church-state-and-establishment
- last-things-millennium-and-israel
- marriage-sexuality-and-gender
`;
	writeFileSync(filePath, body);
}

try {
	writeScriptureSourceFiles();

	const traditions = loadTraditions();
	const traditionNameById = new Map(traditions.map((tradition) => [tradition.id, tradition.name]));
	const topicMap = loadTopicMap();
	const familyMap = loadFamilyMap();
	const statusByTradition = deriveStatusByTradition();

	for (const topicId of targetTopicIds) {
		const topic = topicMap.get(topicId);
		const definition = topicDefinitions[topicId];
		const families = familyMap.get(topicId);
		if (!topic) throw new Error(`Missing topic definition file for "${topicId}"`);
		if (!definition) throw new Error(`Missing generation definition for "${topicId}"`);
		if (!families) throw new Error(`Missing viewpoint families for "${topicId}"`);

		ensureTopicActivated(topicId);

		const assignmentMap = buildAssignmentMap(definition.assignments);
		for (const tradition of traditions) {
			if (!assignmentMap.has(tradition.id)) {
				throw new Error(`Topic "${topicId}" is missing assignment for tradition "${tradition.id}"`);
			}
		}

		const positionDir = join(doctrineRoot, 'positions', topicId);
		const briefDir = join(doctrineRoot, 'briefs', 'positions', topicId);
		mkdirSync(positionDir, { recursive: true });
		mkdirSync(briefDir, { recursive: true });

		for (const tradition of traditions) {
			const variantId = assignmentMap.get(tradition.id);
			const variantDefinition = definition.variants[variantId];
			if (!variantDefinition) {
				throw new Error(`Unknown variant "${variantId}" for topic "${topicId}"`);
			}

			for (const familyId of variantDefinition.familyIds) {
				if (!families.has(familyId)) {
					throw new Error(`Topic "${topicId}" references unknown family "${familyId}"`);
				}
			}

			const traditionName = traditionNameById.get(tradition.id) ?? titleCaseFromId(tradition.id);
			const familyLabels = variantDefinition.familyIds.map((familyId) => families.get(familyId).label);
			const familySummaries = variantDefinition.familyIds.map((familyId) => families.get(familyId).summary);
			const shortSummary = sentence(
				`${traditionName} is represented here as a tradition that ${variantDefinition.stance}`
			);
			const mediumSummary = sentence(
				`For ${traditionName}, the atlas uses a synthesis that ${variantDefinition.stance}. ${variantDefinition.detail} The atlas tags this chiefly as ${joinLabels(familyLabels)}. ${familySummaries.join(' ')}`
			);
			const nuanceParagraph = variantDefinition.nuances.length
				? variantDefinition.nuances.map((nuance) => `${sentence(nuance.label)} ${sentence(nuance.summary)}`).join(' ')
				: 'The compiled atlas keeps this synthesis intentionally concise so the core family placement remains easy to compare.';
			const bodyPath = `briefs/positions/${topicId}/${tradition.id}.md`;
			const basisSourceIds = variantDefinition.basisSourceIds ?? traditionSourceIds[tradition.id] ?? [];
			const crossSourceIds = definition.crossSourceIds ?? [];
			const status = variantDefinition.status ?? statusByTradition.get(tradition.id) ?? 'common-consensus';

			if (!basisSourceIds.length) {
				throw new Error(`No basis sources configured for tradition "${tradition.id}"`);
			}

			const positionToml = buildPositionToml({
				topicId,
				traditionId: tradition.id,
				traditionName,
				authorityProfileId: tradition.id,
				status,
				familyIds: variantDefinition.familyIds,
				basisSourceIds,
				crossSourceIds,
				shortSummary,
				mediumSummary,
				bodyPath,
				nuances: variantDefinition.nuances,
				hotNuanceIds: variantDefinition.hotNuanceIds
			});

			const briefMarkdown = buildBriefMarkdown({
				traditionName,
				topicTitle: topic.title,
				mediumSummary,
				nuanceParagraph
			});

			writeFileSync(join(positionDir, `${tradition.id}.toml`), positionToml);
			writeFileSync(join(briefDir, `${tradition.id}.md`), briefMarkdown);
		}
	}

	updateWavesFile();

	console.log(`Filled draft topics: ${targetTopicIds.length}`);
	console.log(`Generated positions: ${targetTopicIds.length * traditions.length}`);
} catch (error) {
	console.error(error.message);
	process.exit(1);
}
