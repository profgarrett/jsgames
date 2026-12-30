# Hart Outdoors, Week 3: The Total Row

*Hart Outdoors* follows Jess Romano, the first data analyst at Hart Outdoors, a family-owned kayak and bike rental company in Morgantown.

**Goes with**: [dv20. Understand table structure](/pages/course_dv/dv20-tablestructure/index), [dv21. Aggregation and joins](/pages/course_dv/dv21-aggregationjoins/index), [sql04. Aggregation](/pages/course_dv/sql04-aggregation/index), and [sql05. Joins](/pages/course_dv/sql05-joins/index)

**Files**:
- [dale_revenue_2021-2023.xlsx](dale_revenue_2021-2023.xlsx), Dale's revenue summary
- [hart.db](../jess02-fields/hart.db), the same POS database from week 2


## Chapter 3: The Total Row

<!-- This chapter is written as scenes. Each scene's narrative is plain text and always shows. A scene with art is followed by an illustrated block (a fenced block tagged illustrated) holding its images (alt text in the brackets); readers see those blocks in Illustrated mode. In Text only mode, they see the alt text as a regular paragraph. The image generation needs to add speech balloons, as the conversation is not shown in text when the user is looking at the images. At the end of each block, the (parenthesis) should hold the path to the image that will be shown if the user is looking at the illustrated version -->

<!-- Scene 1: The typo -->

```illustrated
![Jed remembered the trip. "Older couple from Ohio," he said. "Three days down to Point Marion and back, camping on the bank. Two hundred twenty-five bucks for the tandem. Ray rang it up. That was his first weekend on the counter."](img/01_jed_remembers_the_trip.jpg)
```

The POS had it as $22,500.00. Ray had typed the number without the decimal point. The tablet hadn't complained, because nothing in the system said a kayak couldn't cost as much as a used car. For eighteen months, that one typo had been the best August the Wharf ever had.

The second-largest amount in the database was real. It was $14,800 for a three-day corporate retreat at Point Marion in June 2022, sixty people and every boat Gary Wolfe could find. Donna had booked it herself. Gary still talked about it. It explained Point Marion's spike, and it was a legitimate outlier: rare, enormous, and exactly the kind of record you would never want to delete just because it looked strange.

Jess's data quality log ran to eleven rows by Friday. West Virginia was spelled four different ways. Hundreds of out-of-state ZIP codes had lost their leading zeros. More than a thousand rentals had no status at all. Seven thousand rentals had no customer, which turned out to be correct, since walk-ups don't get accounts. The laminated dictionary was wrong or out of date in at least three places. She sent the log to Donna with a note at the top: *None of these are anyone's fault. Most of them are the software's.*

```illustrated
![Donna forwarded it to Dale with one line of her own: *This is why we hired her.*](img/02_donna_forwards_the_log.jpg)
```

---

<!-- Scene 2: The planning meeting -->

On Monday there was a planning meeting.

```illustrated
![Dale ran it the way he ran everything, standing up, with a dry-erase marker he never used. Donna sat beside the window with the master workbook open on her laptop. Marty Shaw, the CFO, sat at the end of the table with a yellow legal pad. Marty was Donna's younger brother and a former loan officer. He was the only person at Hart Outdoors who read the footnotes. He did not say much. When he did, people wrote it down. Jed leaned against the back wall in a fleece with the company logo on it and did not sit down, and Jess was careful not to look at him.](img/03_the_planning_meeting.jpg)
```

Dale put his summary on the TV.

**Revenue more than doubled, 2021 to 2023.**

Below it was a small table. Three years, a revenue number for each, and a growth figure with an *x* after it. Next to that, an average dollar amount per rental for each year. And at the bottom, in red: *Revenue more than doubled!*

```illustrated
!["Eighteen thousand customers last year," Dale said. "Two and a half times the revenue. That's the story for the bank."](img/04_eighteen_thousand_customers.jpg)
```

```illustrated
![Jess felt her stomach drop through the floor and into the bike shop.](img/05_stomach_drops.jpg)
```

She had spent a week inside these numbers. She knew roughly what 2023 had been, and she knew roughly what 2021 had been, and the one was not two and a half times the other. Not even close.

```illustrated
![Donna caught her expression and raised one eyebrow a millimeter. *Not here.*](img/06_donna_raises_an_eyebrow.jpg)
```

Jess wrote on her pad: *ask for the file.*

---

<!-- Scene 3: Dale's spreadsheet -->

```illustrated
![After the meeting she asked Dale, carefully, whether she could look at his spreadsheet. "To build the charts for the bank," she said, which was true.](img/07_ask_for_the_file.jpg)
```

He emailed it from his phone before he reached the bottom of the stairs.

The file had two sheets. The `Revenue` sheet was laid out the way a person thinks, not the way a database thinks. Each year was its own block: a title row, a header row, six location rows, and a row labeled **Total**. Months ran across the columns, January through December, then a `Year Total`, a count of `Rentals`, and an `Avg $/Rental`. Three blocks were stacked one above the other with blank rows between them.

Jess recognized it right away from dv20. This was wide data, with one variable (the month) spread across twelve columns. And every block ended in a roll-up row. The Total row wasn't a location. It was the sum of the locations, sitting in the same columns, looking exactly like data. Any formula that grabbed the whole column would grab the Total along with everything it totaled.

She clicked over to the `Summary` sheet and clicked on the 2021 revenue cell. The formula summed six rows, the six locations. She clicked on 2022. Six rows again.

She clicked on 2023.

Seven rows.

Somewhere along the way, someone had copied the formula down and dragged the range one row too far. Or Kyle had. It didn't matter who. The 2023 number counted every location once, and then counted all of them again through the Total row.

Then she looked at the averages. Dale's company-wide "average dollars per rental" for each year was an `AVERAGE()` of the six location averages. That treated tiny Opekiska, with about a thousand pricey canoe trips a year, as equal to the Wharf, with many times the rentals. An average of averages is only right when every group is the same size, and the six shops were nothing like the same size. The true average had to be total revenue divided by total rentals.

And "eighteen thousand customers"? She had a feeling about that one too. The count in Dale's sheet was rentals, not people. A regular who came back twelve times was twelve rows, not twelve customers.

---

<!-- Scene 4: Keys and orphans -->

She didn't want to walk into Dale's office with one mistake. She wanted to walk in with all of them, measured, so the conversation would be about the corrected number and not about whether she was right.

So she went back to the database to check its structure too.

First the primary key. If `rental_id` really identified one rental, then the number of rows and the number of distinct rental IDs should match.

```sql
SELECT COUNT(*), COUNT(DISTINCT rental_id) FROM rentals;
```

They didn't match.

She'd find out where the extra rows came from in a minute. First she wanted to try the join she'd been planning: rentals to gear, so she could see revenue by gear type. Every rental's `gear_id` should match a row in the gear table. That's what a foreign key is for. She wrote it as a `LEFT JOIN`, so that any rental without a match would still show up, with nothing on the gear side.

```sql
SELECT r.*, g.gear_type
FROM rentals r
LEFT JOIN gear g ON r.gear_id = g.gear_id
WHERE g.gear_id IS NULL;
```

The group packages showed up, which she expected. They had no `gear_id` at all. But below them were hundreds more rentals whose gear IDs were perfectly real-looking numbers that didn't exist anywhere in the gear table. Orphaned records. Boats that, as far as the database knew, had never been bought.

```illustrated
![Jess sat back. Somebody, somewhere, was renting kayaks that didn't exist.](img/08_kayaks_that_dont_exist.jpg)
```

She picked up her pen and started a new list. This one had a title: *What Dale's number should be.*

---

<!-- Scene 5: The loss -->

The list kept growing, and by Wednesday it had raised a question she couldn't answer from the rentals at all. Revenue was only half of a business. The bank would want to know what it cost to earn.

```illustrated
![She asked Donna for the expense side of the master workbook. Donna hesitated for a moment, as if she were deciding something. Then she sent the tab.](img/09_donna_sends_the_tab.jpg)
```

Jess put her corrected revenue next to the costs. Against Dale's doubled number, 2023 looked like the best year in company history. Against the real number, Hart Outdoors had lost money. Not a rounding error. Tens of thousands of dollars.

It wasn't hard to see why. Somebody had planned 2023 around a company that was growing twice as fast as it really was. There had been new paddleboards from Riverside, a dozen new e-bikes from TrailWorks, and extra seasonal hires at every shop. Each one made sense if revenue had doubled. Revenue hadn't.

Then she split the costs by shop: each one's lease, staff, insurance, and equipment. Four of the six shops covered their own costs with room to spare. Star City barely did, which was one more reason to find out what had happened in June. And one shop didn't come close. Opekiska's canoe trips were the most expensive rentals the company sold, but the outpost was small, far from everything else, and needed a lease, a shuttle van, a driver, and its own insurance for overnight trips. It had lost money in every year of the data.

```illustrated
![Jess looked at the number for a long time. She thought about Hank Moyers, who ran Opekiska and whom she had met exactly once, by phone. She thought about the seasonal staff out there, whose names she didn't know yet.](img/10_thinking_of_hank.jpg)
```

```illustrated
![Then she wrote the sentence she was going to have to say out loud: *Hart Outdoors lost money in 2023, and it needs to close a location.*](img/11_the_sentence.jpg)
```

---

<!-- Scene 6: Ice cream? -->

```illustrated
![The email came at 9:14 that night. The subject line was *ice cream?* *Hey. I know I'm probably the last person you want to hear from, and I know I owe you about four years of phone calls. Kirby's out past University High still does soft serve out of one window and night crawlers out of the other. Saturday? No pressure. —J*](img/12_the_email.jpg)
```

```illustrated
![Jess read it three times. She closed her laptop, opened it again, and read it a fourth time.](img/13_reads_it_again.jpg)
```

She thought about Kirby's: the picnic tables, the bait cooler humming next to the ice cream freezer, the summer after junior year when half their class had eaten there every night. She thought about the spreadsheet in the other window, the one that said his family's company was losing money, and about the meeting she was going to have to ask for.

```illustrated
![She did not answer. She left it sitting at the top of her inbox and went to bed.](img/14_did_not_answer.jpg)
```


## Application Problem: The Total Row

This week you are Jess, reconciling Dale's revenue claim. Part A uses Dale's spreadsheet. Part B uses SQL.

**Time**: about 60–90 minutes.

**Write down your answers** to every numbered task. The in-class quiz will ask for the specific numbers you find. Save your SQL in `jess03_queries.sql`.

### Part A: Dale's spreadsheet

1. **Structure.** Open [dale_revenue_2021-2023.xlsx](dale_revenue_2021-2023.xlsx) and go to the `Revenue` sheet.
   - In each yearly block, what is the unit of observation? (What does one location row represent?)
   - Is this wide or long data? Which variable is spread across columns?
   - Which row numbers are roll-up rows?

2. **The double count.** On the `Summary` sheet, click each revenue cell (B5, B6, B7) and read its formula.
   - Which cell's range includes a roll-up row?
   - What 2023 revenue does Dale's summary report? Round to the nearest dollar.
   - What is the correct 2023 revenue (the sum of the six location rows only)? Round to the nearest dollar.
   - What is the correct percent growth from 2021 to 2023? Round to one decimal place. Compare it to Dale's growth multiple.

3. **Averaging averages.** On the `Summary` sheet, C7 shows Dale's 2023 "Avg $ per rental."
   - What value does it show? (Round to cents.) Click it and trace the formula back to the `Revenue` sheet. How is it calculated?
   - Calculate the true 2023 average: total 2023 revenue divided by total 2023 rentals. Round to cents.
   - Which location pulls Dale's average up, and why?

### Part B: The database

4. **Is `rental_id` a primary key?** Compare `COUNT(*)` and `COUNT(DISTINCT rental_id)` in `rentals`. How many duplicate rows are there?
   - Use `GROUP BY rental_id` with `HAVING COUNT(*) > 1` to list the duplicated IDs. On what date, and at which `location_id`, did the duplicates happen? (Hint: `substr(rental_start, 1, 10)`.)
   - Every rental at that location on that date appears exactly twice. How much revenue do the duplicate rows add? (Hint: sum `amount` for that location and date, then divide by 2.)

5. **Orphaned records.** Use a `LEFT JOIN` from `rentals` to `gear` to find rentals whose `gear_id` has no match in `gear`. Add `AND r.gear_id IS NOT NULL` so the group packages, which legitimately have no gear, are left out.
   - How many orphaned rentals are there?
   - What are the smallest and largest orphaned `gear_id` values?
   - Which `location_id` are they from? Look up its name in `locations`.

6. **Revenue by gear type.** Use an `INNER JOIN` to `gear` and `GROUP BY gear_type` to total 2023 `amount` by gear type, sorted from highest to lowest. Which gear type earned the most? Which rentals does an `INNER JOIN` leave out of these totals?

7. **Rows versus entities.** For 2023, compare `COUNT(*)` with `COUNT(DISTINCT customer_id)`. How many distinct customers rented in 2023? Is Dale's "eighteen thousand customers" right? What group of customers does `COUNT(DISTINCT customer_id)` leave out?

### Deliverable: a revenue reconciliation for Dale

Write a one-page memo to Dale. Include a small table like this one, filled in with your numbers:

| Step | 2023 revenue |
|---|--:|
| Dale's summary | |
| Remove the double-counted Total row | |
| Remove the July duplicate rows | |
| **Corrected 2023 revenue** | |

Then write three or four sentences: what the corrected growth from 2021 to 2023 really is, why the original number was wrong (structure, not character), and the orphaned-kayak question you need a location manager to answer. Be respectful. Dale is your boss, and he is going to read this.
