//import { LinearGen } from './../Gens';
import { finish_questions } from './../pages/finish_questions';
import { makeTutorialGenFromKC, makeTutorialNextConcept } from './../kcs/kc';

import { kc_multiply_increase } from './../kcs/kc_multiply_increase';
import { kc_multiply_decrease } from './../kcs/kc_multiply_decrease';
import { kc_percent_to_decimal } from './../kcs/kc_percent_to_decimal';
import { kc_percent_to_decimal_over1 } from './../kcs/kc_percent_to_decimal_over1';
import { kc_percent_to_decimal_withdecimal } from './../kcs/kc_percent_to_decimal_withdecimal';

import { kc_divide_ratio } from './../kcs/kc_divide_ratio';

import type { GenType } from '../Gens';
import type { LevelSchemaFactoryType } from '../IfLevelSchemaFactory';


//////////////////////////////////////////////////////////////
// Assemble final components.
//////////////////////////////////////////////////////////////


const math2: LevelSchemaFactoryType = {
	code: 'math2',
	title: 'Math 2',
	description: 'Use division and multiplication',
	version: 1.1,

	gen: ({
		gen_type: 'LinearGen',
		pages: [
			
			{	type: 'IfPageTextSchema',
				description: `This tutorial shows more uses for multiplication and division.
						`
			},
			
			makeTutorialGenFromKC(kc_percent_to_decimal),
			makeTutorialNextConcept(),
			
			makeTutorialGenFromKC(kc_percent_to_decimal_over1),
			makeTutorialNextConcept(),
			
			
			makeTutorialGenFromKC(kc_percent_to_decimal_withdecimal),
			makeTutorialNextConcept(),
			
			makeTutorialGenFromKC(kc_multiply_increase),
			makeTutorialNextConcept(),
			
			makeTutorialGenFromKC(kc_multiply_decrease),
			makeTutorialNextConcept(),
			
			makeTutorialGenFromKC(kc_divide_ratio),
			...finish_questions
		]
	})
};


export { math2 };
