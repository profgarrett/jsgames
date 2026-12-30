# Hart Outdoors, Week 2: What the Fields Mean

*Hart Outdoors* follows Jess Romano, the first data analyst at Hart Outdoors, a family-owned kayak and bike rental company in Morgantown.

**Goes with**: [dv10. Understand data values](/pages/course_dv/dv10-datavalues/index), [sql01](/pages/course_dv/sql01-introduction/index), [sql02](/pages/course_dv/sql02-selectfromorderby/index), and [sql03](/pages/course_dv/sql03-functions/index)

**Files**:
- [hart.db](hart.db), a copy of Hart Outdoors' point-of-sale (POS) database for SQLite. Open it with DB Browser for SQLite, the same way you open the docks database in sql02.


## Chapter 2: What the Fields Mean

<!-- This chapter is written as scenes. Each scene's narrative is plain text and always shows. A scene with art is followed by an illustrated block (a fenced block tagged illustrated) holding its images (alt text in the brackets); readers see those blocks in Illustrated mode. In Text only mode, they see the alt text as a regular paragraph. The image generation needs to add speech balloons, as the conversation is not shown in text when the user is looking at the images. At the end of each block, the (parenthesis) should hold the path to the image that will be shown if the user is looking at the illustrated version -->

<!-- Scene 1: Dale sees the chart -->

Jess's line chart had four things in it that the PivotTable didn't.

Star City wasn't just down for the year. It had been fine through May 2023 and then fallen off a ledge in June, and it never came back. Westover was climbing so fast it made the other lines look flat. Point Marion had one enormous month in June 2022 that didn't repeat in 2023, which made its year-over-year comparison look worse than it was. And the single biggest month in the whole file belonged to the Wharf, in August 2022, towering over every summer before or since.

```illustrated
![Dale looked at the chart for about four seconds. "Brett's always complaining," he said. "And August was a great month. People love the Wharf."](img/01_dale_looks_at_chart.jpg)
```

```illustrated
!["It might be," Jess said. "But that month is about fourteen thousand dollars higher than the next-best August. I'd like to know what's in it before we put it in front of the bank."](img/02_fourteen_thousand_higher.jpg)
```

```illustrated
![Dale looked at Donna. Donna looked at Dale. Something passed between them that Jess guessed had been passing between them for thirty years.](img/03_donna_and_dale.jpg)
```

```illustrated
!["Get her the real data," Dale said, and went downstairs to argue with a forklift.](img/04_get_her_the_real_data.jpg)
```

---

<!-- Scene 2: The real data -->

The real data lived with Coastline POS Systems, the company that ran the tablets at every rental counter. It took Donna two phone calls and one politely threatening email, but on Wednesday a file arrived: `hart.db`, a read-only SQLite copy of every rental since January 2021.

Six tables. Locations. Customers. Gear. Rentals. Employees. And a weather table, which surprised Jess until Donna explained that Coastline had added it in 2021 as a "free feature." It pulled daily readings from the weather station at the Morgantown Lock and Dam, a few hundred yards downriver from the Wharf.

Then Donna brought over the data dictionary. It was laminated. It was dated 2016.

```illustrated
!["This is what the fields mean," she said. "Coastline gave it to us when we switched systems. If you want to know how the counter really works, go down and ask the Wharf manager. He'll show you."](img/05_laminated_dictionary.jpg)
```

Jess thanked her and propped the card against her monitor. Then she walked down to the Wharf shop to find out what the fields *actually* meant.

---

<!-- Scene 3: Jed -->

In January the Wharf was a bike shop with kayaks hanging from the ceiling like sleeping bats. The manager was behind the counter with his back to the door, fixing a tag scanner with a butter knife. When the bell rang, he turned around.

```illustrated
![It was the boy from the photograph in Dale's office, four years older, with a beard he hadn't had before and the same grin. The grin lasted about half a second. Then it went somewhere else.](img/06_jed_turns_around.jpg)
```

```illustrated
!["Jess," Jed Hart said.](img/07_jed_says_jess.jpg)
```

"Jed."

They had been in the same homeroom at University High School for four years. They had started at WVU the same fall, lived two floors apart, and spent most of that first year studying together in the library, eating cereal at midnight, and almost, Jess sometimes thought, being something more. Then in the spring he went home for a weekend and didn't come back. She called. She texted. She called again. Eventually she heard from someone else that Jed Hart had dropped out to work for his family, and she stopped calling.

```illustrated
!["Mom said she hired a Jess," he said. "I didn't think it'd be you. I figured you'd be in Pittsburgh by now."](img/08_figured_pittsburgh.jpg)
```

"So did I."

There was a pause long enough to paddle a canoe through.

"I'm supposed to learn how the counter works," Jess said.

```illustrated
!["Right. Yeah." He seemed relieved to have something to do with his hands. He had worked at the Wharf for more than three years and managed it for the last two, and he showed her the counter tablet as if she were any new hire. It had a cracked corner and a sticker that said NO WAKE.](img/09_the_counter_tablet.jpg)
```

```illustrated
!["Customer walks up," Jed said. "You scan the tag on the boat or bike. That's the gear ID. Pick the time, two hours, four, all day. It figures the price. If they've got an account you look them up. If they don't, you hit Walk-up and skip it."](img/10_walk_up_rentals.jpg)
```

"So a walk-up rental has no customer ID?"

"Right. Who's going to make an account for two hours on a bike?"

Jess looked down at the laminated card in her hand. *customer_id: Customer who rented (required).*

"And the hours," she said. "Is that how long they're out?"

```illustrated
![Jed laughed, and for a second he sounded like the person she used to know. "That's what they *pay* for. Nobody takes a four-hour boat for four hours. They take it for two and a half and come back sunburned."](img/11_nobody_takes_four_hours.jpg)
```

Jess wrote it down. The dictionary said *billed_hours: hours on the water.* The dictionary was wrong twice, and she had been holding it for ten minutes.

```illustrated
![She was at the door when he said, "Hey. If you really want to understand this place, you should see it from the water. I could take you out in a kayak sometime."](img/12_kayak_offer.jpg)
```

Jess looked past him, through the front window, at the Monongahela. It was gray and fast and had chunks of ice in it.

```illustrated
!["It's January," she said.](img/13_its_january.jpg)
```

"We have drysuits."

```illustrated
!["I'm good," Jess said. "Thanks." She was not getting into a boat with someone who hadn't managed to return a phone call in four years. She went back upstairs.](img/14_im_good.jpg)
```

---

<!-- Scene 4: What the fields mean -->

That was the thing her dv10 professor had kept hammering: the errors that matter are silent. The software would happily average billed hours and call it "time on the water." It would count walk-up rentals as a customer named NULL. It would never warn her.

Back at her desk, she opened `hart.db` and went field by field, the way she had been taught. Three questions for every column. How is it stored? What kind of value is it? What do its values mean?

The weather table was the first surprise. `rain` was a number. `snow` was stored as text, which meant the database would sort `10.0` before `2.6`, and any math on it would need a conversion first. Dates throughout the database were text too, in a `YYYY-MM-DD` format that at least sorted correctly. She made a note: *substr() on dates for year and month.*

Then customers. She typed:

```sql
SELECT DISTINCT state FROM customers ORDER BY state;
```

West Virginia appeared more than once. Not once as `WV` and once as `West Virginia`. More than that. Pennsylvania had the same disease. If she grouped customers by state as-is, West Virginia would be split into pieces and none of them would be the whole state.

ZIP codes were stored as text, which was correct. But scrolling through, she found `7030`. A Hoboken, New Jersey customer whose ZIP had lost its leading zero somewhere between a web form, an Excel import, and the database. Four characters where five belonged.

`status` was supposed to be *Complete or Refund*, according to the laminated card. She ran `SELECT DISTINCT status` and got back a small family of spellings, some capitalized, some not, and a NULL that the card didn't mention at all.

She was starting a list. Donna had asked for "a quick check," and Jess could already see it turning into a document. She opened a spreadsheet and gave it five columns: field, problem type, example, how many rows, and what to do about it. Missing values. Invalid values. Inconsistent coding. Storage problems. Outliers.

Outliers were last. She saved them for last because she already suspected where the Wharf's giant August had come from, and she wanted to be wrong.

<!-- Scene 5: The outlier -->

She checked the 2023 price list taped to the wall above the coffee maker. The most expensive single thing Hart Outdoors rented was a multi-day canoe or tandem kayak trip, a few hundred dollars at most. Group packages for church groups and corporate retreats could cost more, but those were rare, and Donna booked every one of them herself.

Jess typed:

```sql
SELECT * FROM rentals ORDER BY amount DESC LIMIT 10;
```

```illustrated
![The first row had a five-digit number in the amount column.](img/15_five_digit_amount.jpg)
```

She stared at it. Then she looked up the gear ID in the gear table, checked the billed hours, found the right line on the price list, and did the arithmetic on a sticky note.

```illustrated
![She picked up her phone. His number was still in it. She had never quite gotten around to deleting it, and she was annoyed to discover that now.](img/16_number_still_in_phone.jpg)
```

```illustrated
!["Jed," she said when he answered on the first ring, "do you remember a three-day tandem trip in August of 2022?"](img/17_three_day_tandem_trip.jpg)
```


## Application Problem: What the Fields Mean

This week you are Jess, building the data quality log for Donna. You'll use SQL to check Hart Outdoors' fields one at a time.

**Time**: about 60–90 minutes.

**Write down your answers** to every numbered task. The in-class quiz will ask for the specific numbers you find. Save your SQL in a file named `jess02_queries.sql`.

### Donna's laminated data dictionary (2016)

| Table.field | What the dictionary says |
|---|---|
| rentals.rental_id | Unique number for each rental |
| rentals.location_id | 1 Wharf, 2 Star City, 3 Westover, 4 Point Marion, 5 Cheat Lake |
| rentals.customer_id | Customer who rented (required) |
| rentals.gear_id | Tag number on the boat or bike (required) |
| rentals.rental_start, rental_end | Check-out and check-in time |
| rentals.billed_hours | Hours on the water |
| rentals.amount | Amount charged, in dollars |
| rentals.status | Complete or Refund |
| customers.state | Two-letter state abbreviation |
| customers.zip | Five-digit ZIP code |

### Hart Outdoors price list (2023)

| Gear type | 2 hours | 4 hours | Day (8 hours) | Multi-day, per day |
|---|--:|--:|--:|--:|
| Kayak (single) | $30 | $45 | $65 | $55 |
| Kayak (tandem) | $45 | $65 | $90 | $75 |
| Stand-up paddleboard | $35 | $50 | $70 | $60 |
| Canoe | $40 | $60 | $85 | $70 |
| Bike (hybrid) | $20 | $30 | $45 | $40 |
| E-bike | $40 | $60 | $90 | $80 |
| Bike (kids) | $12 | $18 | $25 | $22 |

A 24-hour rental is one day, 48 hours is two days, and 72 hours is three days. Promotion codes reduce the price. Group packages are priced separately.

### Tasks

1. **Explore the database.** Open [hart.db](hart.db) in DB Browser for SQLite. How many tables are there? How many rows are in `rentals`? (`SELECT COUNT(*) FROM rentals`)

2. **Storage types.** In the **Database Structure** tab, look at the `weather` table. Which numeric-looking fields are stored as `TEXT`? Why does that matter if you sort or average them?

3. **Coding.** Run `SELECT DISTINCT state FROM customers ORDER BY state`. How many different ways is West Virginia written? How many ways is Pennsylvania written?

4. **Leading zeros.** How many customers have a ZIP code with only 4 characters? Use the `length()` function, which returns the number of characters in a text value: `SELECT COUNT(*) FROM customers WHERE length(zip) = 4`. Then list a few of them along with their `state`. Which states are affected, and why?

5. **Status values.** List the distinct values of `status` in `rentals`. How many distinct non-missing values are there? How many rentals have a missing status (`WHERE status IS NULL`)? Then use `lower()` to count every rental whose status means "complete," however it is spelled.

6. **Missing customers.** How many rentals have no `customer_id`? Based on what Jed told Jess, is this a data error?

7. **Outliers.** Run `SELECT * FROM rentals ORDER BY amount DESC LIMIT 10`.
   - What is the `rental_id` of the largest amount? What are its `gear_id` and `billed_hours`?
   - Look up that `gear_id` in the `gear` table. Using the price list, what should the amount have been?
   - Look at the second-largest amount. What is its `rental_type`, and why is its `gear_id` missing? Is it an error, or a legitimate outlier?

8. **Invalid values.** How many rentals have a `rental_end` that comes before their `rental_start`? (The dates are text in `YYYY-MM-DD HH:MM` format, so `<` compares them correctly.) How many have a negative `billed_hours`?

9. **Weather.** The `weather` table should have one row per day from 2021 through 2023 (1,095 days). How many rows does it actually have? How many days in July 2023 had at least 0.5 inches of rain? (Hint: `substr(date, 1, 7) = '2023-07'`.)

### Deliverable: the data quality log

Create a spreadsheet for Donna with at least **six** issues you found. Use these columns:

| Table.field | Problem type | Example value | Rows affected | Recommended action |
|---|---|---|---|---|

Problem types: storage type, coding, missing, invalid, outlier, or dictionary error. For "Recommended action," remember dv10: investigate before deleting. At least one row should be a place where the 2016 data dictionary is wrong or out of date.

Keep your SQL file. You will use `hart.db` again in weeks 3 and 4.
