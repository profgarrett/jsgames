
# Understand Table Structure

### dv20 — Rows, Keys, and Layout

Nathan Garrett, PhD CPA

*Department of Accounting and Information Systems, WVU*

Note: Arrow keys or space to advance. Down arrow reveals answers on question slides.

---

## Why This Module Exists

Structure errors are **silent** too.

The computer will happily add a state total to its own counties, count
one customer's 12 purchases as 12 customers, and read a title row as
column names.

It will never warn you.

---

## Four Questions To Ask About Every Table

1. What does **each row** represent? (unit of observation)
2. What **identifies** a row? (keys)
3. How are the rows **organized**? (repetition, roll-up, width)
4. Does any row **repeat**? (duplicates)

---

# Part 1

## Rows and Keys

---

## Unit of Observation

What one row represents. Also called the **grain**.

Finish the sentence: *"Each row is one ____."*

| Table               | Each row is one...          |
| ------------------- | --------------------------- |
| Customer list       | Customer                    |
| Orders              | Order                       |
| Order line items    | Product on one order        |
| Monthly store sales | Store in one month          |
| Sensor readings     | Sensor at one point in time |

---

## Why the Grain Matters

The unit of observation tells you:

- What a **row count** actually counts
- Which fields should be **unique**
- What counts as a **duplicate**
- Which **aggregations** give a correct answer (dv21)

Find it: read the data dictionary, look for a key, check whether any
combination of fields repeats.

---

## Keys

A key distinguishes one record from another. Text or numeric — but always
**categorical**. Count keys. Never add them.

**Primary key** — uniquely identifies a row *in this table*.

**Composite key** — two or more fields combined.

---

## Keys Illustrated

**Orders table**

| OrderID (PK) | CustomerID | Amount |
| ------------ | ---------- | -----: |
| 1001         | C204            | 125.00 |
| 1002         | C318            |  80.00 |

**Store-day sales** — neither field alone is unique

| StoreNum | Date       | Sales |
| -------- | ---------- | ----: |
| 14       | 2026-07-01 |  2100 |
| 14       | 2026-07-02 |  1875 |
| 22       | 2026-07-01 |  3050 |

`StoreNum + Date` = composite key. Each row is one store on one day.

---

## Identify the Concept

The next slides give a situation.

Name which **row or key concept** it illustrates:

*unit of observation · primary key · composite key*

---

## Questions 1-2

**Q1.** A point-of-sale table has `ReceiptID`, `LineNumber`, `SKU`, and `Qty`. A receipt with three products has three rows.

*Unit of Observation: Each row is one product line on one receipt — not one receipt, and not one customer. `ReceiptID + LineNumber` is the composite key.*
<!-- .element: class="fragment" -->

**Q2.** A daily inventory table repeats each SKU and repeats each warehouse. Only `SKU + Warehouse + Date` together identify one row.

*Composite Key: No single field is unique. Three fields combine to form the key. This also tells you the unit of observation: one SKU, in one warehouse, on one day.*
<!-- .element: class="fragment" -->

---

# Part 2

## How Rows Are Organized

---

## Cross-Sectional

Multiple entities, **one point in time**. One row per entity.

| Student | Average GPA | Class Level |
| ------- | ----------- | ----------- |
| Bob     | 4.0         | Senior      |
| Sarah   | 3.5         | Junior      |
| Tim     | 2.5         | Freshman    |

A snapshot.

---

## Longitudinal

Repeated observations. An entity appears **many times**.

| Student | Average GPA | Class Level |
| ------- | ----------- | ----------- |
| Bob     | 4.0         | Senior      |
| Bob     | 3.0         | Junior      |
| Sarah   | 3.5         | Junior      |
| Sarah   | 3.0         | Sophomore   |
| Tim     | 2.5         | Freshman    |

A history. Five rows, but only **three** students.

---

## Transaction Data

One row per business event.

| Transaction ID | Customer ID | Date       | Amount |
| -------------- | ----------- | ---------- | -----: |
| T1001          | C204        | 2026-07-01 | 125.00 |
| T1002          | C318        | 2026-07-01 |  80.00 |
| T1003          | C204        | 2026-07-03 | 210.00 |

C204 appearing twice is **expected**, not an error.

---

## Rows Are Not Entities

In longitudinal and transaction data:

`COUNT(rows)` → number of observations or events

`DISTINCT COUNT(key)` → number of students, customers, stores

---

## Roll-Up Data

Detail rows and summary rows **in the same table**.

| Location      | Month    | Sales |
| ------------- | -------- | ----: |
| New York City | January  |  1000 |
| New York City | February |  1200 |
| New York City | Total    |  2200 |
| Los Angeles   | January  |   800 |
| Los Angeles   | February |   900 |
| Los Angeles   | Total    |  1700 |

True total: **3,900**. Sum of every row: **7,800**.

---

## Spotting Summary Rows

Very common in government data. Look for:

- Labels such as `Total`, `Subtotal`, `All`
- Geographic aggregation codes (state row mixed with county rows)
- Classification-level fields (industry vs. sub-industry)
- Blank key values
- A flag supplied by the data source

Filter them out, or move them to their own table.

---

## Non-Data Rows

Downloaded files often carry extra rows:

- A title
- A source note or URL
- Blank spacer rows
- Footnotes at the bottom

Above the header, the software may read the **title** as the column names.

The first row should hold the column names. Every row after it should be
one observation.

---

## Wide Data

One variable spread across **several columns**.

| Student | Math | English | History |
| ------- | ---: | ------: | ------: |
| Alice   |   95 |      88 |      92 |
| Bob     |   87 |      91 |      85 |

Readable for humans. Awkward for charts — "Subject" is hiding in the
column headers.

Warning sign: column headers that are **values** — years, months, products.

---

## Long Data

Categories in one column, measurements in another.

| Student | Subject | Score |
| ------- | ------- | ----: |
| Alice   | Math    |    95 |
| Alice   | English |    88 |
| Alice   | History |    92 |
| Bob     | Math    |    87 |
| Bob     | English |    91 |
| Bob     | History |    85 |

Now `Subject` is a field you can put on an axis or use for color.
Reshaping wide → long is called **unpivoting**.

---

## Identify the Concept

Name which **table-level concept** applies:

*cross-sectional · longitudinal · transaction · roll-up · non-data rows · wide · long*

---

## Questions 3-5

**Q3.** An HR file lists every current employee with their salary as of December 31, 2026. Each employee appears exactly once.

*Cross-Sectional: One row per entity, one point in time. A snapshot. Row count = employee count.*
<!-- .element: class="fragment" -->

**Q4.** A utility file records one meter reading per customer per month for three years.

*Longitudinal: Each customer appears 36 times. Counting rows counts readings, not customers. Use a **distinct count** of customer ID.*
<!-- .element: class="fragment" -->

**Q5.** A downloaded BLS file lists employment for each county, and after every group of counties there is a row for the state.

*Roll-Up: The state rows are summaries of the county rows above them. Filter them out, or you double every number in the chart.*
<!-- .element: class="fragment" -->

---

## Questions 6-9

**Q6.** A spreadsheet has columns: `Region`, `FY2023`, `FY2024`, `FY2025`, `FY2026`.

*Wide: The variable "fiscal year" is spread across four columns. To chart revenue over time you must unpivot it to `Region | Year | Revenue`.*
<!-- .element: class="fragment" -->

**Q7.** A point-of-sale export has one row for every item scanned, with a receipt number, timestamp, SKU, and price.

*Transaction: One row per business event. The unit of observation is the *line item*, not the customer and not the receipt.*
<!-- .element: class="fragment" -->

**Q8.** A file has columns `Store`, `Quarter`, `Sales` — with four rows per store.

*Long: Quarter is a value in a column, not a set of columns. Chart-ready.*
<!-- .element: class="fragment" -->

**Q9.** A government spreadsheet opens with "Table 4. Employment by County, 2025" in row 1 and the column names in row 3.

*Non-Data Rows: The title and blank row must be removed so that the column names are in the first row.*
<!-- .element: class="fragment" -->

---

# Part 3

## Repeated Rows

---

## Duplicate Records

The same observation appears more than once. Consequences:

- Revenue overstated
- Customers counted twice
- Inventory inflated
- Some survey respondents weighted double
- Models over-fit to repeated rows

**But**: a repeated value is not a duplicate. Judge it against the
unit of observation — two rows with the same **primary key**.

---

## Exact vs. Conflicting Duplicates

| Invoice | Customer | Amount |
| ------- | -------- | -----: |
| 1002    | C102     | 125.00 |
| 1002    | C102     | 125.00 |
| 1007    | C215     |  90.00 |
| 1007    | C215     | 190.00 |

**Exact** (1002): every field repeats. Likely a double entry. Confirm, then
keep one.

**Conflicting** (1007): same key, different values. Which one is right?
**Investigate.**

---

## Identify the Concept

Name which concept applies:

*exact duplicate · conflicting duplicate · expected repetition*

---

## Questions 10-12

**Q10.** Invoice `1002` appears twice: same customer, same date, same amount, same everything.

*Exact Duplicate: The invoice number should be a primary key, so it must appear once. Check whether it is a true double entry or a legitimate second invoice that was mis-numbered.*
<!-- .element: class="fragment" -->

**Q11.** Customer `C204` appears 12 times in a transaction table.

*Expected Repetition: The unit of observation is the *transaction*, not the customer. C204 bought 12 times. Duplicates are only duplicates relative to the unit of observation.*
<!-- .element: class="fragment" -->

**Q12.** An employee table has two rows for `EmployeeID` `E-112`. One lists the department as Sales, and the other lists Marketing.

*Conflicting Duplicate: `EmployeeID` should be the primary key, but the two rows disagree. Deleting either one could keep the wrong department. Investigate before removing anything.*
<!-- .element: class="fragment" -->

---

# Putting It Together

---

## Application 1 — Invoice Extract

| Invoice | Customer | State         | Quantity | Revenue | Status |
| ------- | -------- | ------------- | -------: | ------: | ------ |
| 1001    | C101     | WV            |        2 |  200.00 | Paid   |
| 1002    | C102     | West Virginia |        1 |  125.00 | paid   |
| 1002    | C102     | West Virginia |        1 |  125.00 | paid   |
| 1003    | C103     | PA            |       -2 |  250.00 | NULL   |
| Total   |          |               |        2 |  700.00 |        |

**How many problems can you name? Which are table-level?**

--

### Table-Level and Value-Level Problems

| Invoice | Customer | State         | Quantity | Revenue | Status |
| ------- | -------- | ------------- | -------: | ------: | ------ |
| 1001    | C101     | WV            |        2 |  200.00 | Paid   |
| 1002    | C102     | West Virginia |        1 |  125.00 | paid   |
| 1002    | C102     | West Virginia |        1 |  125.00 | paid   |
| 1003    | C103     | PA            |       -2 |  250.00 | NULL   |
| Total   |          |               |        2 |  700.00 |        |

**Table-level (dv20)**

1. Invoice `1002` is an exact **duplicate** of the primary key
2. The `Total` row is a **roll-up** record
3. Summing Revenue **double-counts** to 1,400
4. The `Total` row forces text into the `Invoice` **key** field — and the total itself includes the duplicate

**Value-level (dv10)**

5. `WV` vs. `West Virginia`, `Paid` vs. `paid` — **coding**
6. Quantity `-2` — **invalid**, or a return
7. `NULL` status on 1003 — **missing**, investigate

---

## Application 2 — Advising Report

| Student       | AdvisorID | Fall2025 | Spring2026 | Fall2026 |
| ------------- | --------- | -------: | ---------: | -------: |
| Alice         | A17       |     3.40 |       3.60 |     3.70 |
| Bob           | A17       |     2.90 |            |     4.50 |
| Chen          | A22       |     3.80 |       3.90 |     3.90 |
| Class Average |           |     3.37 |       3.75 |     4.03 |

**What is wrong here?**

--

### A — Advising Report

| Student       | AdvisorID | Fall2025 | Spring2026 | Fall2026 |
| ------------- | --------- | -------: | ---------: | -------: |
| Alice         | A17       |     3.40 |       3.60 |     3.70 |
| Bob           | A17       |     2.90 |            |     4.50 |
| Chen          | A22       |     3.80 |       3.90 |     3.90 |
| Class Average |           |     3.37 |       3.75 |     4.03 |

- **Wide data**: the variable "term" is spread across three columns. Unpivot to `Student | Term | GPA` before charting.
- **Roll-up**: `Class Average` is a summary row, and it forces the text `Class Average` into the Student key field.
- **Unit of observation**: after unpivoting, each row is one student in one term. `Student + Term` is the composite key.
- **Value-level (dv10)**: Bob's `4.50` is **invalid** on a 0–4.0 scale, and it drags the Fall 2026 average above 4.0. His blank Spring GPA is **missing** — so the Spring average silently used n = 2.

---

## Application 3 — Facility Sensors

| SensorID | Timestamp        | TempF | StatusCode |
| -------- | ---------------- | ----: | ---------- |
| S-04     | 2026-07-14 08:00 |  71.2 | 1          |
| S-04     | 2026-07-14 09:00 |  72.0 | 1          |
| S-04     | 2026-07-14 09:00 |  72.0 | 1          |
| S-11     | 2026-07-14 08:00 |  70.8 | 9          |
| S-11     | 2026-07-14 09:00 | 214.0 | 1          |

**What is wrong here?**

--

### A — Facility Sensors

| SensorID | Timestamp        | TempF | StatusCode |
| -------- | ---------------- | ----: | ---------- |
| S-04     | 2026-07-14 08:00 |  71.2 | 1          |
| S-04     | 2026-07-14 09:00 |  72.0 | 1          |
| S-04     | 2026-07-14 09:00 |  72.0 | 1          |
| S-11     | 2026-07-14 08:00 |  70.8 | 9          |
| S-11     | 2026-07-14 09:00 | 214.0 | 1          |

- **Longitudinal**: each sensor appears repeatedly. Row count ≠ sensor count.
- **Composite key**: `SensorID + Timestamp` identifies a row. Each row is one sensor at one time.
- **Duplicate**: S-04 at 09:00 appears twice — a real duplicate, because it violates that composite key.
- **Value-level (dv10)**: `214.0` is an **outlier** to investigate. `StatusCode` 9 needs the **data dictionary**. TempF is **interval**, so no "twice as warm."

---

## Application 4 — State Income

From the `State Income` sheet in the sample file. Rows 1–2 of the sheet:

*Real Median Household Income by State, Annual*

*https://fred.stlouisfed.org/release/tables?rid=249...*

Row 3 onward:

| State Name        | 2024  | 2023   | 2022  | State_FIP |
| ----------------- | ----: | -----: | ----: | --------- |
| The United States | 83730 | 82690  | 79500 | 00        |
| Alabama           | 65560 | 62230  | 63870 | 01        |
| Alaska            | 91260 | 100700 | 95670 | 02        |
| ...               |       |        |       |           |
| West Virginia     | 63150 | 61970  | 55920 | 54        |

**Grain? Keys? Rows to remove? Layout?**

--

### A — State Income

- **Non-data rows**: the title and source URL sit above the header row. Remove them.
- **Roll-up**: `The United States` (`00`) is a summary row mixed in with the states.
- **52 rows, not 50**: the U.S. row, plus the District of Columbia.
- **Wide**: "year" is spread across three columns. Unpivot to `State | Year | Income`.
- **Grain and keys**: after cleanup, each row is one state (`State_FIP` is the primary key). After unpivoting, one state in one year (`State_FIP + Year`).


---

## Summary

Before any chart, for every table:

- **Grain** → "Each row is one ____."
- **Keys** → primary or composite?
- **Repetition** → cross-sectional, longitudinal, transaction
- **Roll-up** → summary rows and non-data rows removed?
- **Width** → wide or long?
- **Repeats** → duplicates (exact or conflicting), or expected repetition?

Next module (dv21): summarizing rows and joining tables.
