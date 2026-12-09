# Hart Outdoors, Week 1: The Shared Drive

*Hart Outdoors* is a running story about Jess Romano, the first data analyst at a kayak and bike rental company in Morgantown. Each week's chapter goes with that week's lessons and ends with an application problem. You do the work Jess is about to do, and next week's chapter picks up with what she found.

**Goes with**: [dv00. File management](/pages/course_dv/dv00-files/index) and [dv01. EDA process](/pages/course_dv/dv01-eda/index)

**Files**:
- [hart_shared_drive.zip](hart_shared_drive.zip)


## Chapter 1: The Shared Drive

### First morning

![Jess climbs the stairs above the Wharf shop carrying her new laptop bag and notebook. Kayaks, bicycles, and winter light establish the working rental shop below.](comic/01-jess-arrives.png) ![Donna meets Jess at the top of the stairs, coffee mug in hand, and gestures toward the office coffee station.](comic/02-claire-greets-jess.png)

```details
Read the original prose for this scene

Hart Outdoors kept its office above the Wharf shop, up a flight of stairs that smelled like neoprene and coffee. On the morning of Monday, January 8, 2024, Jess Romano climbed them with a new laptop bag and a degree from WVU that still felt like it belonged to someone else.

She had almost turned the job down. All through her senior year she had pictured herself somewhere bigger, a city with a skyline and a train. She graduated in May and spent the summer and fall sending out applications that vanished without a reply. By November the list of companies that had answered was short. The list of places she was willing to go was shorter, because she wanted to stay within driving distance of Pittsburgh, where most of her college friends had landed and where she still assumed she would end up. Morgantown was an hour and a half south. A kayak company was not a skyline. But it was a real job with the word *analyst* in the title, and nobody else had offered one.

Donna Hart met her at the top. Donna owned the company with her husband, kept its books, and ran its office. She was also the person who had argued for six months that a company with six locations and more than three hundred boats and bikes should have at least one person whose job was to look at the numbers.

"You made it," Donna said. "Coffee's on the left. Don't touch the hazelnut creamer, that one's mine. Dale wants to see you at ten."
```

Dale Hart had started Hart Outdoors in 1995 with a trailer of eight kayaks parked at a boat ramp in a part of town that nobody called the Wharf District yet. Twenty-nine years later there were six rental shops strung along the Monongahela River and Cheat Lake: the Wharf, Star City, Westover, Point Marion across the Pennsylvania line, Cheat Lake, and a small canoe outpost at Opekiska. Dale had a sunburned neck in January and a handshake like a mooring line.

![Dale gives Jess an imposing first-day handshake while she keeps her composure.](comic/03-dale-handshake.png) ![Dale explains the proposed seventh location beside a map of the river shops while Jess listens with her notebook open.](comic/04-dale-assignment.png) ![Jess underlines Dale's assumptions in her notebook and adds a skeptical question mark.](comic/05-jess-question-mark.png)

```details
Read the original prose for Dale's assignment

"So you're the analyst," he said. He said *analyst* the way some people say *consultant*. "I'll be honest with you. We did fine for almost thirty years without one."

"Yes, sir."

"But Donna thinks we need one, and Donna's usually right, so." He leaned back. "Here's what I need. I want to open a seventh location before Memorial Day. The credit union wants to see that the business is healthy before they lend us the money. Every shop is up except Star City, and Brett is always complaining about something. I need you to show the bank what I already know."

Jess wrote *show the bank* in her notebook, then underlined *what I already know* and put a small question mark next to it.
```

On the wall behind Dale's desk hung a framed photo of a teenage boy in a kayak, soaked to the shoulders and grinning like he had just gotten away with something. Jess knew that grin. She had not seen it in almost four years, and she decided this was not the morning to ask about it.

---

Her first login was to the shared drive.

Donna walked her through it. Donna had kept the company's books since the trailer days. She kept a ceramic loon on her monitor and ran the company's finances out of a single Excel workbook she referred to as "the master."

![Donna introduces Jess to the master workbook at her well-used bookkeeping station, with the ceramic loon beside the monitor.](comic/06-donna-master-workbook.png) ![Jess points to the crowded file list and asks Donna which spreadsheet is real; Donna can only shrug.](comic/07-which-file.png) ![A stylized shared-drive screen shows confusing FINAL, copy, REAL, backup, inventory, and picnic-menu files.](comic/07b-shared-drive-screen.svg)

```details
Read the original prose for the shared-drive scene

"Everything's in there," Donna said. "Rentals by month, by shop. Dale pulls numbers from it for the bank."

Jess opened the folder.

`Rentals 2023 FINAL.xlsx`. `Rentals 2023 FINAL v2.xlsx`. `Copy of Rentals 2023 FINAL v2 (1).xlsx`. `rentals_2023_final_REAL.xlsx`. A folder called `New folder` that held a file called `rentals backup.xlsx`. A kayak inventory from 2019. A text file titled `staff picnic menu`.

"Which one is the real one?" Jess asked.

"REAL, I'd think," Donna said. "Probably. Kyle made some of those. My nephew, Marty's boy. He helped out last spring."
```

*Probably* was not a word Jess wanted anywhere near a loan application.

She remembered the first rule from her data analysis course: before you analyze anything, figure out where it came from and how it was made. Data provenance. A number without a history is just a rumor with a decimal point.

![Jess creates a careful three-folder project structure instead of editing the shared-drive originals.](comic/08-project-folders.png) ![A stylized project screen shows raw, working, and archive folders, an audit-notes file, and a clearly versioned working copy.](comic/09b-project-audit-screen.svg) ![Jess compares spreadsheet rows and records what each file contains in a structured audit notebook.](comic/09-file-audit.png)

```details
Read the original prose for Jess's file audit

So she started where nobody else in the building would have started. She made a new folder for the project. Inside it she made three more: one for the original files exactly as she found them, one for working copies, and one for anything she was sure she would never need but was too nervous to delete. She copied the shared drive into the first folder and promised herself she would never edit anything in it.

Then she opened each spreadsheet and looked at it. Not the totals. The rows. How many there were. Which months they covered. Whether two files that looked identical actually were. She typed what she found into a plain text file called `notes_files.txt`, because Donna had told her on day one that anything not written down at Hart Outdoors eventually became an argument.
```

The files were not all the same. Some stopped before the end of the year. Some matched another file row for row, just under a different name. One covered more months than any of the others. Its name was terrible, but the file itself was the best one there.

She made a working copy and gave it a name she could understand in six months: what it was, what years it covered, and a version number.

---

The data was simple. Each row was one shop in one month: a location, a year, a month, the number of rentals, and the revenue. Two years, 2022 and 2023, six shops.

Jess skimmed it the way her EDA professor had insisted: look at the values before you trust them. Some rows had zero rentals and zero revenue. She found them in clusters, all in winter, all at the water-only shops. She wrote it down: *zeros = closed for season? or missing? ask Donna.* A zero and a blank are different things, and the computer would treat them differently even if a person wouldn't.

![Jess studies clustered zero-value rows and writes down a question rather than assuming what the zeros mean.](comic/10-zero-rows.png) ![A matching screen mockup contrasts calm annual totals with monthly lines that reveal a midyear drop and an isolated spike.](comic/11b-summary-vs-chart-screen.svg)

Then she did what Dale had done a hundred times. She built a PivotTable with locations down the side and years across the top, and she compared 2023 to 2022.

It was a reasonable-looking table. It told a story close to Dale's. Most shops were up. One wasn't. The company total was higher than the year before. If she had stopped there she could have pasted it into an email by lunch and gone home feeling useful.

But a table of totals is a summary, and a summary is a decision about what to throw away. Every number in that PivotTable was twelve months mashed together. If something had happened in June, or in one weekend in August, the table had averaged it into silence.

Her professor had shown her class four datasets once. All four had the same mean and the same variance and the same correlation, and they looked completely different the moment you plotted them. *Anscombe's quartet*, he had called it. *Never trust a summary you haven't looked at.*

![Jess studies the six-line monthly chart and sees the drop and spike that the annual totals concealed.](comic/11-chart-revelation.png) ![Jess calls Donna over and points to the suspicious pattern while Donna listens from the doorway.](comic/12-call-claire.png)

```details
Read the original prose for the chart discovery

Jess selected the data, inserted a line chart, and put month on the horizontal axis with one line for each shop. Twenty-four months. Six lines.

She looked at it for a long time.

Then she got up, refilled her coffee, avoided Donna's creamer, sat back down, and looked at it some more.

"Donna," she said finally, "do you have a minute? I think I need to ask Dale some questions."
```


## Application Problem: The Shared Drive

This week you are Jess. Your job is to find the trustworthy file, organize the project, and look at the data two ways: as a summary table and as a chart.

**Time**: about 60–90 minutes.

**Write down your answers** to every numbered task as you go. The in-class quiz will ask for the specific numbers and findings you get from these files.

### Tasks

1. **Organize the project.** Download [hart_shared_drive.zip](hart_shared_drive.zip) and unzip it. Create a project folder named `hart` with three subfolders: `raw`, `working`, and `archive`. Move the unzipped files into `raw` and do not edit anything there. (See [dv00](/pages/course_dv/dv00-files/index) if you need a refresher on zip files and folders.)

2. **Find the complete file.** Open each of the five spreadsheets. For each one, record the number of data rows (not counting the header) and the last year and month it covers. Which file is complete? How many data rows does it have? Which files are exact copies of another file?

3. **Make a working copy.** Copy the complete file into `working` and rename it using a descriptive name with no spaces and a version number, as described in dv00. Example: `hart_monthly_revenue_2022-2023_v1.xlsx`.

4. **Examine the data (EDA step 1).** In your working copy:
   - What is the unit of observation? (What does one row represent?)
   - How many rows have `Rentals` equal to 0? Which locations and months are they? Do you think these are missing values or real zeros? Why?

5. **Summarize it.** Build a PivotTable with `Location` as rows, `Year` as columns, and the sum of `Revenue` as values.
   - What is total 2023 revenue? Round to the nearest dollar.
   - Add a column that calculates each location's percent change from 2022 to 2023: `(2023 − 2022) / 2022`. Which location grew the most? Which declined? Record each location's percent change to one decimal place.

6. **Visualize it.** Create a line chart of monthly revenue with all 24 months on the horizontal axis and one line per location. (Hint: add a helper column such as `=DATE(Year, Month, 1)` and use it as the axis, or build a PivotTable with Year and Month as rows and Location as columns.)
   - Which location and month had the single highest revenue in the file?
   - Which location's revenue drops sharply starting in the middle of 2023?
   - Which location has a one-month spike in 2022 that does not repeat in 2023?

### Deliverable: an email to Donna

Write a short email to Donna (150 words or fewer) and paste in a screenshot of your line chart. Include:

- which file you used and why you trust it,
- what the PivotTable suggests,
- what the line chart shows that the PivotTable hides, and
- two questions you would ask Dale or the location managers before telling the bank anything.

Save the email as a Word document or PDF in your `working` folder. Bring your answers to class for the quiz.
