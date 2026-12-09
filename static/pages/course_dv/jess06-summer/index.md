# Hart Outdoors, Week 6: What Is Summer?

*Hart Outdoors* follows Jess Romano, the first data analyst at Hart Outdoors, a family-owned kayak and bike rental company in Morgantown.

**Goes with**: [bi02. PowerBI modeling](/pages/course_dv/bi02-model/index)

**Files**:
- [hart_clean.xlsx](hart_clean.xlsx), Jess's cleaned data for 2021–2023, with sheets for `rentals`, `gear`, `locations`, `customers`, and `weather`. You will use this file again in later weeks.


## Chapter 6: What Is Summer?

Donna wrote it down. Then she made Jess do it again while she followed her own notes, without Jess touching the mouse. Then she did it alone while Jess went to get coffee.

When Jess came back, the report had refreshed, the totals were right, and Donna was on a travel website looking at condos in Myrtle Beach.

"First week of June," Donna said without turning around. "Don't tell Dale until I've paid the deposit."

---

The question came on Tuesday, from Dale, the way most questions at Hart Outdoors came: shouted up the stairs.

"Jess! How much did we make last summer?"

It seemed like a simple question. Jess opened her mouth to answer it and realized she couldn't, because she didn't know what Dale meant by *summer*.

She asked Donna. "June, July, August," Donna said, not looking up. "Like a normal person."

She asked Dale. "Memorial Day to Labor Day," he said, as if it were obvious. "That's the season."

She asked Marty. "When the students are gone," he said. "Mid-May to mid-August. Our weekday traffic is completely different when WVU's out."

She walked down to the Wharf and asked Jed. "When the water's warm enough that people don't scream getting in," he said. "Middle of May, maybe? Till the end of September."

A woman renting a bike for her son had been listening from the other side of the counter. She looked from Jed's company fleece to Jess's company fleece and smiled. "Is this your sister? The one who does the computers?"

"No," said Jed.

"We're not related," said Jess, at the same moment.

"Oh! Sorry. You two just have the same look." The woman took her receipt and steered her son out the door. Jess studied the price list on the wall with great interest until the bell stopped jingling.

Four people, four summers. Each answer was reasonable, and each would produce a different number. If Jess picked one and put it on a chart, the other three would spend the meeting arguing with the chart instead of reading it.

"Summer isn't a fact," she told Donna back upstairs. "It's a business definition. Somebody has to pick one, write it down, and then every report uses the same one."

"Who picks?"

"You and Dale. I just make sure it lives in one place."

---

The one place was the model.

Over the past two weeks Jess had built what she privately called the warehouse. It was a cleaned copy of three years of data, saved as `hart_clean.xlsx`. The Fourth of July duplicates were gone. Ray's $22,500 kayak was $225. Every status said either `Complete` or `Refund`. Tara's twelve re-tagged kayaks were now in the gear table with a note explaining where they came from. West Virginia was spelled one way, and the New Jersey customers had their leading zeros back. Every number in it traced back to her data quality log.

She loaded it into Power BI and switched to Model view.

At the center was `rentals`, the fact table: one row per rental, with dates, hours, and amounts. Around it went the dimension tables, the ones that described things. `locations` described the shops. `gear` described the boats and bikes. `customers` described the people. Each dimension connected to `rentals` with a one-to-many relationship, one shop to many rentals, drawn as a line with a `1` at one end and an asterisk at the other. A star, roughly, with `rentals` in the middle.

Power BI had helpfully guessed one extra relationship, from `gear` to `locations`, since both tables had a `location_id`. That created two different paths from a shop to its rentals. Jess deleted it. Every dimension should talk to the fact table, not to each other.

Then she built the date table. That was where summer would live.

```
Dates = CALENDAR(DATE(2021, 1, 1), DATE(2023, 12, 31))
```

One row for every day in three years. She added columns for the year and the month, and then the one that mattered:

```
Season = SWITCH(TRUE(),
    MONTH(Dates[Date]) IN {6, 7, 8}, "Summer",
    MONTH(Dates[Date]) IN {9, 10, 11}, "Fall",
    MONTH(Dates[Date]) IN {12, 1, 2}, "Winter",
    "Spring")
```

She marked it as the official date table and connected it to the rental date. Now any chart, matrix, or card could be sliced by season, and every one of them would agree on what summer meant. If Dale and Donna later decided summer should run from Memorial Day to Labor Day, she would change that one column and every report would follow.

---

Donna came over to look. She was suspicious of anything that happened outside a cell she could click on.

"Where's the revenue column?" she asked.

"There isn't one. There's a measure." Jess showed her: `Total Revenue = SUM(rentals[amount])`.

"What's the difference?"

Jess had struggled with this herself in class, so she took her time. "A calculated column works one row at a time and stores the answer in every row. It's like a formula you filled down. It's good for things that belong to a single row, like which season a date falls in. A measure doesn't store anything. It calculates when you ask, using whatever filters are on the chart. Put it in a card and it's the total for everything. Put it in a matrix by season and year, and each cell recalculates for just that season and year."

"So it's a SUMIFS that writes itself."

"That's... actually a really good way to put it."

She added two more explicit measures, `Rental Count = COUNTROWS(rentals)` and `Avg Revenue per Rental = DIVIDE([Total Revenue], [Rental Count])`. She could have dragged the `amount` field onto a chart and let Power BI sum it automatically. That's an implicit measure, and it works. But an explicit measure has a name, a definition, and a home. Somebody could find it later and know exactly what it meant.

Then Donna asked a question of her own.

"Last year, how much of our revenue came from brand-new customers? People who signed up in 2023 and rented in 2023, versus our regulars."

Jess started to answer and stopped. *Signed up in 2023* was a date. *Rented in 2023* was also a date. They were different dates, sitting in different tables, and her model had one date table, attached to rentals.

If she connected the same date table to the customers' signup date too, Power BI would either refuse or make one relationship inactive, because a single date table can't filter two dates at once without becoming ambiguous. Filtering to 2023 would mean "rented in 2023" or "signed up in 2023," but never both.

The answer was the one her bi02 notes called a role-playing dimension. You make a second date table that plays a different role. One calendar for rental dates. A separate calendar, `Signup Dates`, for when customers joined. Each connects to its own date column, and both can be filtered at the same time.

She built it in ten minutes. Then she put the question into a card, filtered both calendars to 2023, and looked at the number.

It was bigger than she expected. A lot bigger.

She turned to tell Donna and found her already reading over her shoulder.

"Huh," Donna said. It was a family word, apparently.

Jess opened a blank document and typed a title: *Measure Dictionary.* The first entry was *Summer: June 1 through August 31, until Dale and Donna decide otherwise.*

---

At five-thirty Jed texted her: *Is it a date if we're not related?*

She looked at it for a full minute. Then she typed *Fine. One date.* and hit send before she could change her mind.

There was not much open in Morgantown at seven on a Tuesday in February. They ended up at the Morgantown Mall, which was half dark, its fountain turned off and a third of its storefronts papered over. They split a pretzel and walked laps past the closed shops the way they used to in high school, when it was too cold to do anything else. Then Jed steered her into a board game store near the food court, where the owner let anyone play the demo games at the long tables in back.

They picked a game about building railroads across the country. Jess beat him twice. The second time he accused her of running a regression in her head, and she laughed so hard that a kid at the next table looked over.

It was on the drive home that the guilt caught up with her. She was quiet for so long that Jed turned the radio down.

"Hank lost his shop last week," she said. "The Opekiska kids lost their summer jobs. Your family's company is losing money, and I'm the one who put it on a slide. And I just spent three hours having the best night I've had in a year." She looked out at the dark river. "It feels wrong."

Jed didn't answer right away. He pulled into the lot behind her building and left the engine running for the heat.

"The year I was born, the river flooded and took out half the docks," he said. "In 2009 nobody had money to rent anything. The summer I was twelve, there was an algae bloom and they closed the Mon for a month. Dad's had bad years he still won't talk about." He shrugged. "This business goes up and down. It always has. But it has always stayed open. Every single year."

"That's not a statistic."

"No," he said. "It's a family history. Sometimes that's all you've got." He smiled at her. "Also, you cheated at the train game."

"I did not."

"You absolutely ran a regression."

She was still smiling when she got upstairs.


## Application Problem: What Is Summer?

This week you are Jess, building the Power BI model that every Hart Outdoors report will share.

**Time**: about 60–90 minutes.

**Write down your answers** to every numbered task. The in-class quiz will ask for the specific numbers you find. Save your file as `hart_model_v1.pbix`.

### Tasks

1. **Load the data.** In Power BI Desktop, use **Get data → Excel workbook** and load the `rentals`, `gear`, `locations`, and `customers` sheets from [hart_clean.xlsx](hart_clean.xlsx). Before loading, click **Transform Data** and change the type of `rentals[rental_date]` and `customers[signup_date]` to **Date** (not Date/Time).

2. **Build the star.** In **Model view**, make sure `rentals` connects to `gear` (on `gear_id`), `locations` (on `location_id`), and `customers` (on `customer_id`). Each relationship should be many-to-one, with `rentals` on the many side. If Power BI created a relationship between `gear` and `locations`, delete it.

3. **Create the date table.** Go to **Modeling → New table**:
   ```
   Dates = CALENDAR(DATE(2021, 1, 1), DATE(2023, 12, 31))
   ```
   How many rows does it have? Add calculated columns `Year = YEAR(Dates[Date])` and the `Season` column from the chapter. Mark `Dates` as a date table, then relate `Dates[Date]` to `rentals[rental_date]`.

4. **Create explicit measures** in the `rentals` table:
   ```
   Total Revenue = SUM(rentals[amount])
   Rental Count = COUNTROWS(rentals)
   Avg Revenue per Rental = DIVIDE([Total Revenue], [Rental Count])
   ```

5. **Summer.** Build a matrix with `Season` on rows, `Year` on columns, and `Total Revenue` as the value. What was Summer 2023 revenue? Round to the nearest dollar. Roughly what share of 2023 revenue came in the summer?

6. **Average rental by location.** Build a table with `location_name` and `Avg Revenue per Rental`, and add a slicer for `Dates[Year]` set to 2023. Which location had the highest average revenue per rental in 2023, and what was it (to the cent)? Why might that location's average be so high? (Hint: look at its gear.)

7. **Role-playing dimension.** Create a second date table:
   ```
   Signup Dates = CALENDAR(DATE(2020, 1, 1), DATE(2023, 12, 31))
   ```
   Add `Signup Year = YEAR('Signup Dates'[Date])` and relate `'Signup Dates'[Date]` to `customers[signup_date]`. Then add a measure `Customer Count = COUNTROWS(customers)`.
   - How many customers signed up in 2023? (Card with `Customer Count`, filtered to `Signup Year` = 2023.)
   - How much 2023 revenue came from customers who signed up in 2023? (Card with `Total Revenue`, filtered to `Dates[Year]` = 2023 **and** `Signup Year` = 2023.) Round to the nearest dollar.

### Deliverable: the measure dictionary

Submit your `.pbix` file and a Word document with:

- a screenshot of your Model view, and
- a measure dictionary table with columns **Name**, **DAX formula**, **Plain-English definition**, and **Notes**. Include all four measures plus the `Season` column. In the notes, say whether `Total Revenue` includes refunds, and write down the definition of summer you used.
