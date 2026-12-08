# Halyard, Week 13: Site Seven

*Halyard* follows Jess Romano, the first data analyst at Halyard Outfitters, a kayak and bike rental company in Morgantown.

**Goes with**: [tb21. Tableau maps](/pages/course_dv/tb21-maps/index) and [tb31. Table calculations](/pages/course_dv/tb31-tablecalculations/index)

**Files**:
- [halyard_sites.xlsx](halyard_sites.xlsx), with sheets for `customers_by_county`, `candidate_sites`, `locations`, and `dci_counties` (the Distressed Communities Index data from dv10)
- [halyard_clean.xlsx](../jess06-summer/halyard_clean.xlsx), the cleaned data (for Part B)


## Chapter 13: Site Seven

Gary's answer was that his customers were mostly local. Only about 9 percent of 2023 revenue came from out-of-region customers. Walk-ups were the big unknown, but there was no sign of a wave of Pittsburgh tourists. He canceled a billboard on Route 119 and spent the money on a booth at the Masontown fair.

Tara's weekends came out to 48 percent of Cheat Lake's revenue, just under half. She kept the Tuesdays.

Keisha won her argument. E-bikes earned $15.00 per billed hour, the most of any gear type and nearly twice what a single kayak brought in. Dale ordered six more for Westover before Keisha had finished explaining the chart.

---

The credit union's loan committee met on April 18. Renee Adeyemi had been clear about what they wanted: *a clear case for where the seventh location goes and why.*

Dale had a list of candidate sites. He'd been keeping it on the back of a Sheetz receipt in his wallet for two years. Claire had added one. In the end there were four.

**Fairmont**, at Palatine Park on the Monongahela, twenty minutes south of the Opekiska outpost. **Kingwood**, on a flatwater stretch of the Cheat River above the Narrows. **Ohiopyle**, the busy whitewater town in Pennsylvania where the Great Allegheny Passage bike trail meets the Youghiogheny River. And **Greensboro**, a small river town on the Mon twelve miles north of Point Marion.

Jess looked at the list and felt something tighten in her chest.

She had grown up in Fairmont. Her parents still lived four blocks from Palatine Park. She had learned to ride a bike on the trail there.

She went to Claire's office and closed the door.

"I need to tell you something before I start," she said. "One of these sites is my hometown. I want it to win. I can feel myself wanting it to win."

Claire looked at her for a moment.

"Thank you for telling me," she said. "Then be twice as careful. Show your work, put the evidence where anyone can check it, and let the numbers argue. If Fairmont is the right answer, it'll survive. If it's not, you'll be the one who proved it."

---

Jess started with the question a rental business should ask first: *where do our customers already live?*

She had built a summary from the cleaned data: for every county that sent Halyard at least one account customer in 2023, how many distinct customers came from there and what they spent. In Tableau she gave the county and state fields geographic roles, so Tableau knew to treat them as places and not just text, and dropped them onto a map. The result was a **filled map**, each county shaded by the number of customers.

Monongalia County, home to five of the six shops, was the darkest by far. That was expected and told her almost nothing. The interesting part was the ring around it: which neighboring counties were already sending people to Halyard without any shop nearby.

Next was a factor Dale cared about more than he usually admitted. "I want this to do some good," he had said. "Not just make money. If we can put jobs somewhere that needs them, I want to know that."

The Distressed Communities Index from her dv10 lesson scored every county in the country on economic distress. Joining it to her customer data should have been simple, since both tables had a five-digit county code. But the DCI file stored its county ID as a *number*, and her customer table stored the code as *text*. That turned out to matter. A handful of Halyard customers came from counties in states like Connecticut and New Jersey, whose county codes begin with a zero. Stored as a number, `09001` becomes `9001` and no longer matches anything. It was the ZIP code problem from week 2 all over again, wearing a different hat. The fix was to build the code back into five characters of text.

Then she made a **point map** of the four candidate sites and the six existing shops from their latitude and longitude. She laid it on top of the county map as a **dual-axis map**, so one picture showed the shops, the candidates, and the shading underneath. She chose a single-hue sequential palette for distress, light to dark, and thought hard about it. A county is not a statistic. People live there. She avoided red. She wanted the map to say *opportunity*, not *danger*.

Her tb21 notes had one more warning. Web maps use a projection that stretches areas as you move away from the equator. At West Virginia's latitude the distortion was small and the same for every county in the picture, so comparisons held. But if she had been comparing Maine to Florida, she'd have needed to say so.

---

Marty had his own questions, and they weren't about maps. They were about cash.

"Opening a new shop eats money before it makes any," he said. "I want to know when in the year our money actually comes in. And I want to see who's growing, not just who's big."

Those were table calculation questions. The tb31 lesson drew the line carefully. A calculated field works row by row, on the data. A table calculation works on the numbers *already in the view*: a running total down the months, each location's percent of the whole, the change from one year to the next, a rank.

She built Marty's cash view as a running total of monthly revenue, converted to a percent of the year's total. The line crawled along the bottom through the winter, then shot up in a steep curve. There was a specific month when it crossed fifty percent. For a company planning to open a new shop by Memorial Day, that month mattered a lot. It was when the money would finally show up to pay for it.

Then she ranked the locations by revenue for each year and watched the order change. One shop had climbed the rankings faster than any other, and it wasn't the biggest. It was the one where the manager had taken a risk on e-bikes.

---

By Thursday night she had four candidates, one map, and a short table. For each site it listed customers already living in that county, the county's distress score, estimated trail traffic, and the number of competing outfitters within five miles.

No single site won on every column. One had the most visitors but nine competitors. One had the highest distress score and the fewest existing customers. One had a lot of customers and no competition but a lower distress score. One was small on almost every measure.

She wrote the recommendation the way her report lesson had taught her, conclusion first and evidence second. She included the honest limitations: her customer counts only covered people with accounts, the trail traffic numbers were estimates from Dale's contacts, and distress scores describe a county, not a riverbank.

The last line of the document was not in any template.

*Disclosure: the analyst grew up in one of the candidate communities. All data and calculations are included in the appendix so the committee can check them independently.*

She sent it to Claire at 11:48 p.m. and went to bed.


## Application Problem: Site Seven

This week you are Jess, building the evidence for the seventh location. You'll use maps for the site question and table calculations for Marty's cash questions.

**Time**: about 60–90 minutes.

**Write down your answers** to every numbered task. The in-class quiz will ask for the specific numbers you find. Save your workbook as `halyard_sites_v1.twbx`.

### Part A: Maps

1. **Customers by county.** Connect to [halyard_sites.xlsx](halyard_sites.xlsx) and open `customers_by_county`. Make sure `county_fips` is a **string**. Assign `state` the geographic role **State/Province** and `county` the role **County**. Double-click `county` to make a map, then put `customers_2023` on Color to create a filled map.
   - Not counting Monongalia, which county had the most Halyard customers in 2023? How many?

2. **The leading-zero problem.** Sort `customers_by_county` by `county_fips`. How many county codes begin with `0`? In `dci_counties`, `County ID` is stored as a number. Explain why those counties would fail to match if you joined `county_fips` to `STR([County ID])`. Then create a calculated field in `dci_counties` that fixes it:
   ```
   FIPS5 = RIGHT("0" + STR([County ID]), 5)
   ```

3. **Distress at each candidate site.** Relate `candidate_sites` to `dci_counties` on `county_fips` = `FIPS5`. (In the relationship dialog, choose **Create Relationship Calculation** for the DCI side.) Make a table of `site_name` and `2019-2023 Distress Score`.
   - Which candidate site is in the county with the highest distress score? What is the score?
   - What is the distress score for the Fairmont site's county?

4. **Dual-axis map.** Make a map of the `candidate_sites` using `latitude` and `longitude`. Add the existing `locations` as a second layer, either with **Add a Marks Layer** or with a dual-axis map as in [tb21](/pages/course_dv/tb21-maps/index), using a different shape or color for each. Label each point.

5. **Comparison table.** For each candidate, record 2023 customers living in its county (from `customers_by_county`), the distress score, `est_annual_trail_users`, and `competitors_within_5mi`.

### Part B: Table calculations for Marty

Connect to [halyard_clean.xlsx](../jess06-summer/halyard_clean.xlsx) (`rentals` related to `locations`).

6. **Percent of total.** Show 2023 `SUM(amount)` by `location_name`, then apply the **Percent of Total** quick table calculation. What share of 2023 revenue came from the Wharf? Round to one decimal place.

7. **Running total.** Put `MONTH(rental_date)` on Columns and `SUM(amount)` on Rows, filtered to 2023. Add a **Running Total** quick table calculation. Then edit the table calculation and add a secondary calculation of **Percent of Total**. In which month does cumulative revenue first pass 50 percent of the year?

8. **Rank.** Put `YEAR(rental_date)` on Columns and `location_name` on Rows, with `SUM(amount)` on Text. Apply a **Rank** quick table calculation computed down `location_name`. What was Westover's rank in 2021? In 2023?

### Deliverable: the site recommendation

Write a one-page recommendation to the loan committee. Include:

- your dual-axis map from task 4 (shading counties by customers or distress is a plus),
- your comparison table from task 5,
- a recommendation stated in the first sentence,
- two pieces of evidence with numbers,
- one honest limitation of the data, and
- one sentence on what the running-total chart from task 7 means for opening a new location before Memorial Day.

There is more than one defensible answer. Your grade depends on the quality of your evidence, not on which site you pick.
