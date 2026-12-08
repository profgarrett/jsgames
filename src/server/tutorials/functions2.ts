// DEPRECIATED - MOVED CONTENT TO INDIVIDUAL functionXYZ.
// Need to keep around to be able to analyze older submissions.

//const { LinearGen } = require('./../Gens');
const { 
	makeTutorialGenFromKC,
	//makeTutorialNextConcept 
} = require('./../kcs/kc');

const { finish_questions } = require('./../pages/finish_questions');

const { kc_dates } = require('./../kcs/kc_dates');
//const { kc_text } = require('./../kcs/kc_text');

//import type { GenType } from './../Gens';
//import type { LevelSchemaFactoryType } from './../IfLevelSchemaFactory';


const functions2 = ({
	code: 'functions2',
	title: 'Functions 2',
	description: 'Learn about more functions',
	version: 1.1,

	gen: ({
		gen_type: 'LinearGen',
		pages: [
			{	type: 'IfPageTextSchema',
				description: `This tutorial introduces functions for dates and text.
					`
			}, 
			makeTutorialGenFromKC(kc_dates),
			//makeTutorialNextConcept(),
			//makeTutorialGenFromKC(kc_text),
			...finish_questions
		]
	}) //: GenType)

}) //: LevelSchemaFactoryType);


export { functions2 };
