# Hart Outdoors, Week 8: The Loan

*Hart Outdoors* follows Jess Romano, the first data analyst at Hart Outdoors, a family-owned kayak and bike rental company in Morgantown.

**Goes with**: [dv46. Report](/pages/course_dv/dv46-report/index), [dv30. Visual perception](/pages/course_dv/dv30-visualperception/index), and [tb01. Tableau interface and data](/pages/course_dv/tb01-interface/index)

**Files**:
- [loan_deck_2023_chart.png](loan_deck_2023_chart.png), the chart from last year's loan presentation
- [hart_clean.xlsx](../jess06-summer/hart_clean.xlsx), the cleaned data from week 6


## Chapter 8: The Loan

<!-- This chapter is written as scenes. Each scene's narrative is plain text and always shows. A scene with art is followed by an illustrated block (a fenced block tagged illustrated) holding its images (alt text in the brackets); readers see those blocks in Illustrated mode. In Text only mode, they see the alt text as a regular paragraph. The image generation needs to add speech balloons, as the conversation is not shown in text when the user is looking at the images. At the end of each block, the (parenthesis) should hold the path to the image that will be shown if the user is looking at the illustrated version -->

<!-- Scene 1: Pay now -->

In 2023, Hart Outdoors gave up $2,735 in early-payment discounts, almost all of it to Riverside Paddle Supply. It paid twenty-four bills late, every one of them to Coastline POS or Peak Social Media, every single month. Three bills were still unpaid at year's end. One of them, from Summit Signs, turned out to be disputed. Nobody remembered why, and Donna spent an afternoon on the phone resolving it.

```illustrated
![By the first of March, Donna had a new rule taped to her monitor in red marker, right next to the loon: *RIVERSIDE + APPALACHIAN = PAY NOW. COASTLINE BY THE 10TH.*](img/01_donnas_new_rule.jpg)
```

---

<!-- Scene 2: A bridge -->

```illustrated
![The money problem had a shape now, and Marty drew it for Jess on his legal pad. The company spent all winter paying rent, insurance, and salaries while almost nothing came in. In a normal year, the savings from last summer carried it to Memorial Day. This year there were no savings from last summer. There was a loss. Without help, the company would run out of cash sometime in April, right before the season that would have saved it.](img/02_marty_draws_the_problem.jpg)
```

```illustrated
!["So we need a bridge," Marty said. "Enough to get from here to June. And enough on top of that to replace the e-bikes, because a summer without e-bikes is a summer we don't make back the bridge."](img/03_we_need_a_bridge.jpg)
```

```illustrated
![The Cheat Ridge Credit Union occupied a brick building on the Westover side of the river, with a drive-through and a bowl of lollipops at every desk. Renee Adeyemi was the commercial loan officer. She had a reading lamp and a red pen, and in fifteen years she had approved a lot of small-business loans and declined more. Marty had trained her, a long time ago, before he left banking.](img/04_cheat_ridge_credit_union.jpg)
```

Marty brought Jess to the first meeting. Dale stayed home, which Marty said was a strategic decision.

```illustrated
!["I'll be honest with you both," Renee said. "Last year's application didn't go well." She slid a stapled printout across the desk. It was the deck Kyle had made. "Your business looked fine. But this didn't help you."](img/05_last_years_application.jpg)
```

```illustrated
![Marty looked at the deck with the expression of a man whose son had made it.](img/06_kyles_deck.jpg)
```

```illustrated
![Renee had circled one chart in red. A bar chart, two bars, 2021 and 2022. The title read **Hart Outdoors: Explosive Growth!** The 2022 bar towered over the 2021 bar, almost three times as tall.](img/07_explosive_growth.jpg)
```

Jess looked at the vertical axis. It didn't start at zero. It started at $550,000.

```illustrated
!["When I see a chart like this," Renee said, "I don't think *explosive growth*. I think *someone is trying to sell me something*. Then I wonder what else they're trying to sell me."](img/08_trying_to_sell_me_something.jpg)
```

She tapped the margin, where she had written *axis!!* with two underlines.

```illustrated
!["Here's what I need this year," she said. "One page. Tell me what you want, why the business can support it, and what could go wrong. Put the answer in the first sentence. I read four hundred of these a year. If I have to hunt for your point, I assume you don't have one."](img/09_one_page.jpg)
```

---

<!-- Scene 3: The lie factor -->

Back at the office, Jess scanned Kyle's chart and stared at it.

Her perception lesson had covered this almost exactly. The eye reads a bar's *length* as its value. That's why bar charts work so well, and it's also why a bar chart with a truncated axis is so dangerous. If the axis starts at $550,000, the 2021 bar isn't $602,321 long. It's $52,321 long, the part sticking up above the baseline. The 2022 bar shows only its part above $550,000 too. The real difference between the two years was modest. The difference between the two *bars* was enormous.

Edward Tufte had a name for how badly a graphic exaggerates: the **lie factor**. It's the size of the effect shown in the graphic divided by the size of the effect in the data. A lie factor of 1 means the picture is honest. Tufte drew the line at about 1.05. Anything bigger than that, and the graphic is misleading.

Jess worked it out on a sticky note: the percent change in the data, then the percent change in the bar lengths measured from the baseline, then one divided by the other. She looked at the result and stuck the note to Marty's legal pad without comment.

Then she noticed something worse. The chart's 2022 label still included Ray's $22,500 kayak. The chart wasn't just stretched. Even the number at the top of the bar was wrong.

---

<!-- Scene 4: Tableau -->

For the new memo, she wanted to start over with the cleaned data, and she wanted to try Tableau.

Marty had gotten the company a Tableau license the week before. Power BI had been the right tool for Donna's monthly report. It was a fixed, repeatable report that refreshed itself. But for exploring, and for building the polished charts a loan committee would look at, Jess wanted something faster to iterate in.

She connected Tableau to `hart_clean.xlsx`, dragged `rentals` onto the canvas, and then added `locations` and `gear` beside it. Tableau drew flexible lines between them, *noodles*, which it called relationships. Each table kept its own level of detail until a chart needed them together.

The Data pane split her fields into two groups, and Jess remembered the two questions Tableau asks about every field. Is it a dimension or a measure? Is it discrete (blue) or continuous (green)? Most of the fields had landed where she expected. `location_name` was a blue dimension. `amount` was a green measure.

But `customer_id` was sitting under Measures. So were `rental_id` and `gear_id`. Tableau saw numbers and assumed they were quantities to add up. She dragged `customer_id` onto a sheet out of curiosity and got `SUM(customer_id)`, a nine-digit total of ID numbers that meant absolutely nothing. It was the dv10 lesson in a new outfit. An ID is a label that happens to be written in digits. She converted all three to dimensions.

She built the chart she wanted for the memo. Total revenue by year, 2021 through 2023, with the axis starting at zero. With an honest baseline the growth didn't look explosive. It looked steady, real, and believable, which for a loan committee was better. She replaced the default title with a sentence that stated the takeaway.

---

<!-- Scene 5: The memo -->

The memo took longer than the chart, because this time the news was not all good.

Her report lesson had been blunt: a report is a concise argument for a specific conclusion from specific evidence. It is not a diary. So the memo opened with one sentence that said what the company wanted, how much, and why it could repay it. Then came a short paragraph on the data: where it came from and how she had cleaned it. Then the results, built around the chart: three years of steady growth in revenue. Then the hardest paragraph to write.

She made herself write it honestly. Hart Outdoors had lost money in 2023, because it had spent as if revenue had doubled. It had already closed its one unprofitable shop and changed how it paid its bills. Revenue depended heavily on summer weather. Star City had dropped sharply in mid-2023, and she still didn't know why. Three years of data was not a long track record. And the e-bikes, the newest and busiest part of the fleet, could no longer be repaired.

```illustrated
!["You're telling the bank we lost money?" Dale asked when he read the draft.](img/10_we_lost_money.jpg)
```

```illustrated
!["She's going to find out anyway," Jess said. "Better that she reads it in our memo, next to what we already did about it, than finds it on her own."](img/11_better_in_our_memo.jpg)
```

```illustrated
![Dale read it again. Then he signed the cover letter.](img/12_dale_signs.jpg)
```

```illustrated
![Renee's reply came three days later. Jess read it out loud to Jed, who had come upstairs with two coffees and a reason that Donna didn't believe. *Much better. Honest about the loss, clear about the fix. I can take the bridge loan and the e-bikes to committee. —R.A.*](img/13_renees_reply.jpg)
```

```illustrated
![Jed held up his coffee. Jess tapped hers against it. Across the office, Donna turned a page in the master workbook and did not look up, very deliberately.](img/14_two_coffees.jpg)
```


## Application Problem: The Loan

This week you are Jess. You'll measure what was wrong with last year's chart, set up Tableau, and write the one-page memo for the credit union.

**Time**: about 60–90 minutes.

**Write down your answers** to every numbered task. The in-class quiz will ask for the specific numbers you find.

### Part A: The lie factor

1. Open [loan_deck_2023_chart.png](loan_deck_2023_chart.png). Using the values labeled on the bars and the axis minimum:
   - **Effect in the data**: the percent change from 2021 to 2022, `(2022 − 2021) / 2021`. Round to one decimal place.
   - **Effect shown in the graphic**: the percent change in bar *length* measured from the axis baseline, `((2022 − axis min) − (2021 − axis min)) / (2021 − axis min)`. Round to one decimal place.
   - **Lie factor**: graphic effect divided by data effect. Round to one decimal place. Is the chart misleading by Tufte's standard?

2. Name two other perception problems from [dv30](/pages/course_dv/dv30-visualperception/index) that could make a chart mislead a reader, even with honest numbers.

### Part B: Tableau

3. **Connect.** Install Tableau Desktop or Tableau Public (see [tb01](/pages/course_dv/tb01-interface/index)). Connect to [hart_clean.xlsx](../jess06-summer/hart_clean.xlsx). Drag `rentals` onto the canvas, then add `locations` (related on `location_id`) and `gear` (related on `gear_id`).

4. **Dimensions and measures.** Before changing anything, look at the Data pane. Under which heading does Tableau list `customer_id`? What does it show if you drag `customer_id` onto Rows? Convert `rental_id`, `customer_id`, and `gear_id` to dimensions.

5. **First views.**
   - Put `location_name` on Rows and `SUM(amount)` on Columns. Add `rental_date` to Filters and keep only 2023. What was Westover's 2023 revenue? Round to the nearest dollar.
   - How many rental rows are there in 2023? Use the `rentals (Count)` field that Tableau creates for each table.
   - How many distinct gear types are in the `gear` table?

6. **The honest chart.** Build a bar chart of total revenue by `YEAR(rental_date)` for 2021–2023. Make sure the axis starts at zero, and give it a title that states the takeaway as a sentence. Export it as an image.

### Deliverable: a one-page memo to the credit union

Write a one-page memo to Renee Adeyemi following the structure in [dv46](/pages/course_dv/dv46-report/index), condensed to fit:

1. **Title and introduction**: a thesis sentence stating what Hart Outdoors wants and why it can support it.
2. **Data**: where the data came from and how it was cleaned (two or three sentences).
3. **Results**: your honest chart from task 6, with a takeaway title, plus one or two supporting numbers.
4. **Limitations**: at least two real risks.
5. **Conclusion**: one or two sentences.

You may assume Hart Outdoors is asking for $180,000: a bridge loan to carry the company to June, plus new e-bikes to replace a fleet that can no longer be repaired. Be honest that the company lost money in 2023. Single-spaced, 12-point font, one page including the chart.
