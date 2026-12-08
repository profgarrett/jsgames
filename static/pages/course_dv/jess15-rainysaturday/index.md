# Halyard, Week 15: A Rainy Saturday

*Halyard* follows Jess Romano, the first data analyst at Halyard Outfitters, a kayak and bike rental company in Morgantown. This is the last chapter.

**Goes with**: [Python overview](/pages/course_dv/py00-overview/index)

**Files** (download all three into the same folder):
- [halyard_daily.csv](halyard_daily.csv), with rentals and revenue for each location on each day, 2021–2023
- [morgantown_weather_2021-2023.csv](morgantown_weather_2021-2023.csv), daily weather from the Morgantown Lock and Dam station
- [halyard_weather_problem.ipynb](halyard_weather_problem.ipynb), a starter notebook


## Chapter 15: A Rainy Saturday

The business card sat on Jess's desk for a week, propped against her monitor where the laminated data dictionary used to be.

She hadn't called. She hadn't thrown it away either. Every morning she climbed the stairs that smelled like neoprene and coffee, looked at the card, and then looked at the item at the top of her list. It had been there since February, in Marty's handwriting on a sticky note:

*When it rains on a Saturday in July, what does that cost us?*

She had put it off for two months because she knew it was a different kind of question. Everything she had done so far was *description*: what happened, where, how much. Marty was asking about a *relationship*. If one thing changes, how much does another thing change with it? That needed a model. And for a model, she wanted Python.

---

She opened VS Code and started a Jupyter notebook. She had two files.

The first was a daily summary she had exported from the warehouse: one row per location per day, with the number of rentals and the revenue. The second was the weather from the Lock and Dam station. It was the same data Coastline had slipped into the database as a "free feature" back in 2021, which she had been ignoring for four months.

The first step was to reshape. Her rental file had six rows for a busy summer day, one per shop, but the weather had one row per day. Marty's question was about the whole company. So she used `groupby` on the date and summed the rentals and revenue across locations. That gave her one row per day. Days when not a single boat or bike went out had no rentals at all, so they weren't in the file. That was fine for her purposes, since she was asking about days Halyard was open.

Then she **merged** the two tables on the date, the pandas version of the joins she had written in SQL in January. An inner merge kept only the dates that appeared in both tables. She checked the row count before and after, the habit Claire had drilled into her. A couple of days dropped out. The weather station had missed a few days in three years, and on those days she simply didn't know what the weather had been.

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

The last step was money. The coefficient was in rentals. Marty thought in dollars. She calculated Halyard's average revenue per rental for April through October and multiplied. That gave her the cost of a one-inch rain on a summer Saturday, in dollars.

---

She found Marty at the end of the conference table with his legal pad.

She didn't bring a laptop. She had written the answer on an index card, three sentences: what an inch of rain costs in rentals, what that means in dollars, and the one-line caveat.

Marty read it twice. He looked up at her. Then he got up, walked to the whiteboard that Dale never used, uncapped a marker for what might have been the first time in its life, and wrote one number at the top in large, neat print.

"That's what I wanted," he said. "That's the number I'm going to use when we decide how many people to schedule on a Saturday with a bad forecast. And when we price rain insurance. And when Dale asks me why June was slow." He capped the marker. "Thank you."

It was the most words Jess had ever heard him say in a row.

---

That afternoon she called the number on the business card.

The director at Three Rivers was gracious. He said the offer would stand through the summer if she changed her mind. Jess thanked him, and meant it, and said no.

She had thought about it for a week. The money was real. Theo was probably right that it was the safer career move. But at Three Rivers she would be one analyst of forty, answering questions for clients she would never meet. At Halyard, the questions came shouted up the stairs. The answers changed who got hired on Saturdays, which bills got paid first, and where a new shop went. Donna had a beach condo booked for the first time in five years because of a Power Query pipeline. Brett Harlan had gotten an apology and a shuttle van. Marty could read the charts.

She told Claire the next morning, along with the salary Three Rivers had offered. Claire went into Dale's office and closed the door. Twenty minutes later Jess had a raise and a new title, *Analytics Manager*. As far as she could tell, that meant the same job plus permission to hire a summer intern.

---

The Fairmont shop opened on the Saturday of Memorial Day weekend. It was sunny and seventy-eight degrees, with no rain in the forecast. Jess checked.

The first customer through the door was Walt Pruitt, the retired chemistry teacher, who had driven down from Westover to rent an e-bike and ride the Fairmont trail "for research." He brought two friends. Both of them made accounts, and in the field marked *referred by*, the clerk typed Walt's customer number.

Dale stood on the dock with his sunburned neck and watched the boats go out. Then he walked over to where Jess was taking photos for the website.

"So," he said. "What's next?"

"Next summer," Jess said. "You're going to want to know what next summer looks like before it gets here. How many boats, how many people, how much money."

Dale squinted at the river. "Can you do that?"

"That's called forecasting," Jess said. "It's a different kind of question."

Dale nodded slowly, as if he had expected that answer and was pleased to hear it.

"Huh," he said.


## Application Problem: A Rainy Saturday

This week you are Jess, answering Marty's question with a regression in Python.

**Time**: about 60–90 minutes.

**Write down your answers** to every numbered task. The in-class quiz will ask for the specific numbers from your notebook.

### Tasks

1. **Set up.** Put all three files in one folder. Open [halyard_weather_problem.ipynb](halyard_weather_problem.ipynb) in VS Code, select a Python kernel, and run the first two cells. (The second cell installs `pandas`, `statsmodels`, `matplotlib`, and `seaborn` if they're missing.)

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

7. **Answer Marty in dollars.** Calculate the average revenue per rental for April–October: `df['revenue'].sum() / df['rentals'].sum()`. Round to cents. Multiply it by the size of the rain coefficient. About how much revenue does one inch of rain cost Halyard on a Saturday?

8. **Correlation versus causation.** Give one reason the rain coefficient might not be purely the effect of rain.

### Deliverable: the index card

Submit your completed notebook (`.ipynb`) and a Word document with your three-sentence answer to Marty, the one you would write on an index card:

1. What one inch of rain costs in rentals on a summer Saturday.
2. What that is in dollars.
3. The most important caveat.
