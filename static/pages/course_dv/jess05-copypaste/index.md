# Hart Outdoors, Week 5: Three Days of Copy-Paste

*Hart Outdoors* follows Jess Romano, the first data analyst at Hart Outdoors, a family-owned kayak and bike rental company in Morgantown.

**Goes with**: [bi01. PowerBI introduction and data transformation](/pages/course_dv/bi01-intro/index)

**Files**:
- [hart_pos_exports_2023.zip](hart_pos_exports_2023.zip), Coastline's four quarterly exports for 2023 plus a location lookup
- [POS_Export_2023_Q4_corrected.csv](POS_Export_2023_Q4_corrected.csv), the re-exported fourth quarter (use it in task 8)


## Chapter 5: Three Days of Copy-Paste

<!-- This chapter is written as scenes. Each scene's narrative is plain text and always shows. A scene with art is followed by an illustrated block (a fenced block tagged illustrated) holding its images (alt text in the brackets); readers see those blocks in Illustrated mode. In Text only mode, they see the alt text as a regular paragraph. The image generation needs to add speech balloons, as the conversation is not shown in text when the user is looking at the images. At the end of each block, the (parenthesis) should hold the path to the image that will be shown if the user is looking at the illustrated version -->

<!-- Scene 1: Huh -->

The staffing slide had made Donna laugh because Jed had ten people reporting to him: nine rental associates at the Wharf and Ray the mechanic. Donna had seven. For a year Dale had been telling her she was stretched too thin. The busiest manager in the company turned out to be their own son, and nobody had worried about him at all.

```illustrated
![The referral slide was the one that made Dale say "Huh."](img/01_dale_says_huh.jpg)
```

One customer, Walt Pruitt, had referred seventeen people. Nobody else had referred more than three. Walt was a retired chemistry teacher who rode a rental bike from Westover to Star City and back three mornings a week, every week the trail was dry. He apparently talked about it to everyone he met. Customers who had come in through *any* referral had spent more than $77,000 with Hart Outdoors in 2023. Keisha had been right, and Dale mailed Walt a Hart Outdoors hat and a free season pass with a handwritten note that said only *Thanks for the help. —D.*

```illustrated
![The Opekiska decision took a weekend. On Monday morning Dale drove out to the outpost himself and told Hank Moyers that it would not reopen in the spring. The canoes would go to Cheat Lake. Hank could come with them, if he wanted. The seasonal crew would not be coming back. Dale was gone four hours, and when he came back he went straight into his office and closed the door, and nobody knocked.](img/02_dale_tells_hank.jpg)
```

---

<!-- Scene 2: Donna's monthly report -->

```illustrated
![That afternoon, Jess sat next to Donna and watched her make the monthly report.](img/03_watching_donna_work.jpg)
```

It started with Coastline. The POS company charged a fee for every data export, so years ago Donna had started pulling one file per quarter and slicing it into months herself. Each export was a CSV. Donna opened the first one in Excel.

The first three lines weren't data. One said *Hart Outdoors - POS Rental Detail Export*. The next gave the date range, and the one after that said who had run the export and when. Then came the column headers, then about four thousand rows of rentals, and at the very bottom a line that said `TOTAL` with a dollar figure in the Amount column.

Donna deleted the top three rows. She scrolled to the bottom and deleted the TOTAL row. She copied everything else and pasted it into the master workbook beneath last quarter's data. Then she wrote a `VLOOKUP` to turn the location codes (`WHF`, `STC`, `WSV`) into names, filled it down four thousand rows, and copied and pasted the result as values "so it doesn't break."

```illustrated
!["Now Q2," she said, opening the next file. "This one's always a problem."](img/04_now_q2.jpg)
```

The second-quarter export called its revenue column `Amt` instead of `Amount`. Coastline had changed something in their export format in April and quietly changed it back in July. If Donna forgot to fix the header before pasting, her PivotTable treated `Amt` as a brand-new field. Three months of revenue would vanish from the totals without a single error message.

```illustrated
!["And Q3 I exported twice," Donna said, "because the website crashed halfway through. I think there are a few rows in there two times. I usually find them."](img/05_q3_exported_twice.jpg)
```

*Usually*, Jess thought. Like *probably*. Words that cost money.

Donna did this every month, building each new month on the quarters before it. It took her two and a half to three days, depending on how many times the phone rang. She was very fast and almost never wrong. But the process lived entirely in her head and her hands.

```illustrated
!["What happens when you're on vacation?" Jess asked.](img/06_what_about_vacation.jpg)
```

```illustrated
![Donna looked at her over her glasses. "I haven't been on vacation since 2019."](img/07_no_vacation_since_2019.jpg)
```

---

<!-- Scene 3: The photo -->

Jess had taken a photo of the export screen on the Wharf's counter tablet, so Donna could see which button Coastline charged for. She handed Donna her phone to show her.

```illustrated
![Donna looked at the export screen. Then her thumb slipped, or didn't, and the phone swiped one photo further back, to Sunday.](img/08_donnas_thumb_slips.jpg)
```

```illustrated
![The river was flat and silver under a white winter sky. Two people in bright red drysuits sat in kayaks side by side, the old railroad bridge behind them. Jed was holding her phone at arm's length. Jess was laughing at something just out of the frame, her hair escaping from a wool hat, looking happier than she had looked in any photo since graduation.](img/09_the_river_photo.jpg)
```

It had been a good morning. Jed had paddled her from the Wharf up past Star City and back, pointing out every eddy and every rental spot along the way. He showed her where the Westover kayakers always got stuck, and where the current pushed beginners into the bank. He knew which regulars fished off which rocks. She had learned more about the business in two hours than in three weeks at a desk. She had not yet decided what else she'd learned.

```illustrated
![Donna looked at the photo for exactly one second. Then she swiped back to the export screen, handed over the phone, and said, "So that's the button."](img/10_so_thats_the_button.jpg)
```

```illustrated
![She did not say anything else about it, then or later. But Jess noticed that the hazelnut creamer had moved to the front of the office fridge, with a sticky note on it that said *Jess OK*.](img/11_the_hazelnut_creamer.jpg)
```

---

<!-- Scene 4: Power Query -->

Then Jess opened Power BI Desktop and connected to the first CSV.

The trick, she explained to Donna, was that Power Query doesn't *do* the cleanup. It *records* it. Every click becomes a step in a list called Applied Steps, and the list can be replayed on new data whenever you want.

She showed her. Remove the top three rows. Use the first row as headers. Remove the bottom row, the TOTAL line. Set each column's data type: whole number, date and time, fixed decimal. Each click added a line to the Applied Steps pane.

```illustrated
!["So it's a macro," Donna said.](img/12_so_its_a_macro.jpg)
```

"Kind of. But you can read it. And it doesn't care whether there are four thousand rows or forty thousand."

Jess built the first quarter, then duplicated the query three times and pointed each copy at the next file. In the Q2 query she added one more step and renamed `Amt` to `Amount`.

```illustrated
!["Why does that matter?" Donna asked, though Jess suspected she knew.](img/13_why_does_that_matter.jpg)
```

"Because when I stack the four quarters together, Power Query lines up columns by name. If Q2 says `Amt`, it gets its own column, and the `Amount` column is blank for every Q2 rental. The total drops by three months and nothing turns red."

Donna nodded slowly. That was exactly the error she had spent years catching by eye.

Jess used **Append** to stack the four quarter queries into one table and named it `Rentals2023`. Then she selected every column and removed duplicate rows. Q3's crashed export had left a handful of rows in twice, and they were gone with one click, no scrolling. Last, she used **Merge** to join the table to the little `locations.csv` lookup on the location code. That was Donna's `VLOOKUP`, except it would never need to be filled down again.

```illustrated
![She clicked **Close & Apply**. The data loaded. She dropped a card on the canvas showing total revenue and a bar chart of revenue by location. The whole thing had taken her about ninety minutes, most of it explaining.](img/14_close_and_apply.jpg)
```

```illustrated
![Donna studied the Applied Steps pane the way she studied a bank statement, line by line.](img/15_donna_reads_the_steps.jpg)
```

```illustrated
!["Okay," she said. "So what happens when Coastline sends me a corrected file? Because they will. Hank and Jed always post a few December rentals in January, and I have to re-export the fourth quarter."](img/16_a_corrected_file.jpg)
```

```illustrated
!["Let's find out," Jess said. "Do you have one?"](img/17_lets_find_out.jpg)
```

Donna did. She'd re-exported Q4 that morning, as a matter of fact, because twelve late December rentals had finally been posted.

Jess dragged the corrected file into the folder, replacing the old Q4 export with the same file name. Then she clicked **Refresh**.

The progress spinner went around for about four seconds.

The total revenue card changed. The row count in the table view went up. Jess opened her week 3 memo and compared the new total to the corrected 2023 number she had worked out by hand in SQL.

```illustrated
![They matched to the penny.](img/18_matched_to_the_penny.jpg)
```

```illustrated
![Donna was quiet for a long moment. Then she pushed her chair back from the desk. "Do that again," she said. "Slower. I'm writing it down."](img/19_do_that_again.jpg)
```


## Application Problem: Three Days of Copy-Paste

This week you are Jess, turning Donna's three-day process into a Power Query pipeline that can refresh.

**Time**: about 60–90 minutes.

**Write down your answers** to every numbered task. The in-class quiz will ask for the specific numbers you find. Save your Power BI file as `hart_monthly_v1.pbix`.

### Tasks

1. **Look at the raw files first.** Unzip [hart_pos_exports_2023.zip](hart_pos_exports_2023.zip) into a folder such as `hart/raw/pos_exports`. Open one CSV in Notepad or TextEdit, not Excel. How many lines come before the header row? What is on the last line?

2. **Clean the first quarter.** In Power BI Desktop, choose **Get data → Text/CSV**, select `POS_Export_2023_Q1.csv`, and click **Transform Data**. In Power Query:
   - Remove the top rows that are not data.
   - Use **First Row as Headers**.
   - Remove the bottom row (the `TOTAL` line).
   - Set data types: `Rental ID` and `Billed Hrs` whole number, `Start` date/time, `Amount` fixed decimal number, and the rest text.
   - Rename the query `Q1`.

3. **Clean the other three quarters.** Right-click `Q1` and choose **Duplicate**. In the new query, click the gear icon next to the **Source** step and point it at the Q2 file. Rename it `Q2`. Repeat for Q3 and Q4.
   - Which file has a column header that doesn't match the others? You will probably see an error on that query's **Changed Type** step, because the step looks for a column that isn't there. Click the **Promoted Headers** step, rename the column so it matches the other files (Power Query will ask to insert a step; choose **Insert**), then click the last step to confirm the error is gone. Every query must use the same column names before you append.
   - Tip: right-click each of `Q1`–`Q4` and uncheck **Enable load** so that only the combined table loads into your report.

4. **Append.** Use **Append Queries as New** to combine Q1–Q4 into one table named `Rentals2023`.

5. **Remove duplicates.** First click **Close & Apply** and note the row count of `Rentals2023` at the bottom-left of **Table view**. Then return to Power Query, select all columns in `Rentals2023`, and choose **Remove Rows → Remove Duplicates**. Apply again. How many rows remain? How many duplicates were removed?

6. **Merge.** Load `locations.csv` as its own query. In `Rentals2023`, use **Merge Queries** to join it on `Loc`, and expand only `Location Name`.

7. **Build the report page.** Close & Apply, then add:
   - a card showing the sum of `Amount` (total 2023 revenue; record it to the nearest dollar),
   - a bar chart of `Amount` by `Location Name` (which location earned the most?), and
   - a column chart of `Amount` using the **Quarter** level of `Start`'s date hierarchy. What is total revenue for the second quarter? Round to the nearest dollar.

8. **Refresh test.** Rename `POS_Export_2023_Q4_corrected.csv` to `POS_Export_2023_Q4.csv` and use it to replace the old file in your folder. In Power BI, click **Refresh**. How many rows does `Rentals2023` have now? What is the new total? If your Q2 rename or your duplicate removal broke during the refresh, fix it and refresh again.

### Deliverable: refresh instructions for Donna

Submit your `.pbix` file and a short Word document containing:

- a screenshot of the **Applied Steps** for one quarter query, and
- five to seven numbered steps, in plain language, telling Donna how to update the report when Coastline sends a new or corrected export. Assume she has never opened Power BI.
