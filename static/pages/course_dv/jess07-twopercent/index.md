# Hart Outdoors, Week 7: Two Percent

*Hart Outdoors* follows Jess Romano, the first data analyst at Hart Outdoors, a family-owned kayak and bike rental company in Morgantown.

**Goes with**: [bi03. PowerBI visualizations](/pages/course_dv/bi03-vis/index)

**Files**:
- [hart_ap.xlsx](hart_ap.xlsx), Hart Outdoors' accounts payable for 2022–2023, with a `vendors` sheet and a `bills` sheet


## Chapter 7: Two Percent

<!-- This chapter is written as scenes. Each scene's narrative is plain text and always shows. A scene with art is followed by an illustrated block (a fenced block tagged illustrated) holding its images (alt text in the brackets); readers see those blocks in Illustrated mode. In Text only mode, they see the alt text as a regular paragraph. The image generation needs to add speech balloons, as the conversation is not shown in text when the user is looking at the images. At the end of each block, the (parenthesis) should hold the path to the image that will be shown if the user is looking at the illustrated version -->

<!-- Scene 1: Summer, defined -->

Summer 2023 had brought in $475,840, about 62 percent of the whole year. Dale and Donna argued for twenty minutes about whether summer *should* start on Memorial Day. Then they agreed to leave it at June through August "for now," which Jess suspected meant forever.

Opekiska had the highest average rental of any shop, at $53.57, because so many of its customers took canoes out for a day or overnight. That had always been its argument for staying open. It just hadn't been enough. And Donna's question had the answer that made her say "Huh." Customers who first signed up in 2023 had spent $387,962 that same year. That was more than half of all revenue, from people the company hadn't known existed in December. The regulars mattered, but the business ran on new faces every summer. Donna wrote *MARKETING???* on a sticky note and stuck it to her monitor.

---

<!-- Scene 2: Marty's folder -->

```illustrated
![Marty came upstairs on Monday holding a manila folder. "You've spent a month on the money coming in," he said. "We're losing money, so let's look at the money going out."](img/01_marty_brings_a_folder.jpg)
```

```illustrated
![The folder held a stack of vendor invoices. Marty set them on Jess's desk one at a time, like a man laying down a winning hand. Riverside Paddle Supply. TrailWorks Bike Co. Appalachian Parts & Repair. Coastline POS. A few others.](img/02_the_invoices.jpg)
```

```illustrated
!["Donna pays every bill on the twenty-fifth," Marty said. "She has done it every month since my sister and Dale had one trailer and a checkbook. She has never missed one. I want to know what that costs us."](img/03_every_bill_on_the_25th.jpg)
```

"Costs us?"

```illustrated
![Marty tapped the top invoice. In the corner, in small print under the date, it said **Terms: 2/10 net 30**.](img/04_terms_two_ten_net_thirty.jpg)
```

Jess knew this one from her accounting class. *2/10 net 30* meant that if Hart Outdoors paid within 10 days of the invoice date, it could take 2 percent off. Otherwise the full amount was due in 30 days. Two percent didn't sound like much. But giving it up just to hold onto the cash for another twenty days was, in effect, borrowing money at a very high interest rate. Marty, the former loan officer, had obviously done that math a long time ago.

```illustrated
!["Riverside bills us on the second or third of every month," Marty said. "Donna pays on the twenty-fifth. That's day twenty-two. We have never once taken their discount."](img/05_day_twenty_two.jpg)
```

```illustrated
![He laid down another invoice, from Coastline, the POS company. It was stamped **PAST DUE** in red. "And this one," he said. "Net ten. They send us a late notice every month. Donna throws them away, because she knows she's going to pay on the twenty-fifth."](img/06_past_due.jpg)
```

---

<!-- Scene 3: The report -->

Jess loaded the accounts payable data into Power BI that afternoon. There were two tables: `vendors`, with each vendor's payment terms broken into a discount percentage, discount days, and net days, and `bills`, with one row per invoice. Each bill had a bill date, a due date, a paid date, and an amount.

Before any chart, she needed three calculated columns, because each one belonged to a single bill:

*Days to Pay*: how many days passed between the bill date and the paid date. She remembered to handle the unpaid bills, the ones with a blank paid date, so they wouldn't turn into nonsense numbers.

*Paid Late*: whether the paid date came after the due date.

*Discount Lost*: if the vendor offered a discount and the company paid after the discount window closed, how much money it left on the table.

Then came the measures that would add them up. Total billed. Discounts lost. Number of late bills. Average days to pay.

The report page came together quickly, because she knew who it was for. A year slicer across the top. Three cards: what the company was billed, what it had given up in discounts, and how many bills it paid late. A bar chart of average days to pay by vendor, sorted, so the slowest vendor sat at the top. A column chart of discounts lost by vendor. And a small table listing every bill that was still unpaid.

Marty wanted to see both the chart and the underlying numbers, so Jess used bookmarks. One button showed the bar chart and another swapped it for a table with the same data, both in the same spot on the page. When Marty hovered over a vendor's bar, a custom tooltip popped up with that vendor's terms and how many bills they had sent that year.

```illustrated
![The numbers were real money. Not enough to fix the year by themselves, but the kind that pays for a seasonal employee or a few new boats. Jess looked at the discount column for a long time.](img/07_the_discount_column.jpg)
```

---

<!-- Scene 4: Telling Donna -->

The hard part wasn't Power BI. It was Donna.

Jess thought about it all evening. Donna had done exactly the same thing for almost thirty years. She paid every bill, every month, without fail. Nobody had ever told her that paying *one* vendor on the third instead of the twenty-fifth was worth thousands of dollars. The problem was a policy, not a person.

So the next morning Jess asked Donna to look at the report before anyone else did.

```illustrated
![Donna read the discount column. She read it again. Her face did something complicated.](img/08_donna_reads_the_report.jpg)
```

```illustrated
!["Two-ten," she said finally. "I always thought that was a date. February tenth. I figured it was when they set up our account."](img/09_i_thought_it_was_a_date.jpg)
```

```illustrated
!["It's an easy thing to miss," Jess said, and meant it. "It's printed in six-point type."](img/10_six_point_type.jpg)
```

```illustrated
![Donna was quiet for a moment. Then she pulled the Riverside invoice toward her and drew a big circle around the terms with a red pen.](img/11_the_red_circle.jpg)
```

```illustrated
!["So I pay Riverside when it comes in," she said. "And Appalachian, if it's one of theirs. And Coastline by the tenth so they stop yelling at me." She looked at Jess. "What else?"](img/12_what_else.jpg)
```

"That's the big stuff."

```illustrated
![Donna nodded. She capped the red pen. Then, instead of turning back to her monitor, she turned her chair to face Jess.](img/13_donna_turns_her_chair.jpg)
```

"Can I ask you something that isn't about bills?"

"Sure."

```illustrated
!["Are you planning on staying? In the area, I mean." Donna said it lightly, the way she might ask whether Jess wanted the last donut. "You're still in that sublet on Willey Street, month to month. Your car still has a Pittsburgh parking pass on the mirror. If you're staying, maybe it's time to find somewhere permanent. Sign a real lease. Buy a couch." She paused. "And if you're not, that's all right too. I'd just like to know before I get attached."](img/14_are_you_staying.jpg)
```

```illustrated
![Jess opened her mouth and found she did not have an answer. Three months ago she would have had one ready.](img/15_no_answer_ready.jpg)
```

"I'll think about it," she said.

"That's all I'm asking," Donna said, and turned back to her invoices.

---

<!-- Scene 5: The dock at Westover -->

```illustrated
![Dale saw the report on Thursday, on the dock at Westover, where he was helping Keisha reattach a gangway that had come loose over the winter. He didn't own a laptop that anyone had seen him use.](img/16_dale_on_the_dock.jpg)
```

That was why Jess had built the mobile layout. The cards were stacked at the top, big enough to read in sunlight, with the vendor bar chart below them, and nothing else. She texted him a link.

```illustrated
![Dale took off one glove, scrolled with his thumb, and frowned at the discount card. "That's real," he said.](img/17_thats_real.jpg)
```

"That's real," Jess said.

```illustrated
![He might have said more, but Keisha came up the ramp holding a letter. It was from TrailWorks Bike Co.](img/18_keisha_brings_a_letter.jpg)
```

Volt, the company that made every one of their e-bikes, had filed for bankruptcy over the winter. TrailWorks was closing its service department. There would be no more batteries, no more motors, and no warranty repairs. *We regret any inconvenience.*

```illustrated
!["Three of mine are already dead," Keisha said. "Batteries. I've been waiting on parts since January. Now I'm guessing there aren't any parts."](img/19_three_already_dead.jpg)
```

Dale read the letter twice. The e-bikes were the newest thing in the fleet and the only thing that rented out every nice weekend. Every time one broke from now on, it would stay broken. And summer was ten weeks away.

```illustrated
!["We need new e-bikes before May," Keisha said. "A lot of them."](img/20_new_e_bikes_before_may.jpg)
```

```illustrated
!["We can't afford new e-bikes," Dale said. "We can barely afford the old ones." He folded the letter, put it in his jacket, and pulled his glove back on. Then he looked at Jess.](img/21_cant_afford_new_e_bikes.jpg)
```

```illustrated
!["Well," he said. "The bank called. They want a memo."](img/22_the_bank_wants_a_memo.jpg)
```


## Application Problem: Two Percent

This week you are Jess, building the accounts payable report for Marty and Dale.

**Time**: about 60–90 minutes.

**Write down your answers** to every numbered task. The in-class quiz will ask for the specific numbers you find. Save your file as `hart_ap_v1.pbix`.

### Tasks

1. **Load and relate.** Load both sheets of [hart_ap.xlsx](hart_ap.xlsx). In Power Query, set `bill_date`, `due_date`, and `paid_date` to **Date**. Make sure `bills[vendor_id]` relates to `vendors[vendor_id]` (many-to-one).

2. **Calculated columns.** In the `bills` table, add:
   ```
   Bill Year = YEAR(bills[bill_date])

   Days to Pay = IF(ISBLANK(bills[paid_date]), BLANK(),
                    DATEDIFF(bills[bill_date], bills[paid_date], DAY))

   Paid Late = IF(ISBLANK(bills[paid_date]), BLANK(),
                  IF(bills[paid_date] > bills[due_date], 1, 0))

   Discount Lost = IF(NOT(ISBLANK(bills[paid_date]))
                      && RELATED(vendors[discount_pct]) > 0
                      && bills[Days to Pay] > RELATED(vendors[discount_days]),
                      bills[amount] * RELATED(vendors[discount_pct]), 0)
   ```
   Why does `Days to Pay` need the `ISBLANK` check? (Hint: try it without and look at the unpaid bills.)

3. **Measures.**
   ```
   Total Billed = SUM(bills[amount])
   Discounts Lost = SUM(bills[Discount Lost])
   Late Bills = SUM(bills[Paid Late])
   Avg Days to Pay = AVERAGE(bills[Days to Pay])
   Unpaid Bills = COUNTROWS(FILTER(bills, ISBLANK(bills[paid_date])))
   ```

4. **Build the report page.** Add a slicer on `Bill Year` and set it to 2023. Then add:
   - cards for `Total Billed`, `Discounts Lost`, and `Late Bills`,
   - a bar chart of `Avg Days to Pay` by `vendor_name`, sorted descending,
   - a column chart of `Discounts Lost` by `vendor_name`, and
   - a table of unpaid bills showing `vendor_name`, `bill_date`, and `amount`. (Clear the year slicer for this one, or use a visual-level filter where `paid_date` is blank.)

   Record for 2023: total billed, discounts lost (both to the nearest dollar), number of late bills, the vendor with the highest average days to pay, the vendor responsible for most of the lost discounts, and which vendors were paid late. Then record how many bills are unpaid in the whole file.

5. **Bookmarks.** Put a table of `vendor_name` and `Avg Days to Pay` directly on top of your bar chart. Using the **Selection** pane and the **Bookmarks** pane, create one bookmark that shows only the chart and another that shows only the table. Add two buttons that switch between them.

6. **Custom tooltip.** Create a new page, set its **Page information → Allow use as tooltip** to on, and set its canvas size to **Tooltip**. Add a card or small table showing `terms`, `Total Billed`, and `Late Bills`. On the main page, set the bar chart's tooltip to that page.

7. **Mobile layout.** Use **View → Mobile layout** to arrange the three cards and the bar chart for a phone screen.

### Deliverable: a recommendation for Dale and Marty

Submit your `.pbix` file and a Word document with:

- a screenshot of your mobile layout, and
- a three-sentence recommendation: what should change about when Hart Outdoors pays its bills, about how much that would have saved in 2023, and which vendor relationship needs attention first. Write it so it criticizes the policy, not the person who followed it.
