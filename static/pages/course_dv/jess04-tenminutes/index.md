# Hart Outdoors, Week 4: Ten Minutes

*Hart Outdoors* follows Jess Romano, the first data analyst at Hart Outdoors, a family-owned kayak and bike rental company in Morgantown.

**Goes with**: [dv45. Presentation](/pages/course_dv/dv45-presentations/index), [sql06. Complex joins](/pages/course_dv/sql06-complexjoins/index), and [sql07. Review](/pages/course_dv/sql07-review/index)

**Files**:
- [hart.db](../jess02-fields/hart.db), the POS database from weeks 2 and 3


## Chapter 4: Ten Minutes

<!-- This chapter is written as scenes. Each scene's narrative is plain text and always shows. A scene with art is followed by an illustrated block (a fenced block tagged illustrated) holding its images (alt text in the brackets); readers see those blocks in Illustrated mode. In Text only mode, they see the alt text as a regular paragraph. The image generation needs to add speech balloons, as the conversation is not shown in text when the user is looking at the images. At the end of each block, the (parenthesis) should hold the path to the image that will be shown if the user is looking at the illustrated version -->

<!-- Scene 1: The memo -->

```illustrated
![Dale read the memo standing up, which was how he read everything.](img/01_dale_reads_the_memo.jpg)
```

His summary had reported more than $1.5 million for 2023. Take out the Total row it had counted twice, and the number was $766,191. Take out thirty-eight rentals from the Fourth of July that Coastline's system had synced twice, and it was $764,645. Growth from 2021 to 2023 wasn't two and a half times. It was about 27 percent over two years. The average rental wasn't $44.46, either. It was $42.78. And the "eighteen thousand customers" were really about eighteen thousand rentals by roughly ten thousand seven hundred people with accounts, plus the walk-ups nobody could count.

Then there were the orphans. Six hundred ninety-four rentals at Cheat Lake had used gear tags numbered 9001 through 9012, and none of those tags existed in the gear table. Tara Lindqvist explained it on the phone in about fifteen seconds. Hart Outdoors had sold twelve worn-out kayaks in November 2022, and Tara had bought replacements in March. She printed her own tags so she could start renting them, because ordering official ones from Coastline took six weeks. "I told somebody," she said. "I think I told Kyle."

```illustrated
![Dale put the first page down. "Twenty-seven percent is still good," he said finally.](img/02_still_good.jpg)
```

```illustrated
!["It's very good growth," Jess said. "But there's a second page."](img/03_a_second_page.jpg)
```

```illustrated
![Dale read the second page, the one with the costs on it. Then he did something Jess had not seen him do in two weeks. He sat down.](img/04_dale_sits_down.jpg)
```

```illustrated
!["Friday," he said after a while. "Ten minutes. Me, Donna, and Marty. Tell us what we actually have."](img/05_friday_ten_minutes.jpg)
```

---

<!-- Scene 2: Twenty-two slides -->

By Wednesday night Jess had twenty-two slides.

They were good slides, in the sense that every one of them was true. Slide 3 explained how she found the right file. Slide 7 showed a SQL query. Slides 9 through 14 walked through each data quality problem in the order she had found it. The profit and loss came on slide 19. It was a beautiful, honest diary of everything she had done.

She needed someone to look at it before Friday. Not Donna, not Dale, and not Marty, because they were the audience. Somebody who knew every shop and wasn't afraid of her.

She still hadn't answered the email about ice cream. She wrote a different one instead: *Can I show you something before Friday? It isn't about Kirby's.*

```illustrated
![Jed came upstairs after the Wharf closed on Thursday, smelling like bike grease and cold air. He sat in the chair next to hers and scrolled through all twenty-two slides without saying anything. When he got to slide 19 he stopped and read it twice. Then he closed the laptop.](img/06_jed_reads_the_slides.jpg)
```

"What do you want them to do?"

"Understand the data?"

"No. When you walk out of that room, what do you want Mom and Dad to *do*?"

```illustrated
![Jess thought about it. "Stop using the old summary. Use the corrected numbers with the bank. Stop spending like revenue doubled. And close Opekiska."](img/07_what_jess_wants.jpg)
```

```illustrated
![He was quiet for a second. "Then say that first. In the first thirty seconds. Everything after that is evidence. Dad's not going to sit through SQL. He needs to see that you're right and what it means."](img/08_say_that_first.jpg)
```

It was the same thing Jess's presentation lesson had said, almost word for word: start with the message. A presentation is not a tour of your process. It's an argument with a conclusion at the top.

She opened the laptop and started over. Jed didn't leave.

The new first slide had one sentence for a title: *Revenue grew 27% in two years, but we lost money in 2023, and we can fix it.* Below it were three bullets with the three things she wanted them to do.

Slide two had one chart, the corrected revenue by year. She took the default chart title, *Sum of Revenue by Year*, and replaced it with a sentence saying what the chart showed. Then she put a short label right on the 2023 bar so nobody would have to hunt for the number.

Slide three was the line chart from her first week, rebuilt so it could be read from across a room. She grayed out four of the lines and left two in color: Star City falling and Westover climbing. She annotated the exact month Star City dropped. Behind that slide she put a second version with all six lines, in case Marty asked.

Slide four was costs by shop, with Opekiska alone below the line. The data problems became one slide instead of six, with the three that changed the numbers and one sentence each.

```illustrated
![Somewhere around eleven, Jed said, without looking up from his phone, "I should have called you back."](img/09_should_have_called.jpg)
```

Jess kept typing.

```illustrated
!["Dad had a heart thing that spring," he said. "Two stents. The doctor told him six months off, no lifting, no stress, which is funny if you know my dad. Mom couldn't run six shops and the books by herself. So I came home for the summer to help. And then the summer was over, and I just didn't go back." He turned the phone over in his hands. "I didn't know how to tell you I was quitting school to rent kayaks. You were going to be... whatever you are now."](img/10_dads_heart.jpg)
```

"An analyst."

```illustrated
!["An analyst." He nodded at the laptop. "Here's the thing. I know every boat in this building. I can tell you which bike has a sticky shifter and which regulars tip. But I can't read that slide. Everybody figures I'll run this place someday, and I can't even tell you if it's making money."](img/11_cant_read_that_slide.jpg)
```

```illustrated
!["It isn't," Jess said. "Right now. That's on slide one."](img/12_it_isnt.jpg)
```

```illustrated
!["I know. That's what scares me." He stood up and stretched. "Two more things Dad's going to ask about. He's been saying for a year that Mom has too many people reporting to her, and he wants to hire an operations manager. And Keisha swears her regulars keep sending their friends. Dad wants to know if word of mouth is real or if Keisha just likes her regulars."](img/13_two_more_things.jpg)
```

"Is it in the database?"

"Should be. Employees have a manager. Customers have a 'referred by.'"

Both of those, Jess realized, were columns that pointed back at their own table. An employee's manager was just another employee. A customer's referrer was just another customer. To get from one to the other she'd need a self-join: the same table brought into the query twice, once as itself and once under an alias.

```sql
SELECT boss.first_name, boss.last_name, COUNT(*)
FROM employees e
INNER JOIN employees boss ON e.manager_id = boss.employee_id
GROUP BY boss.employee_id;
```

She wrote it once for employees and once for customers. Then, for Keisha's question about whether word of mouth was worth anything, she wrapped the referred customers in a subquery and joined it to rentals, so she could total what those customers had actually spent.

She looked at the results for a while. One of them surprised her. She glanced at Jed, then back at the screen, and didn't say anything yet.

```illustrated
![He was at the top of the stairs with his coat on when she said, "Jed. Will you take me out on the river?"](img/14_take_me_out_on_the_river.jpg)
```

He turned around.

```illustrated
!["Not for ice cream," she said quickly. "For work. I've been staring at these shops for three weeks and I've never seen one from the water. I want to know what the business actually looks like."](img/15_not_for_ice_cream.jpg)
```

```illustrated
![He smiled, the real one. "It's February."](img/16_its_february.jpg)
```

"You said you have drysuits."

```illustrated
!["Sunday," he said. "Bring wool socks."](img/17_bring_wool_socks.jpg)
```

---

<!-- Scene 3: Ten minutes -->

```illustrated
![On Friday, Dale, Donna, and Marty sat at the end of the conference table. Jed stood by the door.](img/18_the_friday_meeting.jpg)
```

Jess clicked to the first slide and said the sentence on it. Then she stopped talking.

```illustrated
![Nobody said anything for what felt like a full minute and was probably five seconds. Then Dale said, "Opekiska."](img/19_dale_says_opekiska.jpg)
```

"Opekiska," Jess said. "It's on slide four."

```illustrated
![Dale looked at Donna. Donna said quietly, "Hank's going to take it hard." Then she said, "Go on."](img/20_hanks_going_to_take_it_hard.jpg)
```

The revenue chart got a nod from Marty. The Star City slide got a long look from Dale. "That's June," he said. "Something happened in June." He didn't mention Brett complaining. The staffing result made Donna laugh out loud. The referral result made Dale say, "Huh," which Donna later told her was the highest compliment he gave.

She finished in eight minutes and forty seconds.

```illustrated
![Marty had been writing on his legal pad the whole time. He put down his pen. "Good," he said. "Here's what I want to know next. When it rains on a Saturday in July, what does that cost us?"](img/21_marty_puts_down_his_pen.jpg)
```

```illustrated
![Jess opened her mouth. "I don't know yet."](img/22_i_dont_know_yet.jpg)
```

```illustrated
!["That's the right answer," Marty said. "Find out."](img/23_find_out.jpg)
```

```illustrated
![Dale stood up. "And make whatever Donna does every month take less than three days. She's been threatening to retire since 2015, and I believe her this time."](img/24_less_than_three_days.jpg)
```

```illustrated
!["You should," Donna said.](img/25_you_should.jpg)
```


## Application Problem: Ten Minutes

This week you are Jess. First you answer Jed's two questions with self-joins and a subquery. Then you build the short deck for Dale, Donna, and Marty.

**Time**: about 60–90 minutes.

**Write down your answers** to every numbered task. The in-class quiz will ask for the specific results you find. Save your SQL in `jess04_queries.sql`.

### Part A: The last SQL questions

1. **Who reports to whom?** Write a self-join on `employees` that lists every employee next to their manager's first and last name. Use a `LEFT JOIN` so the owner, who has no manager, still appears.

2. **Who manages the most people?** Change your query to count direct reports for each manager (`GROUP BY` the manager, `ORDER BY` the count descending). Which manager has the most direct reports, and how many? Is it the person Dale assumed?

3. **Word of mouth.** In `customers`, `referred_by` holds the `customer_id` of the customer who referred them. Write a self-join that counts referrals for each referring customer.
   - Who referred the most customers? How many?
   - How many customers in total were referred by someone? (`WHERE referred_by IS NOT NULL`)

4. **What is word of mouth worth?** Use a subquery that selects the `customer_id` of every referred customer, and join it to `rentals`, following the pattern in [sql06](/pages/course_dv/sql06-complexjoins/index):

   ```sql
   SELECT SUM(r.amount)
   FROM rentals r
   INNER JOIN ( SELECT customer_id FROM customers WHERE referred_by IS NOT NULL ) ref
   ON r.customer_id = ref.customer_id
   WHERE substr(r.rental_start, 1, 4) = '2023';
   ```

   What 2023 revenue came from referred customers? Round to the nearest dollar.

5. **Relationship types.** For each pair, say whether the relationship is one-to-one, one-to-many, or many-to-many: managers and employees, customers and rentals, locations and gear.

### Part B: The ten-minute deck

6. **Build the deck.** Make a 4–5 slide PowerPoint for Dale, Donna, and Marty using what you found in weeks 1–3 and this week. Follow [dv45](/pages/course_dv/dv45-presentations/index):
   - Slide 1 states your message as a full sentence and lists what you want them to do.
   - Each slide makes one point, and its title says that point as a sentence. No "Revenue by Year" titles.
   - At least one chart has the takeaway annotated directly on it.
   - Body text is large enough to read across a conference table (24 pt or larger).
   - Include one slide on either the staffing question or the referral question.

7. **Rehearse.** Time yourself presenting it out loud. Stay under ten minutes. Write one sentence in the slide notes about where you will pause.

### Deliverable

Submit your 4–5 slide deck and your `jess04_queries.sql` file.
