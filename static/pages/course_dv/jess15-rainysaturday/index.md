# Hart Outdoors, Week 15: A Rainy Saturday

*Hart Outdoors* follows Jess Romano, the first data analyst at Hart Outdoors, a family-owned kayak and bike rental company in Morgantown. This is the last chapter.

**Goes with**: [Python overview](/pages/course_dv/py00-overview/index)

**Files** (download all three into the same folder):
- [hart_daily.csv](hart_daily.csv), with rentals and revenue for each location on each day, 2021–2023
- [morgantown_weather_2021-2023.csv](morgantown_weather_2021-2023.csv), daily weather from the Morgantown Lock and Dam station
- [hart_weather_problem.ipynb](hart_weather_problem.ipynb), a starter notebook


## Chapter 15: A Rainy Saturday

The business card sat on Jess's desk for a week, propped against her monitor where the laminated data dictionary used to be.

She hadn't called. She hadn't thrown it away either. Every morning she climbed the stairs that smelled like neoprene and coffee, looked at the card, and then looked at the item at the top of her list. It had been there since January, in Marty's handwriting on a sticky note:

*When it rains on a Saturday in July, what does that cost us?*

She had put it off for months because she knew it was a different kind of question. Everything she had done so far was *description*: what happened, where, how much. Marty was asking about a *relationship*. If one thing changes, how much does another thing change with it? That needed a model. And for a model, she wanted Python.

---

She opened VS Code and started a Jupyter notebook. She had two files.

The first was a daily summary she had exported from the warehouse: one row per location per day, with the number of rentals and the revenue. The second was the weather from the Lock and Dam station. It was the same data Coastline had slipped into the database as a "free feature" back in 2021, which she had been ignoring for four months.

The first step was to reshape. Her rental file had six rows for a busy summer day, one per shop, but the weather had one row per day. Marty's question was about the whole company. So she used `groupby` on the date and summed the rentals and revenue across locations. That gave her one row per day. Days when not a single boat or bike went out had no rentals at all, so they weren't in the file. That was fine for her purposes, since she was asking about days the company was open.

Then she **merged** the two tables on the date, the pandas version of the joins she had written in SQL in January. An inner merge kept only the dates that appeared in both tables. She checked the row count before and after, the habit Marty had drilled into her. A couple of days dropped out. The weather station had missed a few days in three years, and on those days she simply didn't know what the weather had been.

Next, she filtered to April through October. Winter was a different business, mostly a handful of bike rentals on mild days. Including it would let the model "learn" that cold days are slow, which was true but not what Marty was asking.

Her Python lesson had also covered a step she nearly forgot. A regression can't use text, or a day name like "Saturday," as a predictor. It needs numbers. So she created a `weekend` column: 1 for Saturday or Sunday, 0 for any other day. It was a dummy variable, a yes-or-no question translated into something the math could use.

---

Before she ran anything, she looked. It was the first lesson from January, and it applied here as much as anywhere.

She made a scatter plot: high temperature on the horizontal axis, daily rentals on the vertical, weekend days in one color and weekdays in another. Two clouds of dots climbed from lower left to upper right, the weekend cloud sitting well above the weekday one. The rainy days, when she highlighted them, sank toward the bottom of each cloud.

Then she ran the regression. She predicted daily rentals from three things at once: the high temperature, the inches of rain, and whether it was a weekend. The output was a dense table, and she went through it the way she had been taught.

**R-squared** came first. It's the share of the day-to-day variation in rentals that the model explains. It wasn't perfect, and it didn't need to be. Weather and weekends obviously weren't the *only* things that moved rentals. Holidays mattered, Star City's bridge mattered, and so did a hundred things that would never show up in a spreadsheet. But it was a big share, bigger than she had expected.

Then the **coefficients**. Each one was an estimate of how much daily rentals changed when that variable went up by one unit *with the others held constant*. One more degree of high temperature meant a certain number of additional rentals. A weekend meant a big jump. And one more inch of rain meant a drop of a specific size.

She checked the **p-values**. All three were tiny, far below 0.05. If temperature, rain, and weekends truly had no relationship to rentals, it would be extremely unlikely to see patterns this strong by chance.

Then she wrote one more thing in the notebook, a markdown cell all by itself, because she could already hear Marty asking:

*This model shows that rain and rentals move together. It does not prove that rain is the only cause. Rainy days are often cooler, and some fall on holidays or during the bridge closure. The rain coefficient is our best estimate of rain's effect with temperature and weekends held constant, not a law of nature.*

The last step was money. The coefficient was in rentals. Marty thought in dollars. She calculated the company's average revenue per rental for April through October and multiplied. That gave her the cost of a one-inch rain on a summer Saturday, in dollars.

---

She found Marty at the end of the conference table with his legal pad.

She didn't bring a laptop. She had written the answer on an index card, three sentences: what an inch of rain costs in rentals, what that means in dollars, and the one-line caveat.

Marty read it twice. He looked up at her. Then he got up, walked to the whiteboard that Dale never used, uncapped a marker for what might have been the first time in its life, and wrote one number at the top in large, neat print.

"That's what I wanted," he said. "That's the number I'm going to use when we decide how many people to schedule on a Saturday with a bad forecast. And when we price rain insurance. And when somebody asks me why June was slow." He capped the marker. "Thank you."

It was the most words Jess had ever heard him say in a row.

---

By the middle of May the new e-bikes were renting out every dry weekend, and on some weekdays too. Keisha's eight at Westover were booked solid from ten to two. Marty ran the spring numbers twice and then a third time, because he did not trust good news. If the trend held through the summer, the company would make back the bridge loan by fall. It could even rehire the Opekiska crew to staff the new shop in Fairmont, twenty minutes from where they used to work.

That same week, Dale and Donna called a meeting.

Dale stood at the head of the table, out of habit, then remembered and sat down. "I'm retiring," he said. "Doctor's orders. Also mine. I'd like to see my grandkids someday, assuming somebody in this room eventually gets around to that." He did not look at Jed. Everyone else did.

"And I'm going with him," Donna said. "Somebody has to make sure he actually retires. Marty stays as CFO. And Jed runs the company."

Jed had known it was coming. He still looked like someone had handed him a canoe and pointed at a waterfall. Then he looked across the table at Jess, and some of the panic went out of his face.

Marty cleared his throat. "One more thing. Starting today, Jess reports to me. Not to the president." He looked at the ceiling. "For reasons that should be obvious to everyone in this room."

Donna laughed so hard she had to take her glasses off.

---

That afternoon Jess called the number on the business card.

The director at Three Rivers was gracious. He said the offer would stand through the summer if she changed her mind. Jess thanked him, and meant it, and said no.

She had thought about it for a week. The money was real. Theo was probably right that it was the safer career move. But at Three Rivers she would be one analyst of forty, answering questions for clients she would never meet. At Hart Outdoors, the questions came shouted up the stairs. The answers changed who got hired on Saturdays, which bills got paid first, which shop closed and which one opened. Donna had a beach condo booked for the first time in five years because of a Power Query pipeline. Brett Harlan had gotten an apology and a shuttle van. Marty could read the charts. And there was one more reason, which she did not write down, because it was not the kind of reason that goes on a list.

She told Marty the next morning, along with the salary Three Rivers had offered. Marty went into Jed's office and closed the door. Twenty minutes later Jess had a raise and a new title, *Analytics Manager*. As far as she could tell, that meant the same job plus permission to hire a summer intern.

That weekend she signed a one-year lease on an apartment in South Park with a view of the river, and she bought a couch. She sent Donna a photo of it. Donna sent back a single thumbs-up and, a minute later, *Good.*

---

The Fairmont shop opened on the Saturday of Memorial Day weekend. It was sunny and seventy-eight degrees, with no rain in the forecast. Jess checked. Hank Moyers ran it, with four of his old Opekiska crew behind the counter.

The first customer through the door was Walt Pruitt, the retired chemistry teacher, who had driven down from Westover to rent an e-bike and ride the Fairmont trail "for research." He brought two friends. Both of them made accounts, and in the field marked *referred by*, the clerk typed Walt's customer number.

Dale stood on the dock with his sunburned neck and a cup of decaf and watched the boats go out. Then he walked over to where Jess was taking photos for the website.

"So," he said. "What's next?"

"Next summer," Jess said. "Jed's going to want to know what next summer looks like before it gets here. How many boats, how many people, how much money."

Dale squinted at the river. "Can you do that?"

"That's called forecasting," Jess said. "It's a different kind of question."

Dale nodded slowly, as if he had expected that answer and was pleased to hear it.

"Huh," he said.


## Application Problem: A Rainy Saturday

This week you are Jess, answering Marty's question with a regression in Python.

**Time**: about 60–90 minutes.

**Write down your answers** to every numbered task. The in-class quiz will ask for the specific numbers from your notebook.

### Tasks

1. **Set up.** Put all three files in one folder. Open [hart_weather_problem.ipynb](hart_weather_problem.ipynb) in VS Code, select a Python kernel, and run the first two cells. (The second cell installs `pandas`, `statsmodels`, `matplotlib`, and `seaborn` if they're missing.)

2. **One row per day.** `daily` has one row per location per day. Group it by `date` and sum `rentals` and `revenue`:
   ```python
   by_day = daily.groupby('date')[['rentals', 'revenue']].sum().reset_index()
   ```
   How many rows does `by_day` have?

3. **Merge.** Merge `by_day` with `weather` on `date` using an inner merge (`how='inner'`). How many rows does the merged table have? Why is it a little smaller than `by_day`?

4. **Season and weekend.** Convert `date` to a datetime, keep only months 4 through 10, and create `weekend` (1 if `df['date'].dt.dayofweek >= 5`, else 0, for example with `.astype(int)`). How many rows remain?

5. **Look first.** Run the scatter plot cell. Describe the relationship between `tmax` and `rentals`, and how weekends differ from weekdays.

6. **Regression.** Predict `rentals` from `tmax`, `rain`, and `weekend`, dropping rows with missing values first (the starter code does this). Use `sm.add_constant()` and `sm.OLS(y, X).fit()` as in the [OLS example](/pages/course_dv/py00-overview/index). From the summary, record:
   - the coefficient on `rain` (round to the nearest whole number),
   - the coefficient on `weekend` (nearest whole number),
   - the coefficient on `tmax` (one decimal place),
   - R-squared (two decimal places), and
   - whether each p-value is below 0.05.

7. **Answer Marty in dollars.** Calculate the average revenue per rental for April–October: `df['revenue'].sum() / df['rentals'].sum()`. Round to cents. Multiply it by the size of the rain coefficient. About how much revenue does one inch of rain cost Hart Outdoors on a Saturday?

8. **Correlation versus causation.** Give one reason the rain coefficient might not be purely the effect of rain.

### Deliverable: the index card

Submit your completed notebook (`.ipynb`) and a Word document with your three-sentence answer to Marty, the one you would write on an index card:

1. What one inch of rain costs in rentals on a summer Saturday.
2. What that is in dollars.
3. The most important caveat.


## Postscript: Golden Hour

In September, on the first evening cool enough to need a fleece, Jed took her out on Cheat Lake in a tandem kayak.

The season had been good. Not perfect, because a wet week in July had cost almost exactly what Marty's whiteboard said it would. But it had been good. The bridge near Star City had reopened in August, and Brett's line on the dashboard had climbed back up like it had never left. The bridge loan was nearly paid off. Fairmont had beaten its forecast every month but one. Jed had learned to read a profit and loss statement, and he now read it every Monday morning, out loud, to whoever was standing nearby, whether they wanted him to or not.

They paddled out past the last of the docks and let the boat drift. The lake was flat and glassy. The hills on the far side had just started to turn, and the sun was going down behind them, pouring orange and gold across the water until the whole lake looked lit from underneath.

"Mom calls the tandem the divorce boat," Jed said from the back seat. "Because couples can never agree which way to paddle."

"We're not married."

"Then it's just a boat," he said. "For now."

Jess turned around in her seat to look at him. He had stopped paddling. He had the expression of someone who had rehearsed a speech and was now trying to remember the first line.

"Jess," he said. "I've been meaning to tell you something since about the second week of January..."

She didn't let him finish. She leaned back to kiss him.

A tandem kayak is a very stable boat, unless both people in it lean the same way at the same time.

For one long, slow second they hung there, tipped at an impossible angle, with the whole golden lake rising up to meet them. Then the boat rolled over and dropped them both into Cheat Lake in September.

They came up gasping, one on each side of the overturned hull, hair plastered flat, and holding on to the same boat. For a moment neither of them could speak. Then Jed started laughing, and Jess started laughing, and they couldn't stop, and the sound carried all the way across the water to the docks, where a fisherman looked up, shook his head, and went back to his line.

"Huh," said Jess.
