# Halyard, Week 4: Ten Minutes

*Halyard* follows Jess Romano, the first data analyst at Halyard Outfitters, a kayak and bike rental company in Morgantown.

**Goes with**: [dv45. Presentation](/pages/course_dv/dv45-presentations/index), [sql06. Complex joins](/pages/course_dv/sql06-complexjoins/index), and [sql07. Review](/pages/course_dv/sql07-review/index)

**Files**:
- [halyard.db](../jess02-fields/halyard.db), the POS database from weeks 2 and 3


## Chapter 4: Ten Minutes

Dale read the memo standing up, which was how he read everything.

His summary had reported more than $1.5 million for 2023. Take out the Total row it had counted twice, and the number was $766,191. Take out thirty-eight rentals from the Fourth of July that Coastline's system had synced twice, and it was $764,645. Growth from 2021 to 2023 wasn't two and a half times. It was about 27 percent over two years. The average rental wasn't $44.46, either. It was $42.78. And the "eighteen thousand customers" were really about eighteen thousand rentals by roughly ten thousand seven hundred people with accounts, plus the walk-ups nobody could count.

Then there were the orphans. Six hundred ninety-four rentals at Cheat Lake had used gear tags numbered 9001 through 9012, and none of those tags existed in the gear table. Tara Lindqvist explained it on the phone in about fifteen seconds. Halyard had sold twelve worn-out kayaks in November 2022, and Tara had bought replacements in March. She printed her own tags so she could start renting them, because ordering official ones from Coastline took six weeks. "I told somebody," she said. "I think I told Kyle."

Dale put the memo down.

"Twenty-seven percent is still good," he said finally.

"It's very good," Jess said. "It's a healthy business. It's just not the one in the summary."

Dale rubbed the back of his neck. "Friday. Ten minutes. Me and Marty. Tell us what we actually have."

---

By Wednesday night Jess had twenty-two slides.

They were good slides, in the sense that every one of them was true. Slide 3 explained how she found the right file. Slide 7 showed a SQL query. Slides 9 through 14 walked through each data quality problem in the order she had found it. It was a beautiful, honest diary of everything she had done.

Claire scrolled through it on Thursday morning without saying anything. Then she closed the laptop.

"What do you want them to do?"

"Understand the data?"

"No. When you walk out of that room, what do you want Dad and Marty to *do*?"

Jess thought about it. "Stop using the old summary. Use the corrected numbers with the bank. Look at Star City before you open a seventh location. And let me keep cleaning this up."

"Then say that first," Claire said. "In the first thirty seconds. Everything after that is evidence. Nobody needs to see your SQL. They need to see that you're right and what it means."

It was the same thing Jess's presentation lesson had said, almost word for word: start with the message. A presentation is not a tour of your process. It's an argument with a conclusion at the top.

She started over.

The new first slide had one sentence for a title: *Halyard grew 27% in two years, which is real, healthy growth and strong enough for the bank.* Below it were three bullets with the three things she wanted them to do.

Slide two had one chart, the corrected revenue by year. She took the default chart title, *Sum of Revenue by Year*, and replaced it with a sentence saying what the chart showed. Then she put a short label right on the 2023 bar so nobody would have to hunt for the number.

Slide three was the line chart from her first week, rebuilt so it could be read from across a room. She grayed out four of the lines and left two in color: Star City falling and Westover climbing. She annotated the exact month Star City dropped. Behind that slide she put a second version with all six lines, in case Marty asked.

The data problems became one slide instead of six, with the three that changed the numbers and one sentence each.

She was down to five slides when Claire stuck her head in again.

"Two things Dad's going to ask about. He's been saying for a year that I have too many people reporting to me and he wants to hire an operations manager. And Keisha swears her regulars keep sending their friends. Dad wants to know if word of mouth is real or if Keisha just likes her regulars."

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

She looked at the results for a while. One of them surprised her. She added a sixth slide, then cut it back to five by merging two others, because Claire was right. Ten minutes means ten minutes.

---

That night she practiced in her apartment with a timer on the counter. She practiced pausing after the first slide, which felt like an eternity and was actually two seconds. She practiced not saying "um, so, basically." She practiced standing still.

On Friday, Dale and Marty sat at the end of the conference table. Claire sat by the door.

Jess clicked to the first slide and said the sentence on it. Then she stopped talking.

Dale opened his mouth, closed it, and said, "Twenty-seven is fine. Go on."

The revenue chart got a nod from Marty. The Star City slide got a long look from Dale. "That's June," he said quietly. "Something happened in June." He didn't mention Brett complaining. The staffing result made Claire laugh out loud. The referral result made Dale say, "Huh," which Claire later told her was the highest compliment he gave.

She finished in eight minutes and forty seconds.

Marty had been writing on his legal pad the whole time. He put down his pen.

"Good," he said. "Here's what I want to know next. When it rains on a Saturday in July, what does that cost us?"

Jess opened her mouth. "I don't know yet."

"That's the right answer," Marty said. "Find out."

Dale stood up. "And make whatever Donna does every month take less than three days. She's been threatening to retire since 2015, and I believe her this time."


## Application Problem: Ten Minutes

This week you are Jess. First you answer Claire's two questions with self-joins and a subquery. Then you build the short deck for Dale and Marty.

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

6. **Build the deck.** Make a 4–5 slide PowerPoint for Dale and Marty using what you found in weeks 1–3 and this week. Follow [dv45](/pages/course_dv/dv45-presentations/index):
   - Slide 1 states your message as a full sentence and lists what you want them to do.
   - Each slide makes one point, and its title says that point as a sentence. No "Revenue by Year" titles.
   - At least one chart has the takeaway annotated directly on it.
   - Body text is large enough to read across a conference table (24 pt or larger).
   - Include one slide on either the staffing question or the referral question.

7. **Rehearse.** Time yourself presenting it out loud. Stay under ten minutes. Write one sentence in the slide notes about where you will pause.

### Deliverable

Submit your 4–5 slide deck and your `jess04_queries.sql` file.
