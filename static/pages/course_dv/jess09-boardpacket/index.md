# Hart Outdoors, Week 9: The Board Packet

*Hart Outdoors* follows Jess Romano, the first data analyst at Hart Outdoors, a family-owned kayak and bike rental company in Morgantown.

**Goes with**: [dv31. Visual channels](/pages/course_dv/dv31-visualchannels/index) and [tb02. Tableau basic charts](/pages/course_dv/tb02-basic-charts/index)

**Files**:
- [board_packet_2023.png](board_packet_2023.png), the charts from last year's board packet
- [hart_clean.xlsx](../jess06-summer/hart_clean.xlsx), the cleaned data (use the `rentals`, `gear`, `locations`, and `weather` sheets)


## Chapter 9: The Board Packet

<!-- This chapter is written as scenes. Each scene's narrative is plain text and always shows. A scene with art is followed by an illustrated block (a fenced block tagged illustrated) holding its images (alt text in the brackets); readers see those blocks in Illustrated mode. In Text only mode, they see the alt text as a regular paragraph. The image generation needs to add speech balloons, as the conversation is not shown in text when the user is looking at the images. At the end of each block, the (parenthesis) should hold the path to the image that will be shown if the user is looking at the illustrated version -->

<!-- Scene 1: Renee calls -->

Kyle's chart had a lie factor of 11.5. The bars exaggerated the growth more than eleven times over, and the number on top of the 2022 bar still included Ray's typo. Jess's version, with a zero baseline and corrected data, looked almost boring next to it. Renee Adeyemi had apparently found it very persuasive.

```illustrated
![A week later Renee called again. "The bridge loan looks good," she said. "But Dale called me yesterday. He still wants a seventh location." She sounded like someone who had known Dale a long time. "That's a much bigger loan, and a much bigger conversation. If you want to have it, the committee meets in April. Bring me the kind of charts your board sees. The real ones. Location by location."](img/01_renee_calls_again.jpg)
```

---

<!-- Scene 2: The board packet -->

The board of Hart Outdoors met four times a year in the conference room above the Wharf. It had five members: Dale, Donna, Marty, and two outside directors. One was Bev Callahan, who had run outdoor recreation programs at the university for thirty years. The other was a retired hardware store owner from Fairmont named Sal, who had loaned Dale the money for his first trailer in 1995 and had been on the board ever since.

The spring meeting was in two weeks. Marty handed Jess last year's board packet.

```illustrated
!["Kyle made these too," he said. "My son. Dale loved them. Nobody else could read them."](img/02_kyle_made_these_too.jpg)
```

```illustrated
![The first page had three charts across the top. The first was a pie chart of revenue by gear type. Eight slices, each pulled slightly away from the center, each with a gray drop shadow to make it look three-dimensional. The second was a row of colored circles, one per location, sized by revenue. The third was a stacked area chart of monthly revenue, one band per location, in every color of the rainbow.](img/03_kyles_three_charts.jpg)
```

Jess tried to answer a simple question from the pie: which gear type earned the second-most money? Two slices looked about the same size. The single kayaks were obviously the biggest, but after that... she tilted her head. She held a ruler against the screen. She gave up.

```illustrated
!["How do you read these?" she asked.](img/04_how_do_you_read_these.jpg)
```

```illustrated
!["I don't," Marty said. "I read the tables in the back. The charts are decoration."](img/05_the_charts_are_decoration.jpg)
```

---

<!-- Scene 3: Visual channels -->

That was the whole problem, Jess thought. A chart that the most careful reader in the company ignores isn't a chart. It's clip art.

Her visual channels lesson had given her the vocabulary. A chart works by encoding numbers into something the eye can see: position, length, angle, area, color. Those channels aren't equally good. People compare positions along a common scale very accurately. They are a little worse at comparing lengths, much worse at comparing angles, and worse still at comparing areas. Color saturation is near the bottom. The ranking came from experiments by Cleveland and McGill in the 1980s, and it had been confirmed many times since.

Kyle's packet had used, in order, angle, area, and stacked area with rainbow color. The three worst channels on the list, one per chart, like he had been trying.

The pie chart asked readers to compare angles, and they couldn't. The circles asked them to compare areas, and people consistently underestimate the difference between two circles; one with twice the area just doesn't *look* twice as big. The stacked area chart had a worse problem. Only the bottom band sat on a flat baseline. Every other band floated on top of the ones below it, so its height was impossible to judge, and the rainbow colors gave no hint which locations were related.

So Jess rebuilt the packet in Tableau.

---

<!-- Scene 4: Rebuilding the packet -->

Revenue by gear type became a horizontal bar chart, sorted from highest to lowest. Every bar started at the same baseline, so the question that had defeated her with the pie answered itself in under a second. She colored one bar Hart Outdoors blue and left the rest gray, because color is a preattentive attribute. The eye goes to the one thing that's different before the brain decides to look.

Location revenue became a line chart by month, one line per shop, with the 2023 drop at Star City impossible to miss.

Then she started asking questions the old packet had never asked.

How long do people actually keep a boat or bike? She built a histogram of actual rental duration, the real time between checkout and return, not the billed hours. She binned it into one-hour slices. A histogram is not a bar chart of categories. It's a continuous measurement chopped into ranges, and the shape tells the story. The shape surprised her.

```illustrated
![When are the shops busiest? She made a heat map with day of the week across the top, hour of the day down the side, and rental count as color intensity. One cell glowed darker than all the others. When she showed it to Jed, he just nodded wearily. "Tell me about it," he said. "We need two more people on that shift, and I've been saying it for three years." Then he looked at the heat map a little longer and said, "Can I get a copy of that? For Keisha?"](img/06_the_heat_map.jpg)
```

Does weather matter? She brought the weather table into her Tableau data source and related it to rentals on the date. Then she plotted one dot per day: high temperature across the bottom, number of rentals up the side. The cloud of dots told her something. She thought of Marty's question about rainy Saturdays, and of how much she still didn't know.

How do the shops differ in what customers spend? A bar chart of averages would hide the spread, so she built a box plot of rental amounts for each location. The box showed the middle half of rentals, a line marked the median, and the whiskers reached out to the usual range. One shop's median sat noticeably lower than the rest. When she checked its gear mix, she understood why.

---

<!-- Scene 5: Marty reads the new page -->

```illustrated
![She put three of the new charts on a single page and wrote a one-sentence title for each that stated the point. She handed the old page and the new page to Marty side by side.](img/07_old_page_and_new_page.jpg)
```

```illustrated
![Marty read the new page from top to bottom, slowly, the way he read footnotes. He nodded once at the bar chart. He looked at the heat map for a long time.](img/08_marty_reads_slowly.jpg)
```

```illustrated
![Then his eyes drifted back to the old page and stopped on Kyle's rainbow area chart. He frowned at it. He held it a little closer. "Which one of these is Star City?" he asked.](img/09_which_one_is_star_city.jpg)
```

```illustrated
!["The light green band," Jess said. "Fourth from the bottom."](img/10_the_light_green_band.jpg)
```

```illustrated
![Marty looked at it a moment longer. Then he set the page down without saying anything, and went back to the heat map.](img/11_marty_sets_it_down.jpg)
```

---

<!-- Scene 6: Downstairs -->

That afternoon there was a crash downstairs, the hollow metal sound of a kayak hitting concrete.

```illustrated
![Jess got to the top of the stairs in time to see Jed running across the shop floor. Dale was sitting on the bottom rung of a boat rack with one hand pressed flat against his chest. His face was the color of the river in January.](img/12_dale_on_the_boat_rack.jpg)
```

```illustrated
!["I'm fine," Dale was saying. "Just got dizzy. Everybody stop looking at me."](img/13_im_fine.jpg)
```

```illustrated
![Nobody stopped looking at him. Donna was already coming down the stairs with her car keys in her hand, and she did not ask him whether he wanted to go to the hospital. Twenty minutes later they were at Ruby Memorial.](img/14_donnas_car_keys.jpg)
```

It wasn't a heart attack. It was an irregular heartbeat, the doctors said, the kind that could turn into something worse if he ignored it. They kept him overnight, gave him a new prescription, and told him, again, to lift less, worry less, and slow down. Donna said later that he had laughed at that part, and that the cardiologist had not.

```illustrated
![Jess stayed at the office until nine, pretending to work. At 11:40 her phone buzzed. *They're keeping him overnight. He's okay. He's complaining about the Jell-O, so he's definitely okay.*](img/15_her_phone_buzzes.jpg)
```

She typed *Do you need anything?*

```illustrated
![The reply took a long time. *Can you just talk to me for a while?*](img/16_talk_to_me_for_a_while.jpg)
```

```illustrated
![She called him. They talked until almost two in the morning, about nothing much: high school teachers, the cereal machine in their old dorm, the time Dale had driven a trailer of kayaks into the Wharf's awning. Neither of them said anything about the board meeting, or the bank, or what would happen to the company if Dale's heart did not slow down. When they finally hung up, Jess lay in the dark and realized she was no longer thinking about Pittsburgh at all.](img/17_talking_until_two.jpg)
```


## Application Problem: The Board Packet

This week you are Jess, rebuilding the board packet in Tableau using channels people can actually read.

**Time**: about 60–90 minutes.

**Write down your answers** to every numbered task. The in-class quiz will ask for the specific findings from your charts. Save your workbook as `hart_board_v1.twbx`.

**Setup**: Connect Tableau to [hart_clean.xlsx](../jess06-summer/hart_clean.xlsx). Relate `rentals` to `gear` (on `gear_id`), `locations` (on `location_id`), and `weather` (on `rental_date` = `date`). Unless a task says otherwise, filter every sheet to `YEAR(rental_date)` = 2023 and `status` = Complete.

### Tasks

1. **Critique the old packet.** Look at [board_packet_2023.png](board_packet_2023.png). For each of the three charts, name the visual channel it uses for the quantity, and rank the three channels from most to least accurate using [dv31](/pages/course_dv/dv31-visualchannels/index). Before building anything, use the pie chart to guess which gear type earned the second-most revenue, and write down your guess.

2. **Bar chart.** Show 2023 revenue (`SUM(amount)`) by `gear_type`, sorted descending. (For this sheet only, remove the `status` filter so refunds are included.) Which gear type is second? Was your guess from task 1 right? Color just one bar to draw attention to it.

3. **Line chart.** Show monthly revenue by `location_name` for 2022 and 2023, using a continuous month of `rental_date` on Columns and with all statuses included. In which month does Star City's drop begin?

4. **Histogram.** Right-click `actual_hours` and choose **Create → Bins** with a bin size of 1. Put the bin on Columns and `rentals (Count)` on Rows. Which one-hour bin has the most rentals? What does that suggest about how long customers actually keep their gear?

5. **Heat map.** Put `WEEKDAY(rental_start)` on Columns and `HOUR(rental_start)` on Rows (both discrete), drag `rentals (Count)` onto Color, and change the mark type to Square. Which day and hour is the busiest?

6. **Box plot.** Put `location_name` on Columns and `amount` on Rows. Drag `rental_id` onto Detail so each rental is its own mark (disaggregated), then add a **Box Plot** from the Analytics pane. Which location has the lowest median rental amount, and what is that median? Look at its gear in the `gear` table. Why might it be lower?

7. **Scatter plot.** Make a sheet with `AVG(tmax)` on Columns and `rentals (Count)` on Rows, then drag an exact-date `rental_date` to Detail so each mark is one day. Describe the relationship between temperature and rentals. Does it continue in a straight line at the hottest temperatures?

### Deliverable: the new board packet page

Create a one-page board packet (one PowerPoint slide or a PDF) with three of your charts. For each chart:

- write a title that states the takeaway as a sentence, and
- add one sentence below it naming the visual channel the chart uses and why it beats the one in Kyle's version.
