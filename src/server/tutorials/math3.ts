//const { LinearGen } = require('./../Gens');
const { makeTutorialGenFromKC, makeTutorialNextConcept } = require('./../kcs/kc');

const { finish_questions } = require('./../pages/finish_questions');

const { kc_exponent } = require('./../kcs/kc_exponent');
const { kc_orderofoperation } = require('./../kcs/kc_orderofoperation');
//const { kc_orderofoperation_and_arithmetic } = require('./../kcs/kc_orderofoperation_and_arithmetic');
const { kc_orderofoperation_and_fractions } = require('./../kcs/kc_orderofoperation_and_fractions');

import type { GenType } from '../Gens';
import type { LevelSchemaFactoryType } from '../IfLevelSchemaFactory';


//////////////////////////////////////////////////////////////
// Assemble final components.
//////////////////////////////////////////////////////////////

const math3: LevelSchemaFactoryType = {
	code: 'math3',
	title: 'Math 3',
	description: 'Learn exponents, parentheses, and order of operations',
	version: 1.1,

	gen: ({
		gen_type: 'LinearGen',
		pages: [
			{	type: 'IfPageTextSchema',
				description: `There are several more advanced arithmetic symbols (operators) in Excel.
						<br/><br/>
						This section will cover exponents, parentheses, and order of operations.`
			},
			makeTutorialGenFromKC(kc_exponent),
			makeTutorialNextConcept(),
			makeTutorialGenFromKC(kc_orderofoperation),
			//makeTutorialNextConcept(),
			//makeTutorialGenFromKC(kc_orderofoperation_and_arithmetic),
			makeTutorialNextConcept(),
			makeTutorialGenFromKC(kc_orderofoperation_and_fractions),
			...finish_questions
		]
	})
};

export { math3 };
