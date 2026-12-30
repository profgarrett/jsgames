# Hart Outdoors, Week 1: The Shared Drive

*Hart Outdoors* is a running story about Jess Romano, the first data analyst at a kayak and bike rental company in Morgantown. Each week's chapter goes with that week's lessons and ends with an application problem. You do the work Jess is about to do, and next week's chapter picks up with what she found.

**Goes with**: [dv00. File management](/pages/course_dv/dv00-files/index) and [dv01. EDA process](/pages/course_dv/dv01-eda/index)

**Files**:
- [hart_shared_drive.zip](hart_shared_drive.zip)


## Chapter 1: The Shared Drive

<!-- This chapter is written as scenes. Each scene's narrative is plain text and always shows. A scene with art is followed by an illustrated block (a fenced block tagged illustrated) holding its images (alt text in the brackets); readers see those blocks in Illustrated mode. In Text only mode, they see the alt text as a regular paragraph. The image generation needs to add speech balloons, as the conversation is not shown in text when the user is looking at the images. At the end of each block, the (parenthesis) should hold the path to the image that will be shown if the user is looking at the illustrated version -->

<!-- Scene 1: Jess arrives -->

### First morning

Jess's degree from WVU that still felt like it belonged to someone else weighed on her as she climbed the stairs. Hart Outdoors kept its office above the Wharf shop.

```illustrated
![Jess climbed up a flight of stairs that smelled like neoprene and coffee.](img/01_jess_climbs_stairs.jpg)
```

She had almost turned the job down. All through her senior year she had pictured herself somewhere bigger, a city with a skyline and a train. She graduated in May and spent the summer and fall sending out applications that vanished without a reply. By November the list of companies that had answered was short. The list of places she was willing to go was shorter, because she wanted to stay within driving distance of Pittsburgh, where most of her college friends had landed and where she still assumed she would end up. Morgantown was an hour and a half south. A kayak company was not a skyline. But it was a real job with the word *analyst* in the title, and nobody else had offered one.


<!-- Scene 2: Donna's welcome -->

Donna Hart met her at the top. Donna owned the company with her husband, kept its books, and ran its office. She was also the person who had argued for six months that a company with six locations and more than three hundred boats and bikes should have at least one person whose job was to look at the numbers.


```illustrated
!["You made it," Donna said. "Coffee's on the left. Don't touch the hazelnut creamer, that one's mine. Dale wants to see you at ten."](img/02_donna_welcomes_jess.jpg)
```

<!-- Scene 3: Meeting Dale -->

Dale Hart had started Hart Outdoors in 1995 with a trailer of eight kayaks parked at a boat ramp in a part of town that nobody called the Wharf District yet. Twenty-nine years later there were six rental shops strung along the Monongahela River and Cheat Lake: the Wharf, Star City, Westover, Point Marion across the Pennsylvania line, Cheat Lake, and a small canoe outpost at Opekiska. 


```illustrated
![Dale had a sunburned neck in January and a handshake like a mooring line. "So you're the analyst," he said. He said *analyst* the way some people say *consultant*. "I'll be honest with you. We did fine for almost thirty years without one."](img/03_meeting_dale.jpg)
```

```illustrated
![Jess responds to Dale. "Yes, sir."](img/04_yes_sir.jpg)
```

```illustrated
!["But Donna thinks we need one, and Donna's usually right, so." ](img/05_donna_is_usually_right.jpg)
```


<!-- Scene 4: Dale's assignment -->


```illustrated
![He leaned back. "Here's what I need. I want to open a seventh location before Memorial Day. The credit union wants to see that the business is healthy before they lend us the money."](img/06_seventh_location.jpg)
```

```illustrated
![Every shop is up except Star City, and Brett is always complaining about something. I need you to show the bank what I already know.](img/07_show_the_bank.jpg)
```


<!-- Scene 5: Jess's question mark -->

```illustrated
![Jess writes *show the bank* in her notebook, underlines *what I already know*, and adds a small question mark.](img/08_notebook_question.jpg)
```

On the wall behind Dale's desk hung a framed photo of a teenage boy in a kayak, soaked to the shoulders and grinning like he had just gotten away with something. Jess knew that grin. She had not seen it in almost four years, and she decided this was not the morning to ask about it.

```illustrated
![Photo of Jed in a kayak, soaked to the shoulders and grinning.](img/09_kayak_photo.jpg)
```

---

<!-- Scene 6: The master workbook -->

Her first login was to the shared drive.

Donna walked her through it. Donna had kept the company's books since the trailer days. She kept a ceramic loon on her monitor and ran the company's finances out of a single Excel workbook she referred to as "the master."


```illustrated
![
"Everything's in there," Donna said. "Rentals by month, by shop. Dale pulls numbers from it for the bank."](img/10_the_master.jpg)
```

<!-- Scene 7: Which file is real? -->

Jess opened the folder.

```illustrated
![The computer screen showed a list of files. 
`Rentals 2023 FINAL.xlsx`. `Rentals 2023 FINAL v2.xlsx`. `Copy of Rentals 2023 FINAL v2 (1).xlsx`. `rentals_2023_final_REAL.xlsx`. A folder called `New folder` that held a file called `rentals backup.xlsx`. A kayak inventory from 2019. A text file titled `staff picnic menu`.](img/11_shared_drive.jpg)
```

```illustrated
!["Which one is the real one?" Jess asked.](img/12_which_file.jpg)
```

```illustrated
!["REAL, I'd think," Donna said. "Probably. Kyle made some of those. My nephew, Marty's boy. He helped out last spring."](img/13_probably.jpg)
```

*Probably* was not a word Jess wanted anywhere near a loan application.


<!-- Scene 8: The project folders -->

She remembered the first rule from her data analysis course: before you analyze anything, figure out where it came from and how it was made. Data provenance. A number without a history is just a rumor with a decimal point.

So she started where nobody else in the building would have started. She made a new folder for the project. Inside it she made three more: one for the original files exactly as she found them, one for working copies, and one for anything she was sure she would never need but was too nervous to delete. She copied the shared drive into the first folder and promised herself she would never edit anything in it.

```illustrated
![Jess set up a new project folder with three subfolders inside it.](img/14_project_folders.jpg)
```

<!-- Scene 9: The file audit -->

Then she opened each spreadsheet and looked at it. Not the totals. The rows. How many there were. Which months they covered. Whether two files that looked identical actually were. She typed what she found into a plain text file called `notes_files.txt`, because Donna had told her on day one that anything not written down at Hart Outdoors eventually became an argument.

The files were not all the same. Some stopped before the end of the year. Some matched another file row for row, just under a different name. One covered more months than any of the others. Its name was terrible, but the file itself was the best one there.


```illustrated
![She made a working copy and gave it a name she could understand in six months: what it was, what years it covered, and a version number.
](img/15_working_copy.jpg)
```

---

<!-- Scene 10: The zeros -->


Jess skimmed it the way her EDA professor had insisted: look at the values before you trust them. Some rows had zero rentals and zero revenue. She found them in clusters, all in winter, all at the water-only shops. She wrote it down: *zeros = closed for season? or missing? ask Donna.* A zero and a blank are different things, and the computer would treat them differently even if a person wouldn't.

```illustrated
![
The data was simple. Each row was one shop in one month: a location, a year, a month, the number of rentals, and the revenue. Two years, 2022 and 2023, six shops.](img/16_winter_zeros.jpg)
```

<!-- Scene 11: The PivotTable -->

Then she did what Dale had done a hundred times. She built a PivotTable with locations down the side and years across the top, and she compared 2023 to 2022.

It was a reasonable-looking table. It told a story close to Dale's. Most shops were up. One wasn't. The company total was higher than the year before. If she had stopped there she could have pasted it into an email by lunch and gone home feeling useful.

But a table of totals is a summary, and a summary is a decision about what to throw away. Every number in that PivotTable was twelve months mashed together. If something had happened in June, or in one weekend in August, the table had averaged it into silence.

Her professor had shown her class four datasets once. All four had the same mean and the same variance and the same correlation, and they looked completely different the moment you plotted them. *Anscombe's quartet*, he had called it. *Never trust a summary you haven't looked at.*

<!-- Scene 12: The line chart -->

Jess selected the data, inserted a line chart, and put month on the horizontal axis with one line for each shop. Twenty-four months. Six lines.

She looked at it for a long time.

```illustrated
![Then she got up, refilled her coffee, avoided Donna's creamer, sat back down, and looked at it some more.
](img/17_monthly_revenue.jpg)
```

<!-- Scene 13: Calling Donna over -->

```illustrated
!["Donna," she said finally, "do you have a minute? I think I need to ask Dale some questions."](img/18_jess_calls_donna.jpg)
```

> **Jess's notebook: where did this file come from?**
>
> Before you analyze anything, find out where the data came from and how it was made (data provenance). When several versions exist, compare them: how many rows, which months, and which ones are copies of each other.

> **Jess's notebook: never edit the originals.**
>
> Keep files exactly as you found them in a `raw` folder and work on copies in `working`. Give each copy a name that says what it is, with no spaces and a version number.

> **Jess's notebook: look before you summarize.**
>
> A table of totals is a decision about what to throw away. Anscombe's quartet is four datasets with the same averages and the same trend line that look completely different once you plot them. Chart the data before you trust a summary.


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
