//const { LinearGen } = require('./../Gens');
const { makeTutorialGenFromKC, makeTutorialNextConcept } = require('./../kcs/kc');

const { finish_questions } = require('./../pages/finish_questions');

const { kc_exponent_growth } = require('./../kcs/kc_exponent_growth');
const { kc_orderofoperation_and_growth } = require('./../kcs/kc_orderofoperation_and_growth');

import type { GenType } from '../Gens';
import type { LevelSchemaFactoryType } from '../IfLevelSchemaFactory';

//////////////////////////////////////////////////////////////
// Assemble final components.
//////////////////////////////////////////////////////////////

const math4: LevelSchemaFactoryType = {
	code: 'math4',
	title: 'Math 4',
	description: 'Learn rounding and growth functions',
	version: 1.1,

	gen: ({
		gen_type: 'LinearGen',
		pages: [
			{	type: 'IfPageTextSchema',
				description: `This section shows how to model regular and compound growth.
						It will prove useful for a number of business problems, such as calculating
						interest on a loan or yield from a bond.
						`
			},
			makeTutorialGenFromKC(kc_exponent_growth),
			makeTutorialNextConcept(),
			makeTutorialGenFromKC(kc_orderofoperation_and_growth),
			makeTutorialNextConcept(),
			...finish_questions
		]
	})
};

export { math4 };
