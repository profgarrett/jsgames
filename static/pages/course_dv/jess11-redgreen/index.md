# Hart Outdoors, Week 11: Red and Green

*Hart Outdoors* follows Jess Romano, the first data analyst at Hart Outdoors, a family-owned kayak and bike rental company in Morgantown.

**Goes with**: [dv40. Colors](/pages/course_dv/dv40-colors/index), [tb03. Shaping data in Tableau](/pages/course_dv/tb03-basic-features/index), and [tb11. Chart refinements](/pages/course_dv/tb11-chart-refinements/index)

**Files**:
- [hart_marketing.xlsx](hart_marketing.xlsx), with 2023 rentals, promotions, marketing spend, and customers
- [hart_clean.xlsx](../jess06-summer/hart_clean.xlsx), the cleaned data (for task 6)


## Chapter 11: Red and Green

<!-- This chapter is written as scenes. Each scene's narrative is plain text and always shows. A scene with art is followed by an illustrated block (a fenced block tagged illustrated) holding its images (alt text in the brackets); readers see those blocks in Illustrated mode. In Text only mode, they see the alt text as a regular paragraph. The image generation needs to add speech balloons, as the conversation is not shown in text when the user is looking at the images. At the end of each block, the (parenthesis) should hold the path to the image that will be shown if the user is looking at the illustrated version -->

<!-- Scene 1: Twenty new e-bikes -->

The bridge loan came through the week before spring break.

```illustrated
![The committee approved it in one meeting, and Renee's note said only *Your memo did the work. —R.A.* Part of the money would carry the company through April. The rest went straight to a dealer in Pittsburgh, and on the Thursday of spring break a box truck backed up to the Westover shop and unloaded twenty brand-new e-bikes, matte gray, with batteries that could actually be replaced.](img/01_the_box_truck.jpg)
```

The board had loved the new packet too. The bar chart had settled the second-place question in a second: e-bikes, just ahead of tandem kayaks, which nobody had guessed. That had made the TrailWorks letter hurt even more. The histogram had surprised everyone. The most common actual rental was between one and two hours, even though most people paid for two or four. Saturday at 10 a.m. was the busiest hour of the week by a wide margin. Star City had the lowest median rental, $30, because its fleet leaned toward hybrid and kids' bikes, the cheapest things the company rented.

Dale was home, taking his pills and hating it. He had called Jed that morning with instructions. Somebody had to test-ride the new bikes before the public got them, and Jed was not allowed to do it alone, because nobody was allowed to do anything alone anymore.

```illustrated
![So on a gray Friday morning Jess stood in the Westover shop, a converted gas station with a mural of a heron on the side, while Keisha Dunn fitted her with a helmet.](img/02_keisha_fits_a_helmet.jpg)
```

```illustrated
!["You fixed my Saturday staffing," Keisha said. "Jed showed me the heat map. We're adding two people on Saturday mornings." She tightened Jess's seat post. "And people pay for four hours because they're scared two won't be enough. Then they're back in two and a half. I keep telling Dale we should sell a three-hour."](img/03_saturday_staffing.jpg)
```

```illustrated
![Jess wrote *3-hr option?* on her hand with a pen. Jed rolled a second bike out of the bay, grinning like a kid on the first day of summer. Then they rode north.](img/04_riding_north.jpg)
```

---

<!-- Scene 2: The rail-trail -->

```illustrated
![The rail-trail followed the river out of Westover, past the Wharf, flat and smooth and empty. The new bikes were quiet and quick. Jed rode beside her when the trail was wide enough and behind her when it wasn't, calling out the names of things as they passed: the university boathouse, the old railroad trestles, the rock where a river otter had lived for one summer when he was nine. Once, on a long straight stretch, he reached across the gap between the bikes and took her hand for about a hundred yards. Neither of them said anything about it.](img/05_on_the_trail.jpg)
```

About a mile short of Star City they came around a bend and stopped.

```illustrated
![A chain-link fence blocked the trail. A sign was zip-tied to it: **TRAIL CLOSED — BRIDGE REPAIR — DETOUR**. Below that, faded by a winter of weather, was a smaller notice with a date: *Closed June 2023 until further notice.*](img/06_the_fence.jpg)
```

The detour arrow pointed up a steep, narrow road with no shoulder and a lot of traffic.

```illustrated
![They stood there for five minutes, watching. A couple on hybrids rode up, read the sign, looked at the hill, and turned around. Then a dad with two kids on small bikes did the same thing.](img/07_riders_turn_around.jpg)
```

June 2023. The exact month Star City's line had fallen off the cliff.

```illustrated
!["Brett told Dad about this," Jed said slowly. "Last summer. I was there. Dad thought he was making excuses."](img/08_brett_told_dad.jpg)
```

Star City's customers mostly rode south toward town, the Wharf, and the waterfront restaurants. The closed bridge had cut them off from the best part of the trail. Brett Harlan hadn't been complaining. He'd been *reporting*, and nobody had believed him because there was no chart.

```illustrated
![Jess took a photo of the sign. Jed sent it to his father with one line: *Found Star City. Brett was right.*](img/09_found_star_city.jpg)
```

---

<!-- Scene 3: Marty -->

```illustrated
![On Monday, Marty was waiting at her desk. He didn't sit down. He looked at the floor, then at the window, then at her.](img/10_marty_waits_at_her_desk.jpg)
```

```illustrated
!["The rainbow chart," he said. "In Kyle's packet. And the map he used to make, with red for down and green for up." He paused. "I couldn't tell them apart. I'm red-green colorblind. I have been my whole life."](img/11_red_green_colorblind.jpg)
```

Jess didn't say anything. She had a feeling he'd rehearsed this.

```illustrated
!["I've been reading the tables in the back for nine years," Marty said. "I figured it was easier than explaining. Especially to my own son."](img/12_reading_the_tables.jpg)
```

Her color lesson had a number for this. Roughly one in twelve men has some form of color vision deficiency, most often red-green. In a room of twelve men, odds are at least one can't tell your red bars from your green ones. The company's board had three men on it. Red-for-bad and green-for-good is the single most common color scheme in business reporting, and for Marty it had been invisible.

```illustrated
!["Will you look at something for me?" Jess asked.](img/13_look_at_something.jpg)
```

She pulled up the year-over-year change by location. It was the comparison Kyle used to show on a red-green map. She rebuilt it as a bar chart, one bar per shop. Then she colored the bars with a *diverging* palette, orange for decline and blue for growth, fading to a neutral gray at zero. A diverging scale was right because the data had a meaningful middle. Zero change was the midpoint, and the question was which direction each shop went and how far. A sequential scale, light to dark, would have hidden that middle. Orange and blue were also a pair that almost everyone could tell apart, including people with red-green deficiency. As a second safeguard she made the chart readable without color at all: the bars went left of zero for decline and right for growth, and the value was labeled at the end of each one.

```illustrated
![Marty leaned in. "That's Star City," he said, pointing. "Going the wrong way. And Westover, going the right way." He straightened up. "I can see that."](img/14_i_can_see_that.jpg)
```

---

<!-- Scene 4: Eleven times -->

The second thing that week came from Donna, and it came in an email from Peak Social Media, the company's marketing contractor.

```illustrated
![*SPRING23 campaign results: The SPRING23 promotion drove over $44,000 in revenue on just $3,950 in channel spend: an 11x return!* There was a chart, with confetti.](img/15_the_confetti_email.jpg)
```

```illustrated
!["Is that right?" Donna asked. "Because if it is, I want to triple their budget. We could use an eleven-times anything right now."](img/16_triple_their_budget.jpg)
```

Jess opened Peak Social's attachment. They had used two tables: the 2023 rentals, each tagged with the promo code the customer used, and a promotions table listing each campaign. But the promotions table didn't have one row per campaign. It had one row per campaign *per channel*. SPRING23 had run on email, Instagram, and flyers, so it appeared three times, once for each channel, each with that channel's spend.

Jess's stomach did the thing it had done in Dale's planning meeting in January.

If you join rentals to that table on the promo code, every SPRING23 rental matches three promotion rows. Each rental gets copied three times, one copy per channel. Sum the amounts and you've counted every dollar three times. Nothing errors. Nothing turns red. It's the "why your total tripled" problem from her Tableau notes, almost word for word.

She checked the other promotions too. They didn't all run on three channels, which meant they wouldn't all be inflated by the same amount. You couldn't fix it by dividing everything by three.

Tableau gave her two ways to combine the tables. A physical join would glue them into one wide table and duplicate rows. A relationship, the logical layer with the noodles, kept each table at its own level of detail and wouldn't inflate the sum. She built it both ways, side by side, so she could show Donna exactly where Peak Social's number came from.

Peak Social's spend was in a separate sheet laid out the way a marketing contractor thinks: one row per channel, one column per month. Wide data again. She'd need to pivot it long before she could total it by month or compare it to revenue.

```illustrated
![And Donna had one more request, almost as an afterthought. "Gary wants to throw a thank-you cookout at Point Marion for our best Pennsylvania customers. Top five by spending last year. Can you get him names?"](img/17_garys_cookout.jpg)
```

Jess said yes. She was getting better at hearing the trap in a simple request. "Top five" and "Pennsylvania" were both filters. She knew from her notes that in Tableau, those two filters run at the same time unless you tell one of them to go first.


## Application Problem: Red and Green

This week you are Jess. You'll find out what SPRING23 really earned, reshape the marketing spend, find Gary's top customers without falling into the Top N trap, and fix the colors for Marty.

**Time**: about 60–90 minutes.

**Write down your answers** to every numbered task. The in-class quiz will ask for the specific numbers and names you find. Save your workbook as `hart_marketing_v1.twbx`.

### Part A: Why the total tripled

1. **Join (Peak Social's way).** Connect Tableau to [hart_marketing.xlsx](hart_marketing.xlsx). Drag `rentals_2023` onto the canvas and double-click it to open the physical layer. Drag `promotions` next to it to create an **inner join** on `promo_code`. On a sheet, put `promo_code` on Rows and `SUM(amount)` on Text.
   - What revenue does this show for SPRING23? (This should match Peak Social's claim.) Round to the nearest dollar.
   - Compare the number of rentals that have a promo code to the number of rows after the join. What happened?

2. **Relationship (the right way).** Create a **new data source** from the same file. This time drag `rentals_2023` to the canvas, then drag `promotions` beside it so Tableau creates a **relationship** (a noodle) on `promo_code`. Rebuild the same sheet.
   - What is SPRING23's true revenue? Round to the nearest dollar.
   - By what factor was each promotion inflated in the join? Why is TRAIL10 inflated by a different factor than SPRING23? Why isn't STUDENT inflated at all?
   - What was SPRING23's real return on spend (true revenue divided by its $3,950 in channel spend)?

### Part B: Pivot the spend

3. In the data source, add `marketing_spend`. Select the twelve month columns, right-click, and choose **Pivot**. Rename the new fields `Month` and `Spend`.
   - What was total marketing spend in 2023?
   - Which month had the highest total spend? Which channel had the highest spend for the year?

### Part C: The Top N trap

4. Relate `customers` to `rentals_2023` on `customer_id`. Make a sheet with `customer_id`, `first_name`, and `last_name` on Rows and `SUM(amount)` on Text, sorted descending.
   - Add `state` to Filters and keep only `PA`. Then add a **Top 5 by SUM(amount)** filter on `customer_id`. Who appears?
   - Right-click the `state` filter and choose **Add to Context**. Now who is the #1 Pennsylvania customer, and who is #3?
   - In one sentence, explain why the results changed. (See [tb03](/pages/course_dv/tb03-basic-features/index).)

### Part D: Colors Marty can read

5. **Year-over-year change.** Connect to [hart_clean.xlsx](../jess06-summer/hart_clean.xlsx) (`rentals` related to `locations`). Create calculated fields:
   ```
   Rev 2022 = IF YEAR([rental_date]) = 2022 THEN [amount] END
   Rev 2023 = IF YEAR([rental_date]) = 2023 THEN [amount] END
   YoY Change = (SUM([Rev 2023]) - SUM([Rev 2022])) / SUM([Rev 2022])
   ```
   Make a horizontal bar chart of `YoY Change` by `location_name`. Format it as a percentage.
   - What was Star City's year-over-year change? Westover's? Round to one decimal place.

6. **Color it right.** Drag `YoY Change` onto Color. Choose the **Orange-Blue Diverging** palette, check **Use Full Color Range**, and center it at 0 under **Advanced**. Add value labels to the bars. Then check your chart with a color-blindness simulator (for example, search for "Coblis color blindness simulator" and upload a screenshot). Does it still work?

### Deliverable: an email to Donna and Peak Social

Write a short email (200 words or fewer) and attach your Orange-Blue chart from task 6. Include:

- SPRING23's true revenue and return on spend, compared to Peak Social's claim,
- a plain-language explanation of why their number was too high (no jargon; Peak Social are not data people), and
- one sentence on how to avoid it next time.
