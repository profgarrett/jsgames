# Hart Outdoors, Week 12: A Dashboard for Jed

*Hart Outdoors* follows Jess Romano, the first data analyst at Hart Outdoors, a family-owned kayak and bike rental company in Morgantown.

**Goes with**: [tb12. Data refinements](/pages/course_dv/tb12-data-refinements/index) and [tb22. Dashboards](/pages/course_dv/tb22-dashboards/index)

**Files**:
- [hart_clean.xlsx](../jess06-summer/hart_clean.xlsx), the cleaned data (use `rentals`, `gear`, `locations`, and `customers`)


## Chapter 12: A Dashboard for Jed

<!-- This chapter is written as scenes. Each scene's narrative is plain text and always shows. A scene with art is followed by an illustrated block (a fenced block tagged illustrated) holding its images (alt text in the brackets); readers see those blocks in Illustrated mode. In Text only mode, they see the alt text as a regular paragraph. The image generation needs to add speech balloons, as the conversation is not shown in text when the user is looking at the images. At the end of each block, the (parenthesis) should hold the path to the image that will be shown if the user is looking at the illustrated version -->

<!-- Scene 1: Eleven times, corrected -->

SPRING23 had brought in $14,775, not $44,000. Peak Social's join had counted every SPRING23 rental three times, once for each channel the campaign ran on. TRAIL10 had run on two channels, so its revenue was doubled. STUDENT had run on one, so it came out right by accident. The real return on SPRING23 was about 3.7 to 1. That was a perfectly good campaign, just not an eleven-to-one miracle. Donna did not triple Peak Social's budget. She did forward Jess's email to them with the subject line *Please read before next invoice.*

Gary got his five names for the Point Marion cookout. The top Pennsylvania customer was Sharon Robinson, who had come back about a dozen times in 2023 and who, it turned out, had no idea anyone had noticed.

```illustrated
![Dale called the county about the bridge near Star City. The repair was scheduled for completion in August. In the meantime he approved a weekend shuttle van between Star City and the Wharf for the summer, using the van that used to carry canoes at Opekiska. Then he drove up to Star City himself to tell Brett Harlan, against the advice of his cardiologist and his wife. Donna said the conversation had been short and that Dale had used the word *sorry*, which she said had last happened in 2016, and that time it had been to her.](img/01_dale_tells_brett.jpg)
```

---

<!-- Scene 2: Four managers, four questions -->

After the board meeting, the location managers wanted their own charts.

They came to Jess one at a time, which is how she found out they had been comparing notes.

```illustrated
![Jed wanted to staff his Saturdays by the hour. He'd seen the heat map, and now he wanted it for *his* shop, not the whole company, and he wanted it on the counter tablet.](img/02_jeds_question.jpg)
```

```illustrated
![Keisha wanted to know if the e-bikes were worth what they cost. "Not just total revenue. They cost three times what a hybrid does. Are they earning three times as much per hour on the trail?"](img/03_keishas_question.jpg)
```

```illustrated
![Tara wanted weekends versus weekdays at Cheat Lake. "I think half my business is Saturday and Sunday. If it's more than that, I'm going to stop opening on Tuesdays in May."](img/04_taras_question.jpg)
```

```illustrated
![And Gary wanted to know where his customers came from. "Are they locals? Or people driving in from Pittsburgh? Because those need different advertising."](img/05_garys_question.jpg)
```

Four managers, four questions, and none of the answers were sitting in a single column. Each one needed Jess to *make* a field.

---

<!-- Scene 3: Making fields -->

Gary's question needed a **group**. The `state` field had twenty-some values. For his purposes there were really only two kinds of customer: people from the home region of West Virginia and Pennsylvania, and everyone else. In Tableau she could select states and group them into new categories without changing the underlying data. Walk-up customers had no account and no state, so they would show up as their own Null group. That was honest: the company simply didn't know where walk-ups were from.

Tara's question needed a **calculated field**. The data had a rental start time, but nothing that said *weekend*. Jess wrote a short formula that looked at the day of the week and returned "Weekend" for Saturday and Sunday and "Weekday" for everything else. Now Day Type could go on a chart like any other field.

Keisha's question needed a calculated field too, but a different kind: a *ratio of sums*. Revenue per billed hour for e-bikes meant all e-bike revenue divided by all e-bike billed hours, not an average of each rental's own ratio. She wrote it as `SUM([amount]) / SUM([billed_hours])` so Tableau would aggregate first and divide second. She filtered to completed rentals, since refunds had zero hours and would muddy the ratio.

Then Jess added one more question of her own. Who *are* the company's customers? The customer table had a birth year. She made an `Age` field, then used **bins** to chop it into ten-year ranges, the same tool she'd used for rental duration. A histogram of customers by age group, she thought, would help Donna with marketing.

The histogram looked right at first: a hump in the twenties and thirties, tapering off with age. Then she saw a tiny bar way out on the right edge, far beyond any of the others.

She hovered over it. The ages were impossible.

She knew what it was before she looked it up. She'd seen it in week 2 and filed it away. Some customers had a birth year of 1900. Nobody born in 1900 was renting kayaks. It was the POS system's default when a clerk skipped the field. Binning hadn't caused the problem. Binning had just made it visible. She added a filter to exclude impossible ages and wrote one more line in her data quality log.

---

<!-- Scene 4: A dashboard for Jed -->

Then she put it all together, and she did it with Jed.

A dashboard is not just several charts on one page. Her dashboard lesson had been clear about that. It's a tool for a specific person to answer specific questions, so the design starts with who is going to use it. The person was sitting next to her, three evenings in a row, eating cold pizza out of the box and asking questions.

```illustrated
!["When I open it, what's the first thing you look at?" she asked him.](img/06_the_first_thing_you_look_at.jpg)
```

"Who I need on the schedule tomorrow."

"Then that goes at the top."

Jed would use it on a tablet at the counter, in the morning, in a hurry. So the location filter went at the very top, big, and applied to every chart on the page at once. Pick "Wharf" and everything became the Wharf. Below it went the heat map of rentals by day and hour, because that was the question he asked most. Next to it was revenue by gear type, and below that, a monthly line.

```illustrated
!["Can I click on stuff?" Jed asked.](img/07_can_i_click_on_stuff.jpg)
```

"What do you want to happen when you click?"

```illustrated
![He thought about it. "If I tap bikes, show me when bikes go out."](img/08_tap_bikes.jpg)
```

So she added one interaction. Clicking a gear type on the bar chart filtered the heat map to just that gear. That's a dashboard filter action. It looks like magic to a user and takes about fifteen seconds to set up. Jed tapped "Bike (hybrid)" and watched the heat map rearrange itself, and the look on his face was the same one he'd had on the new e-bikes.

```illustrated
!["I get it," he said quietly. "I actually get it." He looked at her. "Show me the profit one next. The one I couldn't read in January."](img/09_i_actually_get_it.jpg)
```

She published the dashboard so the managers could open it on any device.

---

<!-- Scene 5: Saturday at the Wharf -->

```illustrated
![The next Saturday, Jess stopped by the Wharf on her way to the farmers market. Jed was at the counter with the tablet propped against the register. The dashboard was open, filtered to the Wharf, with the hybrid bikes selected.](img/10_the_dashboard_at_the_counter.jpg)
```

```illustrated
!["Ten to noon," he said, tapping the dark cells. "That's when I need the extra hands for bikes. Boats are later, after lunch, when it warms up. I've been scheduling them backwards."](img/11_ten_to_noon.jpg)
```

```illustrated
![He looked up at her. "Can you make it show next Saturday's weather?"](img/12_next_saturdays_weather.jpg)
```

Jess laughed. "Not yet."

```illustrated
![The bell over the door jingled. A young woman walked in wearing a navy quarter-zip and carrying a leather folder. She had long dark hair and the kind of confidence that made people straighten up. Jess knew her instantly. Kenzie Albright. Freshman year, Brooke Tower, fourth floor. The girl who had baked Jed cookies before every one of his exams and laughed at all of his jokes, including the bad ones.](img/13_kenzie_walks_in.jpg)
```

```illustrated
!["Jed Hart," Kenzie said, smiling. Then she noticed Jess, and her smile changed shape a little. "Oh. Hi. Jess, right?"](img/14_jed_hart.jpg)
```

"Hi, Kenzie."

```illustrated
!["Jed, do you have a minute?" Kenzie said. "Just you and me? It's kind of important."](img/15_just_you_and_me.jpg)
```

```illustrated
![Jed glanced at Jess. Jess studied the heat map as if it contained the secrets of the universe. "Sure," Jed said, and the two of them went into the back office and pulled the door mostly shut.](img/16_the_back_office.jpg)
```

Jess did not listen. She refreshed the dashboard. She checked the price list. She refreshed the dashboard again. She could hear Kenzie's voice, low and earnest, and once she heard Jed laugh.

```illustrated
![Then Jed's phone rang in the back office, and the laughing stopped.](img/17_the_phone_rings.jpg)
```

```illustrated
![When he came out his face had gone white. "That was Mom," he said. "It's Dad. His heart. The ambulance is taking him to Ruby." He was patting his pockets for keys that were in his hand.](img/18_its_dad.jpg)
```

Jess was already around the counter. She took the keys out of his hand.

```illustrated
!["I'll drive," she said.](img/19_ill_drive.jpg)
```


## Application Problem: A Dashboard for Jed

This week you are Jess. You'll create the groups, calculated fields, and bins the managers need, then build a dashboard for one of them.

**Time**: about 60–90 minutes.

**Write down your answers** to every numbered task. The in-class quiz will ask for the specific numbers you find. Save your workbook as `hart_dashboard_v1.twbx`.

**Setup**: Connect to [hart_clean.xlsx](../jess06-summer/hart_clean.xlsx) and relate `rentals` to `gear`, `locations`, and `customers`. Unless a task says otherwise, filter to `YEAR(rental_date)` = 2023 and include all statuses.

### Tasks

1. **Group (Gary).** Right-click `state` (from `customers`) and choose **Create → Group**. Group `WV` and `PA` as **Home region**, and check **Include Other** to label everything else **Out of region**. Make a bar chart of `SUM(amount)` by your new group, then add a **Percent of Total** quick table calculation.
   - What percent of 2023 revenue came from out-of-region customers? Round to one decimal place.
   - What does the Null bar represent?

2. **Calculated field (Tara).** Create:
   ```
   Day Type = IF DATEPART('weekday', [rental_start]) = 1 OR DATEPART('weekday', [rental_start]) = 7
              THEN "Weekend" ELSE "Weekday" END
   ```
   (In Tableau, weekday 1 is Sunday and 7 is Saturday.) Filter to Cheat Lake. What percent of Cheat Lake's 2023 revenue came on weekends? Round to one decimal place.

3. **Ratio of sums (Keisha).** Create `Revenue per Billed Hour = SUM([amount]) / SUM([billed_hours])`. Filter `status` to Complete. Make a bar chart by `gear_type`. Which gear type earns the most per billed hour, and how much? Round to cents. Why must this be `SUM / SUM` and not `AVG([amount] / [billed_hours])`?

4. **Bins.** Create `Age = 2023 - [birth_year]`. Right-click `Age` → **Create → Bins** with size 10. Make a histogram of rental count by age bin.
   - Which age bin has the most 2023 rentals?
   - What is the largest `Age` value in the data? (Try `MAX(Age)`.) What does it tell you about the data? Add a filter that keeps only realistic ages.

5. **Build the dashboard (Jed).** Create a dashboard with at least three sheets, for example:
   - a heat map of rentals by `WEEKDAY(rental_start)` and `HOUR(rental_start)` (see week 9),
   - revenue by `gear_type`, and
   - monthly revenue.

   Add a `location_name` filter and set it to **Apply to Worksheets → All Using This Data Source**. Add a **filter action** so that clicking a gear type filters the heat map. Give the dashboard a title.

6. **Publish or package.** Publish to Tableau Public (the Hart Outdoors data is fictional, so this is fine) or save a packaged `.twbx`.

### Deliverable: a dashboard and a note for the managers

Submit your Tableau Public link or `.twbx` file and a short Word document with:

- a screenshot of your dashboard filtered to one location,
- three to five sentences titled *How to use this dashboard*, written for a location manager, and
- one insight written for one specific manager (Jed, Keisha, Tara, or Gary) that answers their question with a number.
