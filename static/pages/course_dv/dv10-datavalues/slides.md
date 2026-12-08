
# Understand Data Values

### dv10 — Fields, Types, and Value Problems

Nathan Garrett, PhD CPA

*Department of Accounting and Information Systems, WVU*

Note: Arrow keys or space to advance. Down arrow reveals answers on question slides.

---

## Why This Module Exists

Most data errors are **silent**.

The computer will happily average a ZIP Code, refuse to sum a column
of "numbers" stored as text, and treat `M` and `Male` as two groups.

It will never warn you.

---

## Three Questions To Ask About Every Field

1. How is it **stored**? (storage type)
2. What **kind** of value is it? (categorical, discrete, continuous, scale, coding)
3. What is **wrong** with the values? (missing, invalid, outlier)

---

# Part 1

## Understand a Field

---

## Storage Type

How the software physically stores the value.

| Field           | Value      | Storage Type |
| --------------- | ---------- | ------------ |
| Customer ID     | 10245      | Integer      |
| Customer Name   | Bob Jones  | String       |
| Revenue         | 1250.75    | Decimal      |
| Order Date      | 2026-07-29 | Date         |
| Active Customer | True       | Boolean      |

---

## Storage Type: The Leading Zero Trap

ZIP Codes in CT, MA, ME, NH, and NJ begin with `0`.

| Stored As | Newark, NJ |
| --------- | ---------- |
| Integer   | `7102` ❌   |
| Text      | `07102` ✅  |

If you will never do arithmetic on it, store it as **text**.

---

## Storage Type: Other Traps

| Value in the file           | What goes wrong                        |
| --------------------------- | -------------------------------------- |
| `$1,250.75`                 | Read as text. Will not sum.            |
| `1,204`                     | Read as text by some tools             |
| One `N/A` in a numeric column | The whole column becomes text        |
| `07/08/2026`                | July 8 or August 7? Sorts as text.     |

A number is not always a *number*.

---

## Three Kinds of Values

| Kind        | The value is a... | Example           |
| ----------- | ----------------- | ----------------- |
| Categorical | label or group    | Department, State |
| Discrete    | count             | Items purchased   |
| Continuous  | measurement       | Revenue, Weight   |

---

## Categorical

Places an observation into a **group**. Text *or* numbers.

`WV` `PA` `OH` · `Hardware` `Software` · `Yes` `No` · Segment `1` `2` `3`

A number used as a label is still categorical:
ZIP Code, Customer ID, Employee ID.

---

## Discrete

A **count**. Whole numbers, with nothing in between.

- Items in an order: 3
- Employees in a department: 12
- Website visits: 418

You can have 2 orders or 3 orders. Never 2.5.

---

## Continuous

A **measurement**. Any value within a range.

- Revenue: $23,287.41
- Product weight: 87.2345 lbs
- Delivery time: 3.6 days

Precision depends on how it was measured.

Money is counted in cents, but we treat it as continuous.

---

## Measurement Scale

Determines which comparisons and calculations are *meaningful*.

| Scale    | Order? | Equal gaps? | True zero? | Example         |
| -------- | ------ | ----------- | ---------- | --------------- |
| Nominal  | No     | No          | No         | State, Dept     |
| Ordinal  | Yes    | No          | No         | Low/Med/High    |
| Interval | Yes    | Yes         | No         | Temperature °F  |
| Ratio    | Yes    | Yes         | Yes        | Revenue, Weight |

---

## Nominal

Categories with no inherent order.

`WV` `PA` `OH` `CA`

Sorting them alphabetically is a convenience, not a meaning.
There is no "more" or "less."

---

## Ordinal

Ordered categories, but the distance between them is unknown or unequal.

`Low` → `Medium` → `High`

⭐ → ⭐⭐ → ⭐⭐⭐ → ⭐⭐⭐⭐ → ⭐⭐⭐⭐⭐

The gap from 1★ to 2★ is not necessarily the gap from 4★ to 5★.

---

## Interval

Equal distances, but **zero is arbitrary**.

60°F − 50°F = 10°F  ✅ meaningful

60°F ÷ 30°F = "twice as hot"  ❌ meaningless

0°F does not mean "no temperature."

---

## Ratio

Equal distances **and** a true zero.

$200 is meaningfully twice $100.

$0 in revenue means no revenue.

Ratios, growth rates, and percentages all work.

---

## Kinds and Scales Together

| Kind        | Possible scales     |
| ----------- | ------------------- |
| Categorical | Nominal or ordinal  |
| Discrete    | Almost always ratio |
| Continuous  | Interval or ratio   |

A count of zero means *none*, so counts have a true zero.

---

## Coding

How the same real-world category gets written down.

| Meant to be   | Actually appears as               |
| ------------- | --------------------------------- |
| Male          | `Male`, `M`, `male`               |
| West Virginia | `West Virginia`, `WV`, `W.Va.`    |
| Yes           | `Yes`, `Y`, `1`, `True`           |
| Missing       | `Not Available`, `N/A`, `Unknown` |

Same meaning to a human. **Different groups** to the software.

Tip: list every distinct value with its count. Coding problems jump out.

---

## Data Dictionary

A *data dictionary* (codebook) documents what each field and each coded
value means.

| Field   | Description              | Type    | Allowed values                 |
| ------- | ------------------------ | ------- | ------------------------------ |
| status  | Current account status   | Integer | 1 = active, 0 = closed, 9 = under review |
| revenue | Order revenue, USD, pre-tax | Decimal | 0 or greater                |

Without it, you are guessing. Guessing is how silent errors start.

---

## Identify the Concept

The next slides give a situation.

Name which **field-level concept** it illustrates:

*storage type · categorical · discrete · continuous ·
nominal · ordinal · interval · ratio · coding · data dictionary*

---

## Questions 1-3

**Q1.** An HR export stores Employee IDs as `00417`, `00418`, `00419`. When opened in Excel they become `417`, `418`, `419`.

*Storage Type: The IDs must be stored as **text**, not integer, to preserve leading zeros. Same trap as ZIP Codes: it looks numeric, but no arithmetic is ever performed on it.*
<!-- .element: class="fragment" -->

**Q2.** A loan file rates each borrower as `Low`, `Moderate`, `High`, or `Severe`.

*Categorical, Ordinal: The categories have a clear order, but we cannot claim the distance from Low to Moderate equals the distance from High to Severe. Median is defensible. Mean is questionable.*
<!-- .element: class="fragment" -->

**Q3.** A help desk file records the number of support tickets each customer opened this year: `0`, `1`, `2`, `7`.

*Discrete, Ratio: Each value is a count. There is no such thing as 2.5 tickets. Zero means no tickets, so 4 tickets is meaningfully twice 2.*
<!-- .element: class="fragment" -->

---

## Questions 4-6

**Q4.** A survey field contains `Y`, `Yes`, `1`, `TRUE`, and `yes`.

*Coding: Five different ways to say the same thing. A bar chart of this field produces five bars where there should be one.*
<!-- .element: class="fragment" -->

**Q5.** A campus sensor records building temperature in °C. An analyst reports that the atrium at 24°C is "twice as warm" as the lobby at 12°C.

*Interval: Celsius has equal intervals but no true zero, so ratios are meaningless. The difference (12 degrees) is fine. The ratio is not.*
<!-- .element: class="fragment" -->

**Q6.** A courier records delivery time in hours to two decimal places: `26.75`, `31.20`, `18.05`.

*Continuous, Ratio: A measurement that can take any value within a range. Zero hours is a true zero, so 30 hours really is twice 15 hours.*
<!-- .element: class="fragment" -->

---

## Questions 7-8

**Q7.** A file's `StatusCode` field contains `1`, `2`, and `9`. No one on the team knows what `9` means.

*Data Dictionary: Without the codebook, you cannot tell whether code 9 rows should be kept, filtered, or treated as missing. Find the documentation before charting.*
<!-- .element: class="fragment" -->

**Q8.** A customer table stores `Segment` as `1`, `2`, or `3`. A report shows "Average segment: 1.8."

*Categorical: The numbers are labels, not quantities. An average segment is meaningless. Count the customers in each segment instead.*
<!-- .element: class="fragment" -->

---

# Part 2

## Check Values for Problems

---

## Missing Values

The value is not available. It hides in many costumes:

`NULL` · `NaN` · empty cell · `""` · `"N/A"` · `"Unknown"` · `-999`

A placeholder such as `-999` is the most dangerous. Software treats it
as a real number.

---

## Missing Values: Why It Matters

The *reason* changes the fix:

- Not collected
- Unknown
- Does not apply to this row
- Not yet entered
- Lost in processing
- Suppressed for privacy
- Respondent declined

**Diagnose before you delete or replace.**

---

## Invalid Values

Violates a known business or logical rule.

| Value                          | Rule broken           |
| ------------------------------ | --------------------- |
| Employee age `150`             | Human lifespan        |
| Quantity sold `-2`             | Non-negative quantity (unless it is a return) |
| Ship date before order date    | Sequence of events    |
| State code `XX`                | Domain of valid codes |
| Percent complete `140`         | Range 0–100           |

Some rules check **one field**. Others compare **two fields** in the same row.

---

## Outlier Values

Far from most other observations — but **not automatically wrong**.

| Observation                | Typical    |
| -------------------------- | ---------- |
| Purchase of $1,000,000     | Under $500 |
| Delivery in 30 days        | 3 days     |
| 120 hours worked in a week | 40 hours   |

---

## Outliers: What Might Cause It

Data-entry error · measurement error · a valid unusual event · fraud ·
a new customer segment · a seasonal spike · a broken business process ·
two different populations mixed together

In business analytics the outlier is often the **most important record
in the file**. Never delete it reflexively.

---

## Finding Outliers

- Sort the values
- Check min and max
- Histogram
- Box plot
- Interquartile range
- Compare to domain limits
- Compare **within relevant groups**

A $100,000 sale is an outlier for a retail customer and routine for a
wholesale customer.

---

## Identify the Concept

Name which **data-quality concept** applies:

*missing · invalid · outlier · none of these*

---

## Questions 9-11

**Q9.** A shipping table shows an order placed `2026-03-15` and shipped `2026-03-01`.

*Invalid: The ship date precedes the order date. This breaks a logical rule between two fields, no matter how plausible each date looks alone.*
<!-- .element: class="fragment" -->

**Q10.** In a customer table, the `Age` field contains `-999` for 40 rows.

*Missing: `-999` is a placeholder, not a value. If you average this column, every one of those rows drags the mean down enormously. Invalid is a defensible second answer — the key point is that it is not a real age.*
<!-- .element: class="fragment" -->

**Q11.** A nonprofit's donation file has a median gift of $75 and one gift of $2.4 million.

*Outlier: Investigate. It could be a keying error, or it could be the single most important donor in the file. Do not drop it. Report the median alongside the mean.*
<!-- .element: class="fragment" -->

---

## Questions 12-14

**Q12.** A project tracker's `PercentComplete` field contains `140`.

*Invalid: The field has a defined range of 0–100. A rule is broken. Possibly a manager's optimism, possibly a formula that double-counted.*
<!-- .element: class="fragment" -->

**Q13.** In an employee table, `Spouse Name` is blank for every unmarried employee.

*Missing, because the field does not apply. This is not an error. Do not delete these rows or fill in a value.*
<!-- .element: class="fragment" -->

**Q14.** Most sales reps sell $40,000–$60,000 a month. One rep sells $480,000, and she manages the company's largest wholesale account.

*Outlier, but a valid one. Compared to all reps it is extreme. Compared to other wholesale account managers it may be normal. Compare within relevant groups.*
<!-- .element: class="fragment" -->

---

# Putting It Together

---

## Application 1 — Order Extract

Each row is one order.

| Order | Store ZIP | Segment | State      | Qty |   Revenue | Status |
| ----- | --------- | ------- | ---------- | --: | --------: | ------ |
| 5001  | 07102     | 2       | NJ         |   3 |     44.85 | Paid   |
| 5002  | 7102      | 2       | New Jersey |   1 |     14.95 | paid   |
| 5003  | 02139     | 3       | MA         |  -1 |    -14.95 | Paid   |
| 5004  | 02139     | 1       | MA         |   2 |    $29.90 |        |
| 5005  | 02139     | 1       | MA         |   2 | 29,900.00 | Paid   |

**How many problems can you name?**

--

### Eight Problems

| Order | Store ZIP | Segment | State      | Qty |   Revenue | Status |
| ----- | --------- | ------- | ---------- | --: | --------: | ------ |
| 5001  | 07102     | 2       | NJ         |   3 |     44.85 | Paid   |
| 5002  | 7102      | 2       | New Jersey |   1 |     14.95 | paid   |
| 5003  | 02139     | 3       | MA         |  -1 |    -14.95 | Paid   |
| 5004  | 02139     | 1       | MA         |   2 |    $29.90 |        |
| 5005  | 02139     | 1       | MA         |   2 | 29,900.00 | Paid   |

1. `7102` lost its leading zero — **storage type**
2. `NJ` vs. `New Jersey` — inconsistent **coding**
3. `Paid` vs. `paid` — inconsistent **coding**
4. `Segment` is **categorical**. Never sum or average it.
5. `Order` is **categorical** too. Count it, never sum it.
6. Qty `-1` — **invalid**, or a return? The **data dictionary** decides.
7. `$29.90` — text in a numeric column — **storage type**
8. Blank status on 5004 — **missing**, investigate

And: `29,900.00` for two items is an **outlier**. Error or bulk order?

---

## Application 2 — County Program File

| FIPS  | County     | Program  | Awards | Amount   |
| ----- | ---------- | -------- | -----: | -------- |
| 54061 | Monongalia | SNAP     |  1,204 | $482,100 |
| 54061 | Monongalia | S.N.A.P. |     96 | $38,400  |
| 54039 | Kanawha    | SNAP     |  2,310 | $915,300 |
| 54049 | Marion     | SNAP     |   -999 | $0       |
| 1001  | Autauga    | SNAP     |    512 | $204,800 |

**What is wrong here?**

--

### A — County Program File

| FIPS  | County     | Program  | Awards | Amount   |
| ----- | ---------- | -------- | -----: | -------- |
| 54061 | Monongalia | SNAP     |  1,204 | $482,100 |
| 54061 | Monongalia | S.N.A.P. |     96 | $38,400  |
| 54039 | Kanawha    | SNAP     |  2,310 | $915,300 |
| 54049 | Marion     | SNAP     |   -999 | $0       |
| 1001  | Autauga    | SNAP     |    512 | $204,800 |

- **Coding**: `SNAP` and `S.N.A.P.` split one program into two bars.
- **Storage type**: `Amount` holds `$` and commas, so it is **text**. It will not sum until it is converted.
- **Storage type**: FIPS is a categorical label. Stored as an integer, Alabama's `01001` became `1001`.
- **Missing**: `-999` is a placeholder, not a count. The `$0` beside it is suspicious too.
- **Kinds**: `Awards` is discrete (a count). `Amount` is continuous. `FIPS`, `County`, and `Program` are categorical.

---

## Application 3 — Distressed Communities

From the `dci_counties` sheet in the sample file (3,136 counties).

| County ID | County | County Type | MSA | Total Population | 2019-2023 Distress Score | StateFIP | Quintile |
| --------- | ------ | ----------- | --- | ---------------: | -----------------------: | -------- | -------- |
| 01001 | Autauga County, Alabama | Small town | Montgomery, AL Metro Area | 59285 | 18.947368421052602 | 01 | Quintile 1 |
| 06037 | Los Angeles County, California | Large urban | Los Angeles-Long Beach-Anaheim, CA Metro Area | 9848406 | 44.2424242424242 | 06 | Quintile 3 |
| 31005 | Arthur County, Nebraska | Rural | | 540 | 51.993620414673003 | 31 | Quintile 3 |
| 54047 | McDowell County, West Virginia | Rural | | 18413 | 94.800637958532704 | 54 | Quintile 5 |
| 54061 | Monongalia County, West Virginia | Small urban | Morgantown, WV Metro Area | 106520 | 16.299840510366799 | 54 | Quintile 1 |

**Storage? Kind? Scale? Missing? Outliers?**

--

### A — Distressed Communities

- **Storage type**: `County ID` and `StateFIP` must be **text**. Every Alabama county starts with `01`.
- **Categorical**: `County ID`, `County`, `County Type`, `MSA`, `StateFIP`, `Quintile`. `Quintile` is ordinal. `County Type` is arguably ordinal, though `Suburban` does not fit neatly in the order.
- **Discrete**: `Total Population` is a count, on a ratio scale.
- **Continuous**: `Distress Score` runs from 0 to 100. Treat it as interval: 0 is the least distressed county, not "no distress," so 80 is not twice as distressed as 40.
- **Missing**: `MSA` is blank for 1,951 counties. Those counties are not in a metro area, so the field **does not apply**. Not an error.

--

### A — Distressed Communities (cont.)

- **Data dictionary**: the codebook names five quintiles (prosperous → distressed), but the data stores `Quintile 1`–`Quintile 5`. Quintile 1 holds scores 0–20, so it must be *prosperous*. The codebook never says so directly — confirm with the source.
- **Outliers**: populations of 540 and 9.8 million are extreme but **valid**. Do not remove them.

---

## Summary

Before any chart, for every field:

- **Storage** → text, number, date? Leading zeros? Symbols?
- **Kind** → categorical, discrete, or continuous
- **Scale** → nominal, ordinal, interval, ratio
- **Codes** → consistent? documented?
- **Values** → missing, invalid, outlier

Next module (dv20): the table as a whole. Then dv21: which aggregations are meaningful.
