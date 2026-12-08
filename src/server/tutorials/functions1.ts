// @flow
//import { LinearGen } from './../Gens';
import { makeTutorialGenFromKC, makeTutorialNextConcept } from './../kcs/kc';

import { finish_questions } from './../pages/finish_questions';

import { kc_summary } from './../kcs/kc_summary';
import { kc_summary_limit } from './../kcs/kc_summary_limit';
import { kc_rounding } from './../kcs/kc_rounding';

import type { GenType } from './../Gens';
//import type { LevelSchemaFactoryType } from './../IfLevelSchemaFactory';

const functions1 = ({
	code: 'functions1',
	title: 'Functions 1',
	description: 'Learn about basic formulas',
	version: 1.1,

	gen: ({
		gen_type: 'LinearGen',
		pages: [
			{	type: 'IfPageTextSchema',
				description: `This tutorial introduces several summary functions, like <code>min</code>, <code>max</code>,
					 and <code>average</code>.
					<br/><br/>
					You'll learn how to use these functions to convert numbers into ratios,
					as well as set a floor or ceiling on a value.
					<br/><br/>
					This tutorial also covers the <code>round</code> function.
					`
			}, 
			
			makeTutorialGenFromKC(kc_summary),
			makeTutorialNextConcept(),
			makeTutorialGenFromKC(kc_summary_limit),
			makeTutorialNextConcept(),
			makeTutorialGenFromKC(kc_rounding),
			...finish_questions
		]
	})//: GenType)

}) //: LevelSchemaFactoryType);


export { functions1 };
