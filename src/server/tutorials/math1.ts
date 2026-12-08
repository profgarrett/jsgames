import { IfPageFormulaSchema } from './../../shared/IfPageSchemas';
//import { LinearGen, UntilGen } from './../Gens';

import { finish_questions } from './../pages/finish_questions';

import { makeTutorialGenFromKC } from './../kcs/kc';
import { kc_add } from './../kcs/kc_add';
import { kc_subtract } from './../kcs/kc_subtract';
import { kc_add_and_subtract } from './../kcs/kc_add_and_subtract';
import { kc_multiply } from './../kcs/kc_multiply';
import { kc_divide } from './../kcs/kc_divide';

import type { GenType } from '../Gens';
import type { LevelSchemaFactoryType } from '../IfLevelSchemaFactory';


/*
	Introduces basic math symbols, add & subtract
	
	tutorials: 
		Combining
		More than, less than
*/


// Pictures
const image_page = {
	type: 'IfPageTextSchema',
	description: `
			This tutorial introduces the four basic math symbols (or operators).
			The examples in these tutorials are based on ABC Farms, which raises alpacas, baboons, camels, and ducks.
			<br/><br/>

			<h5>Alpacas</h5>
			<img src="/static/farmpictures/alpaca.jpg"  width=250 alt="Alpaca">
			<p style="font-size: 80%; color: gray">Source: Notnoisy <a href="https://commons.wikimedia.org/wiki/File:Corazon_Full.jpg">CC 3.0</a></p>
			<br/><br/>

			<h5>Baboons</h5>
			<img src="/static/farmpictures/baboon.jpg" width=250 alt="Baboon">
			<p style="font-size: 80%; color: gray">Source: Moody <a href="https://commons.wikimedia.org/wiki/File:Baviaan1.JPG">Public Domain</a></p>
			<br/><br/>

			<h5>Camels</h5>
			<img src="/static/farmpictures/camel.jpg" width=250 alt="Camel">
			<p style="font-size: 80%; color: gray">Source: Bouette <a href="https://commons.wikimedia.org/wiki/File:Chameau_de_bactriane.JPG">CC 3.0</a></p>
			<br/><br/>

			<h5>Ducks</h5>
			<img src="/static/farmpictures/duck.jpg" width=250  alt="Duck">
			<p style="font-size: 80%; color: gray">Source: J.M.Garg <a href="https://commons.wikimedia.org/wiki/File:Northern_Pintails_(Male_%26_Female)_I_IMG_0911.jpg">CC 3.0</a></p>
			`
};


const tutorial_next_concept = {
	type: 'IfPageTextSchema',
	description: `
		Now that you've completed the practice problems, we will move onto the next section.
		`
};

//////////////////////////////////////////////////////////////
// Assemble final components.
//////////////////////////////////////////////////////////////


const math1: LevelSchemaFactoryType = {
	code: 'math1',
	title: 'Math 1',
	description: 'Use addition and subtraction',
	version: 1.1,

	gen: {
		gen_type: 'LinearGen',
		pages: [
			image_page,
			makeTutorialGenFromKC(kc_add),
			tutorial_next_concept,
			makeTutorialGenFromKC(kc_subtract),
			tutorial_next_concept,
			makeTutorialGenFromKC(kc_add_and_subtract),
			tutorial_next_concept,
			makeTutorialGenFromKC(kc_multiply),
			tutorial_next_concept,
			makeTutorialGenFromKC(kc_divide),
			...finish_questions
		]
	}
};


export { math1 };
