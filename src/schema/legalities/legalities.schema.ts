import { z } from 'zod';

import { testRelaxed } from '../../helpers';

const LegalitiesFormatSchema = z.union([
	z.literal('alchemy'),
	z.literal('brawl'),
	z.literal('commander'),
	z.literal('competitivebrawl'),
	z.literal('duel'),
	z.literal('explorer'),
	z.literal('future'),
	z.literal('gladiator'),
	z.literal('historic'),
	z.literal('historicbrawl'),
	z.literal('legacy'),
	z.literal('modern'),
	z.literal('oathbreaker'),
	z.literal('oldschool'),
	z.literal('pauper'),
	z.literal('paupercommander'),
	z.literal('penny'),
	z.literal('pioneer'),
	z.literal('predh'),
	z.literal('premodern'),
	z.literal('standard'),
	z.literal('standardbrawl'),
	z.literal('timeless'),
	z.literal('tlr'),
	z.literal('vintage'),
]);

const LegalitiesValueSchema = z.union([
	z.literal('legal'),
	z.literal('not_legal'),
	z.literal('banned'),
	z.literal('restricted'),
]);

const StrictSchema = z.partialRecord(LegalitiesFormatSchema, LegalitiesValueSchema);

const LegalitiesSchema = testRelaxed(StrictSchema, z.record(z.string(), LegalitiesValueSchema));

export default LegalitiesSchema;
export { StrictSchema };
