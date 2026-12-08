# Halyard, Week 9: The Board Packet

*Halyard* follows Jess Romano, the first data analyst at Halyard Outfitters, a kayak and bike rental company in Morgantown.

**Goes with**: [dv31. Visual channels](/pages/course_dv/dv31-visualchannels/index) and [tb02. Tableau basic charts](/pages/course_dv/tb02-basic-charts/index)

**Files**:
- [board_packet_2023.png](board_packet_2023.png), the charts from last year's board packet
- [halyard_clean.xlsx](../jess06-summer/halyard_clean.xlsx), the cleaned data (use the `rentals`, `gear`, `locations`, and `weather` sheets)


## Chapter 9: The Board Packet

Kyle's chart had a lie factor of 11.5. The bars exaggerated the growth more than eleven times over, and the number on top of the 2022 bar still included Ray's typo. Jess's version, with a zero baseline and corrected data, looked almost boring next to it. Renee Adeyemi had apparently found it very persuasive.

---

Halyard's board met four times a year in the conference room above the Wharf. It had five members: Dale, Marty, Claire, and two outside directors. One was Bev Hartley, who had run outdoor recreation programs at the university for thirty years. The other was a retired hardware store owner from Fairmont named Sal, who had loaned Dale the money for his first trailer in 2009 and had been on the board ever since.

The spring meeting was in two weeks. Claire handed Jess last year's board packet.

"Kyle made these too," she said. "Dad loved them. Nobody else could read them."

The first page had three charts across the top.

The first was a pie chart of revenue by gear type. Eight slices, each pulled slightly away from the center, each with a gray drop shadow to make it look three-dimensional. The second was a row of colored circles, one per location, sized by revenue. The third was a stacked area chart of monthly revenue, one band per location, in every color of the rainbow.

Jess tried to answer a simple question from the pie: which gear type earned the second-most money? Two slices looked about the same size. The single kayaks were obviously the biggest, but after that... she tilted her head. She held a ruler against the screen. She gave up.

"Marty," she asked at lunch, "how do you read the board packet?"

"I don't," Marty said. "I read the tables in the back. The charts are decoration."

---

That was the whole problem, Jess thought. A chart that the most careful reader in the company ignores isn't a chart. It's clip art.

Her visual channels lesson had given her the vocabulary. A chart works by encoding numbers into something the eye can see: position, length, angle, area, color. Those channels aren't equally good. People compare positions along a common scale very accurately. They are a little worse at comparing lengths, much worse at comparing angles, and worse still at comparing areas. Color saturation is near the bottom. The ranking came from experiments by Cleveland and McGill in the 1980s, and it had been confirmed many times since.

Kyle's packet had used, in order, angle, area, and stacked area with rainbow color. The three worst channels on the list, one per chart, like he had been trying.

The pie chart asked readers to compare angles, and they couldn't. The circles asked them to compare areas, and people consistently underestimate the difference between two circles; one with twice the area just doesn't *look* twice as big. The stacked area chart had a worse problem. Only the bottom band sat on a flat baseline. Every other band floated on top of the ones below it, so its height was impossible to judge, and the rainbow colors gave no hint which locations were related.

So Jess rebuilt the packet in Tableau.

---

Revenue by gear type became a horizontal bar chart, sorted from highest to lowest. Every bar started at the same baseline, so the question that had defeated her with the pie answered itself in under a second. She colored one bar Halyard blue and left the rest gray, because color is a preattentive attribute. The eye goes to the one thing that's different before the brain decides to look.

Location revenue became a line chart by month, one line per shop, with the 2023 drop at Star City impossible to miss.

Then she started asking questions the old packet had never asked.

How long do people actually keep a boat or bike? She built a histogram of actual rental duration, the real time between checkout and return, not the billed hours. She binned it into one-hour slices. A histogram is not a bar chart of categories. It's a continuous measurement chopped into ranges, and the shape tells the story. The shape surprised her.

When are the shops busiest? She made a heat map with day of the week across the top, hour of the day down the side, and rental count as color intensity. One cell glowed darker than all the others. When she showed it to Luis, he just nodded wearily. "Tell me about it," he said. "We need two more people on that shift, and I've been saying it for three years."

Does weather matter? She brought the weather table into her Tableau data source and related it to rentals on the date. Then she plotted one dot per day: high temperature across the bottom, number of rentals up the side. The cloud of dots told her something. She thought of Marty's question about rainy Saturdays, and of how much she still didn't know.

How do the shops differ in what customers spend? A bar chart of averages would hide the spread, so she built a box plot of rental amounts for each location. The box showed the middle half of rentals, a line marked the median, and the whiskers reached out to the usual range. One shop's median sat noticeably lower than the rest. When she checked its gear mix, she understood why.

---

She put three of the new charts on a single page and wrote a one-sentence title for each that stated the point. She handed the old page and the new page to Marty side by side.

Marty read the new page from top to bottom, slowly, the way he read footnotes. He nodded once at the bar chart. He looked at the heat map for a long time.

Then his eyes drifted back to the old page and stopped on Kyle's rainbow area chart. He frowned at it. He held it a little closer.

"Which one of these is Star City?" he asked.

"The light green band," Jess said. "Fourth from the bottom."

Marty looked at it a moment longer. Then he set the page down without saying anything, and went back to the heat map.


## Application Problem: The Board Packet

This week you are Jess, rebuilding the board packet in Tableau using channels people can actually read.

**Time**: about 60–90 minutes.

**Write down your answers** to every numbered task. The in-class quiz will ask for the specific findings from your charts. Save your workbook as `halyard_board_v1.twbx`.

**Setup**: Connect Tableau to [halyard_clean.xlsx](../jess06-summer/halyard_clean.xlsx). Relate `rentals` to `gear` (on `gear_id`), `locations` (on `location_id`), and `weather` (on `rental_date` = `date`). Unless a task says otherwise, filter every sheet to `YEAR(rental_date)` = 2023 and `status` = Complete.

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
