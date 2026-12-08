# Aggregation and Joins

Module dv10 examined individual fields, and module dv20 examined the structure of a single table. This module covers what happens when you summarize many rows into a single number, and when you combine two tables into one.

Both steps produce silent errors. Software will happily average a ZIP Code, add up twelve months of the same inventory, or repeat an order's shipping charge on every line item, without any warning.

**Outcomes**

After completing this module, you should be able to:

* Select an appropriate aggregation for a field based on its meaning rather than its storage type
* Explain when to report the median rather than the mean
* Explain how table structure affects aggregation, including roll-up rows, distinct counts, snapshot values, and averages of averages
* Define a foreign key, and explain how a join uses it to combine tables
* Identify orphaned records, and explain what happens to them when tables are joined
* Explain how mixed grain causes values to repeat after a join


**Links**

- [Slides](/static/pages/slides.html?course=course_dv&module=dv21-aggregationjoins)
- [Sample datafile](../dv20-tablestructure/dv20_data_samples.xlsx)



## Aggregation

*Aggregation* combines many values into a single summary. Common aggregations include sum, count, distinct count (the number of different values), mean, median, minimum, and maximum. The appropriate aggregation depends on the field's meaning, not its storage type. Use the kinds of values and measurement scales from dv10 to decide.

| Kind of value          | Scale    | Meaningful aggregations                     |
| ---------------------- | -------- | ------------------------------------------- |
| Categorical            | Nominal  | Count, distinct count, percentage           |
| Categorical            | Ordinal  | Count, percentage, median, minimum, maximum |
| Discrete or continuous | Interval | Mean, median, minimum, maximum              |
| Discrete or continuous | Ratio    | Sum, mean, median, minimum, maximum         |

Applied to specific fields:

| Field               | Appropriate Aggregations                  |
| ------------------- | ----------------------------------------- |
| Revenue             | Sum, mean, median                         |
| Quantity sold       | Sum, mean                                 |
| Temperature (°F)    | Mean, median, minimum, maximum            |
| Customer ID         | Count or distinct count                   |
| Product category    | Count or percentage                       |
| Satisfaction rating | Count, percentage, median, sometimes mean |
| ZIP Code            | Count or distinct count                   |

A numeric storage type does not automatically make averaging or summing appropriate. An average ZIP Code is a number, and it is also nonsense.

Even for ratio fields, ask whether the result means something. Total revenue is useful. The total of every product's unit price, or the combined age of every employee, usually is not.

### Mean, Median, and Outliers

The mean is sensitive to outliers, while the median is not. Consider five purchases of $20, $25, $30, $35, and $1,000,000. The median purchase is $30. The mean purchase is $200,022, which describes none of the customers.

When a field has outliers, report the median, or report both the mean and the median.



## Aggregating Across Rows

Even with the right aggregation for a field, a table's structure can still produce the wrong answer. Module dv20 described the structures to watch for.

### Summing Roll-Up Rows

Summing a table that contains detail and summary rows (roll-up data) counts every value twice. Remove the summary rows first.

### Counting Rows Instead of Entities

In longitudinal or transaction data, a row count gives the number of observations or events. Use a distinct count of the key to count customers, students, or stores.

### Summing Snapshots

Some values describe a *snapshot*: an amount at a point in time, such as inventory on hand, an account balance, or headcount. Snapshots should not be summed across time.

| SKU  | Month    | On Hand |
| ---- | -------- | ------: |
| A-17 | January  |      40 |
| A-17 | February |      35 |
| A-17 | March    |      42 |

Summing gives 117 units, but there were never more than 42 units on hand. Use the latest value (42) or the average (39).

### Averaging Averages

Averaging values that are already averages ignores how many observations are behind each one.

| Section | Students | Average Score |
| ------- | -------: | ------------: |
| A       |       10 |            90 |
| B       |       40 |            70 |

The average of the two averages is 80. The true average across all 50 students is (10 × 90 + 40 × 70) ÷ 50 = 74. To combine averages, weight each one by its number of observations, or go back to the detail data. Medians are worse: there is no way to combine group medians into an overall median without the detail data.



## Joining Tables

Analysis often needs fields from more than one table, such as an order's amount from one table and the customer's name from another. Combining them requires keys.

### Foreign Key

A *foreign key* is a field that identifies a row in another table. In the Orders table below, `OrderID` is the primary key and `CustomerID` is a foreign key. Each `CustomerID` value should match a primary key value in the Customer table.

| OrderID (PK) | CustomerID (FK) | Amount |
| ------------ | --------------- | -----: |
| 1001         | C204            | 125.00 |
| 1002         | C318            |  80.00 |

| CustomerID (PK) | Name       |
| --------------- | ---------- |
| C204            | Bob Jones  |
| C318            | Sarah Lee  |

A *join* uses a foreign key to combine tables. For example, you could use `CustomerID` to add each customer's name to their orders.

### Orphaned Records

An *orphaned record* has a foreign key value that does not match any row in the related table. For example, an order with `CustomerID` `C999` is orphaned if there is no customer `C999` in the Customer table.

Orphaned records may be caused by:

* A typo in the key value.
* A related record that was deleted.
* Tables that were extracted at different times.

Orphaned records can silently disappear when tables are combined, or show up as a blank category in a chart.

### Mixed Grain

When tables with different units of observation are combined, values from the larger unit repeat. Suppose each order has one shipping charge of $10, and the order has three line items. Adding the shipping charge to the line-item table repeats it on every line.

| Order | Line | SKU  | Shipping |
| ----- | ---: | ---- | -------: |
| 5001  |    1 | A-17 |    10.00 |
| 5001  |    2 | B-22 |    10.00 |
| 5001  |    3 | C-09 |    10.00 |

Summing `Shipping` gives $30, but the customer paid $10. Before combining tables, identify each table's unit of observation, and only sum values that belong to the unit of the combined table.



## Apply It: State Income and County Data

The [sample datafile](../dv20-tablestructure/dv20_data_samples.xlsx) from dv20 includes two related sheets. `State Income` contains real median household income by state. `dci_counties` contains one row per US county. Open the file and answer the following questions.

1. Which aggregations are meaningful for `Total Population`, `2019-2023 Distress Score`, `County Type`, and `County ID` in `dci_counties`? Should you report the mean or the median county population?
2. `State Income` includes a row for The United States. Could you calculate its median income from the state rows? Why or why not?
3. Which field in `dci_counties` is a foreign key? Which table and field does it point to?
4. Does every row in `State Income` match at least one county? Which row does not, and why?
5. Suppose you add each state's 2024 income to every county in that state, then average income across all county rows. Texas appears 251 times in `dci_counties`, and Delaware appears 3 times. What goes wrong?


## Key Terms

- **Aggregation**: Combining many values into a summary such as sum, count, mean, median, minimum, or maximum.
- **Distinct count**: The number of different values in a field, used to count entities rather than rows.
- **Snapshot value**: An amount measured at a point in time, such as inventory on hand or an account balance, which should not be summed across time.
- **Join**: Combining two tables by matching a foreign key in one table to the primary key of another.
- **Foreign key**: A field that identifies a row in another table.
- **Orphaned record**: A record whose foreign key value does not match any row in the related table.
- **Mixed grain**: Combining tables with different units of observation, which causes values from the larger unit to repeat.


## Practice Questions

1. Which aggregation is appropriate for a ZIP Code field? {dv21-aggregationjoins-q001}
   - Count or distinct count
   - Sum
   - Mean
   - Median

1. Which aggregation is appropriate for a nominal field such as `Product Category`? {dv21-aggregationjoins-q002}
   - Count or percentage
   - Sum
   - Mean
   - Median

1. Which summary is most affected by a few very large values? {dv21-aggregationjoins-q003}
   - Mean
   - Median
   - Count
   - Distinct count

1. Which statement about aggregation is true? {dv21-aggregationjoins-q004}
   - A field stored as a number may still be meaningless to sum or average
   - Any field stored as a number can be summed
   - Text fields can be averaged once they are coded as numbers
   - The median can only be used for categorical fields

1. A table has one row per SKU per month, showing inventory on hand. Why should an analyst *not* sum `On Hand` across months? {dv21-aggregationjoins-q005}
   - Each row is a snapshot of the same inventory, so summing counts units more than once
   - Inventory is a categorical value
   - Inventory is on an interval scale
   - Monthly data is always cross-sectional

1. Section A has 10 students with an average score of 90. Section B has 40 students with an average score of 70. What is the average score across all 50 students? {dv21-aggregationjoins-q006}
   - 74
   - 80
   - 70
   - 160

1. A key that identifies a row in *another* table is a: {dv21-aggregationjoins-q007}
   - Foreign key
   - Primary key
   - Composite key
   - Surrogate key

1. An order's `CustomerID` does not appear anywhere in the Customer table. This order is: {dv21-aggregationjoins-q008}
   - An orphaned record
   - A duplicate record
   - A roll-up record
   - A composite key

1. A $10 order-level shipping charge is added to each of the order's three line items, and the shipping column is then summed. What happens? {dv21-aggregationjoins-q009}
   - Shipping is overstated, because the charge repeats on every line
   - Shipping is understated
   - The total is correct
   - The line items become orphaned records
