
# Aggregation and Joins

### dv21 — Summarizing Rows and Combining Tables

Nathan Garrett, PhD CPA

*Department of Accounting and Information Systems, WVU*

Note: Arrow keys or space to advance. Down arrow reveals answers on question slides.

---

## Why This Module Exists

Summaries and joins fail **silently** too.

The computer will happily average a ZIP Code, add up twelve months of
the same inventory, and repeat one shipping charge on every line item.

It will never warn you.

---

## Three Questions To Ask Before Every Summary

1. What **math** fits this field? (aggregation)
2. Does the table's **structure** change the answer? (roll-ups, snapshots, averages of averages)
3. What happens when I **join** tables? (foreign keys, orphans, mixed grain)

---

# Part 1

## Choose an Aggregation

---

## Aggregation

Combining many values into a summary:

sum · count · distinct count · mean · median · min · max

The right choice depends on the field's **meaning** (its kind and scale
from dv10), not its storage type.

---

## Aggregation by Kind and Scale

| Kind                   | Scale    | Meaningful                         |
| ---------------------- | -------- | ---------------------------------- |
| Categorical            | Nominal  | Count, distinct count, percentage  |
| Categorical            | Ordinal  | Count, percentage, median, min, max |
| Discrete or continuous | Interval | Mean, median, min, max             |
| Discrete or continuous | Ratio    | Sum, mean, median, min, max        |

---

## Aggregation by Field

| Field               | Appropriate                          |
| ------------------- | ------------------------------------ |
| Revenue             | Sum, mean, median                    |
| Quantity sold       | Sum, mean                            |
| Temperature (°F)    | Mean, median, min, max               |
| Customer ID         | Count or distinct count              |
| Product category    | Count or percentage                  |
| Satisfaction rating | Count, percentage, median, sometimes mean |
| ZIP Code            | Count or distinct count              |

---

## The Aggregation Rule

> A numeric storage type does not make summing or averaging appropriate.

An average ZIP Code is a number. It is also nonsense.

Even for ratio fields, ask whether the total *means* something.
Total revenue: yes. Total age of every employee: no.

---

## Mean, Median, and Outliers

Five purchases: $20 · $25 · $30 · $35 · $1,000,000

| Summary | Value    |
| ------- | -------: |
| Median  | $30      |
| Mean    | $200,022 |

The mean describes **none** of these customers.

When a field has outliers, report the median, or both.

---

## Identify the Concept

Is the aggregation **appropriate** or **wrong** for the field?

---

## Questions 1-4

**Q1.** A dashboard shows "Average ZIP Code: 41,208" for the customer base.

*Wrong: ZIP Code is a **categorical, nominal** label that happens to be numeric. Use a count, or a distinct count of ZIP Codes served.*
<!-- .element: class="fragment" -->

**Q2.** An analyst reports the **median** star rating for each product, plus the count of reviews.

*Appropriate: Ratings are ordinal. Median and counts respect the order without assuming equal spacing between stars. Reporting the count prevents a 5.0 built on one review.*
<!-- .element: class="fragment" -->

**Q3.** Facilities reports the average daily temperature (°F) in a warehouse.

*Appropriate: Temperature is interval. Means and differences are fine. Only ratios ("twice as hot") are off limits.*
<!-- .element: class="fragment" -->

**Q4.** An HR report shows "Total age of the accounting department: 412 years."

*Wrong: Age is ratio, so a sum can be calculated — but the total means nothing. Report the mean or median age instead.*
<!-- .element: class="fragment" -->

---

# Part 2

## Aggregating Across Rows

---

## Aggregating Across Rows

Right aggregation for the field? Good.

But even the right aggregation fails on the wrong structure.

1. Summing roll-up rows (dv20)
2. Counting rows instead of entities — use a **distinct count**
3. Summing snapshots
4. Averaging averages

---

## Snapshots Do Not Add Up

| SKU  | Month    | On Hand |
| ---- | -------- | ------: |
| A-17 | January  |      40 |
| A-17 | February |      35 |
| A-17 | March    |      42 |

Sum: **117** units. But there were never more than 42.

Use the latest value (42) or the average (39).

Also: account balances, headcount, enrollment.

---

## Averaging Averages

| Section | Students | Average Score |
| ------- | -------: | ------------: |
| A       |       10 |            90 |
| B       |       40 |            70 |

Average of averages: **80**

True average: (10 × 90 + 40 × 70) ÷ 50 = **74**

Weight by the number of observations, or go back to the detail data.
Medians cannot be combined at all.

---

## Identify the Concept

Is the aggregation **appropriate** or **wrong** for the table's structure?

---

## Questions 5-7

**Q5.** A team sums the `InventoryOnHand` column across 12 monthly snapshot rows for the same SKU.

*Wrong Aggregation: Each row is a snapshot of the *same* inventory, not a new quantity. Summing counts the same units twelve times. Use the latest value, or an average across periods.*
<!-- .element: class="fragment" -->

**Q6.** A regional manager reports the average of each store's average sale. One store had 50 sales last month. Another had 5,000.

*Wrong Aggregation: An average of averages gives the small store the same weight as the large one. Weight each store by its number of sales, or average the detail rows.*
<!-- .element: class="fragment" -->

**Q7.** A finance team sums the `Revenue` column of a transaction table to get annual revenue.

*Appropriate Aggregation: Revenue is ratio-scaled and each row is a distinct event, so sum is correct. Only caveat: confirm there are no roll-up rows or duplicates hiding in the table.*
<!-- .element: class="fragment" -->

---

# Part 3

## Joining Tables

---

## Foreign Keys and Joins

A **foreign key** identifies a row *in another table*.

| OrderID (PK) | CustomerID (FK) | Amount |
| ------------ | --------------- | -----: |
| 1001         | C204            | 125.00 |
| 1002         | C318            |  80.00 |

| CustomerID (PK) | Name      |
| --------------- | --------- |
| C204            | Bob Jones |
| C318            | Sarah Lee |

A **join** matches the foreign key to the other table's primary key —
here, adding each customer's name to their orders.

---

## Orphaned Records

**Orders**

| OrderID | CustomerID | Amount |
| ------- | ---------- | -----: |
| 1001    | C204       | 125.00 |
| 1002    | C318       |  80.00 |
| 1003    | C999       |  60.00 |

**Customers**

| CustomerID | Name      |
| ---------- | --------- |
| C204       | Bob Jones |
| C318       | Sarah Lee |

`C999` points to nothing. A typo? A deleted customer? Tables pulled on
different days?

---

## Mixed Grain

One $10 shipping charge per **order**, copied onto every **line item**.

| Order | Line | SKU  | Shipping |
| ----- | ---: | ---- | -------: |
| 5001  |    1 | A-17 |    10.00 |
| 5001  |    2 | B-22 |    10.00 |
| 5001  |    3 | C-09 |    10.00 |

Sum of shipping: **$30**. The customer paid **$10**.

Know each table's grain *before* you join them.

---

## Identify the Concept

Name which **join concept** applies:

*foreign key · orphaned record · mixed grain*

---

## Questions 8-10

**Q8.** An `Order` table has a `CustomerID` column. Every value in it also appears in the `Customer` table's ID column.

*Foreign Key: `CustomerID` is the **primary key** in the Customer table and a foreign key in the Order table.*
<!-- .element: class="fragment" -->

**Q9.** A sales table includes product code `P-778`, but the Product table has no such product.

*Orphaned Record: The foreign key points to nothing. The sale will drop out or show up as a blank category when the tables are combined.*
<!-- .element: class="fragment" -->

**Q10.** An analyst joins a Customer table (one row per customer, with a `CreditLimit` field) to an Orders table, then sums `CreditLimit` to report total credit extended.

*Mixed Grain: `CreditLimit` belongs to the customer, but the joined table has one row per order. A customer with 20 orders has their limit counted 20 times. Sum it in the Customer table instead.*
<!-- .element: class="fragment" -->

---

# Putting It Together

---

## Application — State Income and Counties

From the dv20 sample file. The `State Income` sheet, after removing the title rows:

| State Name        | 2024  | 2023   | 2022  | State_FIP |
| ----------------- | ----: | -----: | ----: | --------- |
| The United States | 83730 | 82690  | 79500 | 00        |
| Alabama           | 65560 | 62230  | 63870 | 01        |
| Alaska            | 91260 | 100700 | 95670 | 02        |
| ...               |       |        |       |           |
| West Virginia     | 63150 | 61970  | 55920 | 54        |

The `dci_counties` sheet has one row per county, with `County ID`, `Total Population`, `2019-2023 Distress Score`, `County Type`, and `StateFIP`.

**Aggregations? Foreign key? Orphans? Grain?**

--

### A — Aggregating `dci_counties`

- **Field aggregations**: sum, mean, or median `Total Population`. Mean or median `Distress Score` (never sum). Count `County Type`. Distinct count `County ID`.
- **Mean vs. median**: mean county population is about 106,000. The median is about 26,000. A few huge counties pull the mean up, so the typical county is much smaller than the average suggests.
- **Medians do not combine**: the U.S. median cannot be calculated from the state medians — not by summing, not by averaging.

--

### A — Joining States and Counties

- **Foreign key**: `StateFIP` in `dci_counties` points to `State_FIP` here. Row `00` (The United States) matches no counties.
- **Mixed grain**: add state income to every county, then average across counties, and Texas (251 counties) gets 84 times the weight of Delaware (3 counties). Average at the state grain instead.

---

## Summary

Before any summary or join:

- **Aggregation** → which math fits each field's kind and scale?
- **Mean or median** → are there outliers?
- **Structure** → roll-up rows removed? Rows or distinct entities? Snapshots? Averages of averages?
- **Foreign keys** → what does each one point to? Any orphans?
- **Grain** → after a join, does a value from the larger unit repeat?

Together with dv10 and dv20: **fields → values → table → summaries**.
